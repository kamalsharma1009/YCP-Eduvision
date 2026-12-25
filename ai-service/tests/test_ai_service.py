import asyncio
import json
import httpx
from fastapi.testclient import TestClient
from main import app
from services.llm_service import evaluate_answer_with_llm

client = TestClient(app)
HEADERS = {"X-API-Key": "dev-internal-ai-key"}


def test_health():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_ocr_demo_mode(monkeypatch):
    monkeypatch.setenv("OCR_PROVIDER", "demo")
    resp = client.post(
        "/ocr/extract",
        headers=HEADERS,
        files={"file": ("answer.png", b"fake-png-bytes-1234567890", "image/png")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "COMPLETED"
    assert data["is_demo_mode"] is True
    assert "Binary search" in data["extracted_text"]


def test_evaluate_demo_mode(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "demo")
    resp = client.post(
        "/evaluate/answer",
        headers=HEADERS,
        json={
            "question_prompt": "Explain binary search",
            "max_marks": 10,
            "reference_answer": "Binary search halves a sorted array in O(log n).",
            "important_concepts": ["sorted array", "half", "O(log n)"],
            "rubrics": [{"criterion": "Complexity", "max_points": 5, "description": ""}],
            "student_answer": "Binary search requires a sorted array and cuts it in half each step.",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "COMPLETED"
    assert data["is_demo_mode"] is True
    assert data["suggested_marks"] > 0


def test_groq_compatible_success(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "groq")
    monkeypatch.setenv("LLM_API_KEY", "fake-groq-key")
    monkeypatch.setenv("LLM_MODEL", "llama-3.3-70b-versatile")
    monkeypatch.setenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")

    def handler(request: httpx.Request) -> httpx.Response:
        assert str(request.url) == "https://api.groq.com/openai/v1/chat/completions"
        assert request.headers["Authorization"] == "Bearer fake-groq-key"
        body = json.loads(request.content)
        assert body["model"] == "llama-3.3-70b-versatile"
        assert body["response_format"] == {"type": "json_object"}
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "suggested_marks": 8.5,
                                    "concept_coverage": 85,
                                    "covered_concepts": ["sorted array", "O(log n)"],
                                    "missing_concepts": ["recurrence relation"],
                                    "factual_mistakes": [],
                                    "relevance_score": 90,
                                    "strengths": ["Clear complexity"],
                                    "feedback": "Good explanation; add recurrence derivation.",
                                }
                            )
                        }
                    }
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    async def _run():
        async with httpx.AsyncClient(transport=transport) as ac:
            return await evaluate_answer_with_llm(
                question_prompt="Explain binary search",
                max_marks=10,
                reference_answer="Binary search halves a sorted array.",
                important_concepts=["sorted array", "O(log n)"],
                rubrics=[],
                student_answer="Binary search runs in O(log n) on a sorted array.",
                http_client=ac,
            )

    res = asyncio.run(_run())
    assert res["status"] == "COMPLETED"
    assert res["is_demo_mode"] is False
    assert res["provider"] == "groq:llama-3.3-70b-versatile"
    assert res["suggested_marks"] == 8.5


def test_groq_error_handling(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "groq")
    monkeypatch.setenv("LLM_API_KEY", "bad-key")
    monkeypatch.setenv("LLM_MODEL", "llama-3.3-70b-versatile")
    monkeypatch.setenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")

    for status_code, expected_text in [
        (401, "authentication failed"),
        (429, "rate limit exceeded"),
        (404, "not found"),
    ]:
        transport = httpx.MockTransport(lambda _req, sc=status_code: httpx.Response(sc, json={"error": "err"}))
        async def _run():
            async with httpx.AsyncClient(transport=transport) as ac:
                return await evaluate_answer_with_llm(
                    question_prompt="Q",
                    max_marks=10,
                    reference_answer="A",
                    important_concepts=[],
                    rubrics=[],
                    student_answer="S",
                    http_client=ac,
                )
        res = asyncio.run(_run())
        assert res["status"] == "FAILED"
        assert expected_text in res["error_message"].lower()


def test_assignment_process_multipage_and_blank_detection(monkeypatch):
    import io
    from PIL import Image

    monkeypatch.setenv("OCR_PROVIDER", "demo")

    # Create a real non-empty image (with dark strokes) and a blank white image
    img1 = Image.new("RGB", (400, 400), color="white")
    for y in range(60, 220, 4):
        for x in range(50, 320):
            img1.putpixel((x, y), (20, 20, 20))
    buf1 = io.BytesIO()
    img1.save(buf1, format="PNG")

    blank = Image.new("RGB", (400, 400), color="white")
    buf2 = io.BytesIO()
    blank.save(buf2, format="PNG")

    resp = client.post(
        "/assignments/process",
        headers=HEADERS,
        files=[
            ("files", ("page1.png", buf1.getvalue(), "image/png")),
            ("files", ("page2_blank.png", buf2.getvalue(), "image/png")),
        ],
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["ocr"]["status"] == "COMPLETED"
    assert len(data["ocr"]["page_texts"]) == 2
    assert data["handwriting"]["is_empty_page"] is True
    assert data["handwriting"]["has_extractable_text"] is True


def test_assignment_analyze_demo(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "demo")
    resp = client.post(
        "/assignments/analyze",
        headers=HEADERS,
        json={
            "assignment_title": "CS301 Assignment 1",
            "instructions": "Derive binary search complexity",
            "max_marks": 20,
            "expected_outcomes": ["O(log n)"],
            "rubric_criteria": [{"criterion": "Complexity", "max_points": 10, "description": ""}],
            "extracted_text": "Binary search halves the array in O(log n).",
            "ocr_quality_score": 0.88,
            "handwriting_classification": "HANDWRITING_LIKELY",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "COMPLETED"
    assert data["suggested_marks"] <= 20
