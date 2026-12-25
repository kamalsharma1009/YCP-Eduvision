import os
from typing import List, Optional
from dotenv import load_dotenv
from fastapi import FastAPI, File, Header, HTTPException, UploadFile

load_dotenv()
from pydantic import BaseModel
from services.ocr_service import extract_handwritten_text
from services.llm_service import evaluate_answer_with_llm

app = FastAPI(title="YCP EduVision AI & OCR Service", version="1.0.0")

API_KEY = os.getenv("AI_SERVICE_API_KEY", "dev-internal-ai-key")


def verify_key(x_api_key: Optional[str]):
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid internal AI service API key")


class RubricItem(BaseModel):
    criterion: str
    max_points: int
    description: str = ""


class EvaluateRequest(BaseModel):
    question_prompt: str
    max_marks: int
    reference_answer: str
    important_concepts: List[str] = []
    rubrics: List[RubricItem] = []
    student_answer: str


@app.get("/health")
def health():
    return {
        "status": "ok",
        "ocr_provider": os.getenv("OCR_PROVIDER", "demo"),
        "llm_provider": os.getenv("LLM_PROVIDER", "demo"),
    }


@app.post("/ocr/extract")
async def ocr_extract(
    file: UploadFile = File(...),
    x_api_key: Optional[str] = Header(default=None),
):
    verify_key(x_api_key)
    allowed = {"image/jpeg", "image/png", "application/pdf"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use JPG, PNG, or PDF.")

    contents = await file.read()
    result = extract_handwritten_text(contents, file.content_type, file.filename or "upload")
    return {
        "provider": result.provider,
        "extracted_text": result.extracted_text,
        "confidence": result.confidence,
        "status": result.status,
        "error_message": result.error_message,
        "is_demo_mode": result.is_demo_mode,
    }


@app.post("/evaluate/answer")
async def evaluate_answer(
    payload: EvaluateRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    verify_key(x_api_key)
    result = await evaluate_answer_with_llm(
        question_prompt=payload.question_prompt,
        max_marks=payload.max_marks,
        reference_answer=payload.reference_answer,
        important_concepts=payload.important_concepts,
        rubrics=[r.model_dump() for r in payload.rubrics],
        student_answer=payload.student_answer,
    )
    return result
