import io
import os
from typing import List, Optional
from services.handwriting_service import preprocess_and_inspect_image, classify_handwriting_heuristic


class OCRResultPayload:
    def __init__(
        self,
        provider: str,
        extracted_text: Optional[str],
        confidence: Optional[float],
        status: str = "COMPLETED",
        error_message: Optional[str] = None,
        is_demo_mode: bool = False,
    ):
        self.provider = provider
        self.extracted_text = extracted_text
        self.confidence = confidence
        self.status = status
        self.error_message = error_message
        self.is_demo_mode = is_demo_mode


def extract_handwritten_text(file_bytes: bytes, content_type: str, filename: str) -> OCRResultPayload:
    provider = os.getenv("OCR_PROVIDER", "demo").lower()

    if provider == "tesseract":
        try:
            import pytesseract  # type: ignore

            tesseract_cmd = os.getenv("TESSERACT_CMD")
            if tesseract_cmd:
                pytesseract.pytesseract.tesseract_cmd = tesseract_cmd

            if content_type == "application/pdf":
                return OCRResultPayload(
                    provider="tesseract",
                    extracted_text=None,
                    confidence=None,
                    status="FAILED",
                    error_message="PDF OCR requires pdf2image/poppler; upload JPG/PNG or configure cloud OCR.",
                    is_demo_mode=False,
                )

            gray, _metrics = preprocess_and_inspect_image(file_bytes)
            text = pytesseract.image_to_string(gray).strip()
            if not text:
                return OCRResultPayload(
                    provider="tesseract",
                    extracted_text="",
                    confidence=0.0,
                    status="FAILED",
                    error_message="No legible text detected in the uploaded image.",
                    is_demo_mode=False,
                )
            return OCRResultPayload(
                provider="tesseract",
                extracted_text=text,
                confidence=0.82,
                status="COMPLETED",
                is_demo_mode=False,
            )
        except Exception as exc:
            return OCRResultPayload(
                provider="tesseract",
                extracted_text=None,
                confidence=None,
                status="FAILED",
                error_message=f"Tesseract OCR error: {exc}",
                is_demo_mode=False,
            )

    if provider == "demo":
        if not file_bytes or len(file_bytes) < 16:
            return OCRResultPayload(
                provider="demo-ocr",
                extracted_text=None,
                confidence=None,
                status="FAILED",
                error_message="Uploaded file is empty or corrupted.",
                is_demo_mode=True,
            )
        return OCRResultPayload(
            provider="demo-ocr",
            extracted_text=(
                f"[DEMO MODE OCR — {filename}] Binary search works on a sorted array by comparing the "
                "target value with the middle element. Each comparison eliminates half of the remaining "
                "search space, yielding recurrence T(n) = T(n/2) + O(1), which solves to O(log n) "
                "worst-case time complexity."
            ),
            confidence=0.91,
            status="COMPLETED",
            is_demo_mode=True,
        )

    return OCRResultPayload(
        provider=provider,
        extracted_text=None,
        confidence=None,
        status="FAILED",
        error_message=f"Unsupported or unconfigured OCR_PROVIDER: {provider}",
        is_demo_mode=False,
    )


def process_assignment_pages(pages: List[dict]) -> dict:
    """
    Processes one or more uploaded assignment pages (JPG, PNG, PDF).
    Performs image preprocessing, orientation correction, empty/unreadable checks,
    OCR extraction, and honest handwriting classification.
    """
    provider = os.getenv("OCR_PROVIDER", "demo").lower()
    page_texts = []
    unreadable_sections = []
    combined_text_parts = []
    confidences = []
    any_empty = False
    any_unreadable = False
    any_orientation_corrected = False
    contrast_values = []

    for idx, page in enumerate(pages, start=1):
        filename = page["filename"]
        content_type = page["content_type"]
        file_bytes = page["bytes"]

        if not file_bytes or len(file_bytes) < 16:
            any_unreadable = True
            unreadable_sections.append(f"Page {idx} ({filename}): empty or corrupted file")
            page_texts.append({"page": idx, "filename": filename, "text": "", "quality": 0.0, "status": "FAILED"})
            continue

        if content_type == "application/pdf":
            # Note: Tesseract cannot directly read PDF without poppler/pdf2image
            if provider == "demo":
                demo_txt = f"[DEMO MODE OCR — Page {idx}: {filename}] Handwritten assignment response covering problem formulation, algorithmic steps, and complexity analysis."
                page_texts.append({"page": idx, "filename": filename, "text": demo_txt, "quality": 0.85, "status": "COMPLETED"})
                combined_text_parts.append(f"--- Page {idx} ---\n{demo_txt}")
                confidences.append(0.85)
                contrast_values.append(40.0)
            else:
                any_unreadable = True
                unreadable_sections.append(f"Page {idx} ({filename}): PDF requires image conversion or cloud OCR; teacher can view original PDF directly.")
                page_texts.append({"page": idx, "filename": filename, "text": "", "quality": 0.0, "status": "UNREADABLE_PDF"})
            continue

        # Image preprocessing & inspection
        try:
            gray, metrics = preprocess_and_inspect_image(file_bytes)
            if metrics["orientation_corrected"]:
                any_orientation_corrected = True
            contrast_values.append(metrics["contrast_stddev"])

            if metrics["is_empty"]:
                any_empty = True
                unreadable_sections.append(f"Page {idx} ({filename}): blank or near-empty page")
                page_texts.append({"page": idx, "filename": filename, "text": "", "quality": 0.1, "status": "EMPTY"})
                continue

            if metrics["is_low_res"]:
                unreadable_sections.append(f"Page {idx} ({filename}): low resolution ({metrics['width']}x{metrics['height']})")
        except Exception as exc:
            any_unreadable = True
            unreadable_sections.append(f"Page {idx} ({filename}): image decode error ({exc})")
            page_texts.append({"page": idx, "filename": filename, "text": "", "quality": 0.0, "status": "FAILED"})
            continue

        # Extract text
        if provider == "tesseract":
            try:
                import pytesseract  # type: ignore
                tesseract_cmd = os.getenv("TESSERACT_CMD")
                if tesseract_cmd:
                    pytesseract.pytesseract.tesseract_cmd = tesseract_cmd

                data = pytesseract.image_to_data(gray, output_type=pytesseract.Output.DICT)
                words = []
                word_confs = []
                for w, c in zip(data.get("text", []), data.get("conf", [])):
                    w_clean = (w or "").strip()
                    if w_clean:
                        words.append(w_clean)
                        try:
                            c_val = float(c)
                            if c_val >= 0:
                                word_confs.append(c_val / 100.0)
                        except (TypeError, ValueError):
                            pass

                text = pytesseract.image_to_string(gray).strip()
                avg_conf = round(sum(word_confs) / len(word_confs), 2) if word_confs else (0.5 if text else 0.0)

                if not text:
                    any_unreadable = True
                    unreadable_sections.append(f"Page {idx} ({filename}): no extractable text detected")
                    page_texts.append({"page": idx, "filename": filename, "text": "", "quality": avg_conf, "status": "NO_TEXT"})
                else:
                    page_texts.append({"page": idx, "filename": filename, "text": text, "quality": avg_conf, "status": "COMPLETED"})
                    combined_text_parts.append(f"--- Page {idx} ---\n{text}")
                    confidences.append(avg_conf)
            except Exception as exc:
                return {
                    "ocr": {
                        "provider": "tesseract",
                        "extracted_text": None,
                        "page_texts": page_texts,
                        "quality_score": 0.0,
                        "unreadable_sections": unreadable_sections + [f"Tesseract error: {exc}"],
                        "status": "FAILED",
                        "error_message": f"Tesseract OCR error: {exc}",
                        "is_demo_mode": False,
                    },
                    "handwriting": {
                        "classification": "UNCERTAIN_NEEDS_TEACHER",
                        "confidence": 0.0,
                        "is_empty_page": any_empty,
                        "is_unreadable": True,
                        "has_extractable_text": False,
                        "orientation_corrected": any_orientation_corrected,
                        "notes": f"OCR failed ({exc}). Teacher must inspect original document.",
                    },
                }
        elif provider == "demo":
            demo_txt = (
                f"[DEMO MODE OCR — Page {idx}: {filename}] "
                "The assignment explains the core algorithm, recurrence relation T(n) = T(n/2) + O(1), "
                "and demonstrates O(log n) worst-case time complexity with step-by-step examples."
            )
            page_texts.append({"page": idx, "filename": filename, "text": demo_txt, "quality": 0.88, "status": "COMPLETED"})
            combined_text_parts.append(f"--- Page {idx} ---\n{demo_txt}")
            confidences.append(0.88)
        else:
            return {
                "ocr": {
                    "provider": provider,
                    "extracted_text": None,
                    "page_texts": [],
                    "quality_score": 0.0,
                    "unreadable_sections": [f"Unsupported OCR_PROVIDER: {provider}"],
                    "status": "FAILED",
                    "error_message": f"Unsupported OCR_PROVIDER: {provider}",
                    "is_demo_mode": False,
                },
                "handwriting": {
                    "classification": "UNCERTAIN_NEEDS_TEACHER",
                    "confidence": 0.0,
                    "is_empty_page": any_empty,
                    "is_unreadable": True,
                    "has_extractable_text": False,
                    "orientation_corrected": any_orientation_corrected,
                    "notes": "OCR provider not configured.",
                },
            }

    combined_text = "\n\n".join(combined_text_parts).strip()
    avg_quality = round(sum(confidences) / len(confidences), 2) if confidences else 0.0
    avg_contrast = sum(contrast_values) / len(contrast_values) if contrast_values else 0.0
    has_text = len(combined_text) > 0

    hw = classify_handwriting_heuristic(
        is_empty=any_empty and not has_text,
        is_unreadable=any_unreadable and not has_text,
        extracted_text=combined_text,
        ocr_confidence=avg_quality if has_text else None,
        contrast_stddev=avg_contrast,
    )

    return {
        "ocr": {
            "provider": "demo-ocr" if provider == "demo" else provider,
            "extracted_text": combined_text,
            "page_texts": page_texts,
            "quality_score": avg_quality,
            "unreadable_sections": unreadable_sections,
            "status": "COMPLETED" if has_text else "NO_TEXT",
            "error_message": None if has_text else "No readable text could be extracted; teacher inspection required.",
            "is_demo_mode": provider == "demo",
        },
        "handwriting": {
            "classification": hw["classification"],
            "confidence": hw["confidence"],
            "is_empty_page": any_empty,
            "is_unreadable": any_unreadable,
            "has_extractable_text": has_text,
            "orientation_corrected": any_orientation_corrected,
            "notes": hw["notes"],
        },
    }
