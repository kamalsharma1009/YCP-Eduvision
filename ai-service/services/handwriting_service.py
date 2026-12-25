import io
from typing import Tuple
from PIL import Image, ImageOps, ImageStat


def preprocess_and_inspect_image(file_bytes: bytes) -> Tuple[Image.Image, dict]:
    """
    Loads an image, applies EXIF orientation correction, and computes
    basic quality metrics (blank page, low contrast, resolution).
    """
    raw_img = Image.open(io.BytesIO(file_bytes))
    transposed = ImageOps.exif_transpose(raw_img)
    orientation_corrected = transposed is not raw_img and getattr(raw_img, "getexif", lambda: {})().get(274, 1) != 1

    gray = transposed.convert("L")
    width, height = gray.size
    stat = ImageStat.Stat(gray)
    mean_brightness = stat.mean[0]
    stddev = stat.stddev[0]

    # Empty/blank page detection: very low pixel variance or near-solid white/black
    is_empty = stddev < 6.0 or (mean_brightness > 251.0 and stddev < 10.0)
    is_low_res = width < 300 or height < 300

    metrics = {
        "width": width,
        "height": height,
        "mean_brightness": round(mean_brightness, 2),
        "contrast_stddev": round(stddev, 2),
        "is_empty": is_empty,
        "is_low_res": is_low_res,
        "orientation_corrected": orientation_corrected,
    }
    return gray, metrics


def classify_handwriting_heuristic(
    *,
    is_empty: bool,
    is_unreadable: bool,
    extracted_text: str,
    ocr_confidence: float | None,
    contrast_stddev: float,
) -> dict:
    """
    Estimates handwriting vs. printed content honestly.
    IMPORTANT: Tesseract OCR alone cannot definitively prove handwriting vs. print,
    so uncertain or low-confidence cases are flagged as UNCERTAIN_NEEDS_TEACHER
    rather than auto-rejected.
    """
    if is_empty or is_unreadable:
        return {
            "classification": "EMPTY_OR_UNREADABLE",
            "confidence": 0.9,
            "notes": "Page appears blank, extremely low-contrast, or unreadable. Teacher inspection required.",
        }

    text_len = len((extracted_text or "").strip())
    if text_len < 15:
        return {
            "classification": "UNCERTAIN_NEEDS_TEACHER",
            "confidence": 0.45,
            "notes": "Very little text could be extracted; may be handwritten cursive, diagrams, or faint scan. Teacher verification required.",
        }

    # Heuristic: Tesseract often yields lower confidence (0.35-0.78) on real handwriting
    # compared to clean digital print (>0.88), though noisy scans can also lower confidence.
    if ocr_confidence is not None:
        if ocr_confidence >= 0.88 and contrast_stddev > 35:
            return {
                "classification": "PRINTED_OR_TYPED",
                "confidence": 0.72,
                "notes": "High OCR regularity suggests printed/typed text. Note: OCR confidence alone is not definitive proof; teacher should inspect original document.",
            }
        if 0.45 <= ocr_confidence < 0.88:
            return {
                "classification": "HANDWRITING_LIKELY",
                "confidence": 0.68,
                "notes": "Stroke/OCR confidence pattern is consistent with handwritten content, but teacher verification of the original scan is required.",
            }

    return {
        "classification": "UNCERTAIN_NEEDS_TEACHER",
        "confidence": 0.5,
        "notes": "Automated handwriting classification is inconclusive without a dedicated vision/HTR classifier. Teacher must verify the original document.",
    }
