import json
import os
from typing import List, Optional
import httpx


SUPPORTED_GROQ_MODELS = {
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "qwen/qwen3-32b",
    "mixtral-8x7b-32768",
    "gemma2-9b-it",
}

OPENAI_COMPATIBLE_PROVIDERS = {"openai", "groq", "openai-compatible"}


def _failed_response(provider_label: str, message: str) -> dict:
    return {
        "provider": provider_label,
        "suggested_marks": None,
        "concept_coverage": None,
        "covered_concepts": [],
        "missing_concepts": [],
        "factual_mistakes": [],
        "relevance_score": None,
        "strengths": [],
        "feedback": None,
        "status": "FAILED",
        "error_message": message,
        "is_demo_mode": False,
    }


async def evaluate_answer_with_llm(
    question_prompt: str,
    max_marks: int,
    reference_answer: str,
    important_concepts: List[str],
    rubrics: List[dict],
    student_answer: str,
    http_client: Optional[httpx.AsyncClient] = None,
) -> dict:
    provider = os.getenv("LLM_PROVIDER", "demo").strip().lower()
    api_key = os.getenv("LLM_API_KEY", "").strip()

    default_base_url = (
        "https://api.groq.com/openai/v1" if provider == "groq" else "https://api.openai.com/v1"
    )
    default_model = "llama-3.3-70b-versatile" if provider == "groq" else "gpt-4o-mini"

    model = os.getenv("LLM_MODEL", default_model).strip() or default_model
    base_url = (os.getenv("LLM_BASE_URL", default_base_url).strip() or default_base_url).rstrip("/")

    if provider in OPENAI_COMPATIBLE_PROVIDERS:
        provider_label = f"{provider}:{model}"

        if not api_key:
            return _failed_response(
                provider_label,
                f"LLM_API_KEY is missing for provider '{provider}'.",
            )

        system_prompt = (
            "You are an academic answer evaluator. Compare the student's OCR-extracted answer against "
            "the reference answer, important concepts, and rubric. Remember: your score is a SUGGESTION "
            "for human teacher review. Return strict valid JSON with keys: suggested_marks (number), "
            "concept_coverage (0-100), covered_concepts (string[]), missing_concepts (string[]), "
            "factual_mistakes (string[]), relevance_score (0-100), strengths (string[]), feedback (string)."
        )
        user_prompt = json.dumps(
            {
                "question_prompt": question_prompt,
                "max_marks": max_marks,
                "reference_answer": reference_answer,
                "important_concepts": important_concepts,
                "rubrics": rubrics,
                "student_answer": student_answer,
            }
        )

        try:
            async def _post(client: httpx.AsyncClient):
                return await client.post(
                    f"{base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.2,
                    },
                )

            if http_client is not None:
                resp = await _post(http_client)
            else:
                async with httpx.AsyncClient(timeout=35.0) as client:
                    resp = await _post(client)

            if resp.status_code in (401, 403):
                return _failed_response(
                    provider_label,
                    f"LLM authentication failed ({resp.status_code}). Verify LLM_API_KEY.",
                )
            if resp.status_code == 404:
                return _failed_response(
                    provider_label,
                    f"Model '{model}' or endpoint was not found on {provider} (404).",
                )
            if resp.status_code == 429:
                return _failed_response(
                    provider_label,
                    "LLM provider rate limit exceeded (429). Please retry shortly.",
                )
            if resp.status_code >= 400:
                return _failed_response(
                    provider_label,
                    f"LLM provider returned error status {resp.status_code}.",
                )

            payload = resp.json()
            content = payload["choices"][0]["message"]["content"]
            parsed = json.loads(content)

            suggested = float(parsed.get("suggested_marks", 0))
            suggested = max(0.0, min(suggested, float(max_marks)))

            return {
                "provider": provider_label,
                "suggested_marks": suggested,
                "concept_coverage": float(parsed.get("concept_coverage", 0)),
                "covered_concepts": parsed.get("covered_concepts", []),
                "missing_concepts": parsed.get("missing_concepts", []),
                "factual_mistakes": parsed.get("factual_mistakes", []),
                "relevance_score": float(parsed.get("relevance_score", 0)),
                "strengths": parsed.get("strengths", []),
                "feedback": parsed.get("feedback", ""),
                "status": "COMPLETED",
                "error_message": None,
                "is_demo_mode": False,
            }
        except httpx.TimeoutException:
            return _failed_response(provider_label, f"LLM request to {provider} timed out.")
        except httpx.RequestError as exc:
            return _failed_response(provider_label, f"Network error contacting {provider}: {exc.__class__.__name__}")
        except (json.JSONDecodeError, KeyError, IndexError, TypeError, ValueError):
            return _failed_response(provider_label, "LLM returned an invalid or unexpected JSON response.")

    if provider == "demo":
        lower_ans = (student_answer or "").lower()
        covered = []
        missing = []
        for concept in important_concepts:
            tokens = [t for t in concept.lower().split() if len(t) > 3]
            if any(t in lower_ans for t in tokens):
                covered.append(concept)
            else:
                missing.append(concept)

        total = len(important_concepts)
        coverage_ratio = (len(covered) / total) if total > 0 else 0.75
        suggested = round(max_marks * max(0.35, coverage_ratio), 1)

        return {
            "provider": "demo-llm",
            "suggested_marks": suggested,
            "concept_coverage": round(coverage_ratio * 100, 1),
            "covered_concepts": covered,
            "missing_concepts": missing,
            "factual_mistakes": [],
            "relevance_score": round(max(60.0, coverage_ratio * 100), 1),
            "strengths": [
                "Addresses the core question structure",
                "Includes key algorithmic terminology",
            ],
            "feedback": (
                "[DEMO MODE] Suggested evaluation computed from rubric concept matching. "
                "Human teacher approval is required before finalizing and publishing marks."
            ),
            "status": "COMPLETED",
            "error_message": None,
            "is_demo_mode": True,
        }

    return _failed_response(provider, f"Unsupported LLM_PROVIDER: '{provider}'.")


async def analyze_assignment_with_llm(
    assignment_title: str,
    instructions: str,
    max_marks: int,
    expected_outcomes: List[str],
    rubric_criteria: List[dict],
    extracted_text: str,
    ocr_quality_score: Optional[float] = None,
    handwriting_classification: Optional[str] = None,
    http_client: Optional[httpx.AsyncClient] = None,
) -> dict:
    """
    Analyses a complete assignment submission against instructions, expected outcomes,
    and rubric criteria. Returns advisory marks and feedback for mandatory teacher review.
    """
    provider = os.getenv("LLM_PROVIDER", "demo").strip().lower()
    api_key = os.getenv("LLM_API_KEY", "").strip()

    default_base_url = (
        "https://api.groq.com/openai/v1" if provider == "groq" else "https://api.openai.com/v1"
    )
    default_model = "llama-3.3-70b-versatile" if provider == "groq" else "gpt-4o-mini"
    model = os.getenv("LLM_MODEL", default_model).strip() or default_model
    base_url = (os.getenv("LLM_BASE_URL", default_base_url).strip() or default_base_url).rstrip("/")

    def _fail(label: str, msg: str):
        return {
            "provider": label,
            "suggested_marks": None,
            "criterion_scores": [],
            "strengths": [],
            "weaknesses": [],
            "missing_concepts": [],
            "feedback": None,
            "limitations": None,
            "ocr_quality_note": None,
            "status": "FAILED",
            "error_message": msg,
            "is_demo_mode": False,
        }

    if provider in OPENAI_COMPATIBLE_PROVIDERS:
        label = f"{provider}:{model}"
        if not api_key:
            return _fail(label, f"LLM_API_KEY is missing for provider '{provider}'.")

        system_prompt = (
            "You are an AI academic teaching assistant helping a teacher evaluate a handwritten student assignment. "
            "Your evaluation is strictly ADVISORY — never claim to be a final grade. "
            "Never invent content not present in the extracted text. "
            "Do not penalize handwriting quality or spelling unless explicitly included in the rubric criteria. "
            "If OCR quality is low or incomplete, explicitly state that limitation. "
            "Return strict valid JSON with keys: "
            "suggested_marks (number, 0 to max_marks), "
            "criterion_scores (array of {criterion, max_points, suggested_points, comment}), "
            "strengths (string[]), weaknesses (string[]), missing_concepts (string[]), "
            "feedback (string), limitations (string), ocr_quality_note (string)."
        )
        user_prompt = json.dumps(
            {
                "assignment_title": assignment_title,
                "instructions": instructions,
                "max_marks": max_marks,
                "expected_outcomes": expected_outcomes,
                "rubric_criteria": rubric_criteria,
                "ocr_quality_score": ocr_quality_score,
                "handwriting_classification": handwriting_classification,
                "extracted_student_submission": extracted_text,
            }
        )

        try:
            async def _post(client: httpx.AsyncClient):
                return await client.post(
                    f"{base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.2,
                    },
                )

            if http_client is not None:
                resp = await _post(http_client)
            else:
                async with httpx.AsyncClient(timeout=40.0) as client:
                    resp = await _post(client)

            if resp.status_code in (401, 403):
                return _fail(label, f"LLM authentication failed ({resp.status_code}). Verify LLM_API_KEY.")
            if resp.status_code == 404:
                return _fail(label, f"Model '{model}' or endpoint not found on {provider} (404).")
            if resp.status_code == 429:
                return _fail(label, "LLM provider rate limit exceeded (429). Please retry shortly.")
            if resp.status_code >= 400:
                return _fail(label, f"LLM provider returned error status {resp.status_code}.")

            content = resp.json()["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            suggested = max(0.0, min(float(parsed.get("suggested_marks", 0)), float(max_marks)))

            return {
                "provider": label,
                "suggested_marks": suggested,
                "criterion_scores": parsed.get("criterion_scores", []),
                "strengths": parsed.get("strengths", []),
                "weaknesses": parsed.get("weaknesses", []),
                "missing_concepts": parsed.get("missing_concepts", []),
                "feedback": parsed.get("feedback", ""),
                "limitations": parsed.get("limitations", "AI suggestion based on OCR text; teacher must inspect original scan."),
                "ocr_quality_note": parsed.get("ocr_quality_note", f"OCR quality score: {ocr_quality_score}"),
                "status": "COMPLETED",
                "error_message": None,
                "is_demo_mode": False,
            }
        except httpx.TimeoutException:
            return _fail(label, f"LLM request to {provider} timed out.")
        except httpx.RequestError as exc:
            return _fail(label, f"Network error contacting {provider}: {exc.__class__.__name__}")
        except (json.JSONDecodeError, KeyError, IndexError, TypeError, ValueError):
            return _fail(label, "LLM returned an invalid or unexpected JSON response.")

    if provider == "demo":
        criterion_scores = [
            {
                "criterion": r.get("criterion", "Criterion"),
                "max_points": r.get("max_points", 0),
                "suggested_points": round(float(r.get("max_points", 0)) * 0.8, 1),
                "comment": "[DEMO MODE] Partial match based on extracted text.",
            }
            for r in rubric_criteria
        ]
        suggested = round(sum(c["suggested_points"] for c in criterion_scores), 1) if criterion_scores else round(max_marks * 0.75, 1)
        return {
            "provider": "demo-llm",
            "suggested_marks": min(suggested, float(max_marks)),
            "criterion_scores": criterion_scores,
            "strengths": ["Addresses assignment topic", "Logical explanation flow"],
            "weaknesses": ["Could include additional worked examples"],
            "missing_concepts": expected_outcomes[:1] if expected_outcomes else [],
            "feedback": "[DEMO MODE] Advisory evaluation only. Teacher inspection and grading required.",
            "limitations": "Generated in demo mode without live LLM inference.",
            "ocr_quality_note": f"OCR quality score: {ocr_quality_score}",
            "status": "COMPLETED",
            "error_message": None,
            "is_demo_mode": True,
        }

    return _fail(provider, f"Unsupported LLM_PROVIDER: '{provider}'.")
