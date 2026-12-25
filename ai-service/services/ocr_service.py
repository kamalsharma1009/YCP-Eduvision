import io
import os
from typing import Optional
from PIL import Image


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

            image = Image.open(io.BytesIO(file_bytes))
            text = pytesseract.image_to_string(image).strip()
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
        # Validate image/PDF bytes lightly so corrupted files still fail honestly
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
