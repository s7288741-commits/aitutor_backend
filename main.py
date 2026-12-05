"""FastAPI backend for "A Tutor for Every Learner".

Exposes clean endpoints for the frontend:
- GET  /topics
- GET  /quiz/{topic}/{stage}
- POST /hint
- POST /hint/level
- POST /explain
- POST /submit
- GET  /progress/{student_id}
- GET  /insights/{topic}
"""

import json
import re
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import (
    get_progress,
    get_topic_insights,
    init_db,
    log_hint,
    log_hint_level,
    save_score,
    save_understanding,
)
from tutor import evaluate_explanation, get_tutor_hint

QUIZZES_PATH = Path(__file__).parent / "quizzes.json"

with QUIZZES_PATH.open("r", encoding="utf-8") as f:
    QUIZZES: dict = json.load(f)

TOPIC_ALIASES = {
    "basic python": "Basic Python",
    "basic-python": "Basic Python",
    "python": "Basic Python",
    "data structures": "Data Structures",
    "data-structures": "Data Structures",
    "ds": "Data Structures",
    "c programming": "C Programming",
    "c-programming": "C Programming",
    "c": "C Programming",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize SQLite tables when the server starts."""
    init_db()
    yield


app = FastAPI(title="A Tutor for Every Learner", lifespan=lifespan)

# Allow any frontend origin during the hackathon.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class HintRequest(BaseModel):
    student_id: str
    topic: str
    question: str
    wrong_answer: str
    language: str = "English"
    correct_answer: Optional[str] = None


class HintLevelRequest(BaseModel):
    student_id: str
    topic: str
    level: int


class ExplainRequest(BaseModel):
    student_id: str
    topic: str
    question: str
    correct_answer: Optional[str] = None
    student_explanation: str
    language: str = "English"


class SubmitRequest(BaseModel):
    student_id: str
    topic: str
    stage: str
    score: Optional[int] = None
    answers: Optional[dict[str, str]] = None


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")


def _resolve_topic(topic: str) -> str:
    key = topic.strip().lower()
    if key in TOPIC_ALIASES and TOPIC_ALIASES[key] in QUIZZES:
        return TOPIC_ALIASES[key]
    slug_key = _slugify(topic)
    for canonical in QUIZZES:
        if canonical.lower() == key or _slugify(canonical) == slug_key:
            return canonical
    available = ", ".join(QUIZZES.keys())
    raise HTTPException(
        status_code=404,
        detail=f"Unknown topic '{topic}'. Available topics: {available}",
    )


def _resolve_stage(stage: str) -> str:
    cleaned = stage.strip().lower()
    if cleaned not in {"before", "after"}:
        raise HTTPException(status_code=400, detail="Stage must be 'before' or 'after'.")
    return cleaned


def _find_correct_answer(topic: str, question: str) -> Optional[str]:
    """Look up the secret answer from quizzes.json if the question matches."""
    for stage in ("before", "after"):
        for item in QUIZZES[topic][stage]:
            if item["question"].strip().lower() == question.strip().lower():
                return item["correct_answer"]
    return None


@app.get("/")
def health_check():
    """Simple check to confirm the server is running."""
    return {"status": "ok", "topics": list(QUIZZES.keys())}


@app.get("/topics")
def list_topics():
    """Return the list of available topics loaded from quizzes.json."""
    return {"topics": list(QUIZZES.keys())}


@app.get("/quiz/{topic}/{stage}")
def get_quiz(topic: str, stage: str):
    """Return the 3 Before or After quiz questions for the chosen topic."""
    resolved_topic = _resolve_topic(topic)
    resolved_stage = _resolve_stage(stage)
    return {
        "topic": resolved_topic,
        "stage": resolved_stage,
        "questions": QUIZZES[resolved_topic][resolved_stage],
    }


@app.post("/hint")
def request_hint(payload: HintRequest):
    """Ask the AI tutor for a hint and increment the student's hint count."""
    resolved_topic = _resolve_topic(payload.topic)
    secret_answer = payload.correct_answer or _find_correct_answer(resolved_topic, payload.question)

    tutor_reply = get_tutor_hint(
        topic=resolved_topic,
        question=payload.question,
        wrong_answer=payload.wrong_answer,
        language=payload.language,
        correct_answer=secret_answer,
    )
    hints_used = log_hint(
        student_id=payload.student_id,
        topic=resolved_topic,
        weak_concept=tutor_reply.get("weak_concept"),
    )
    return {
        **tutor_reply,
        "topic": resolved_topic,
        "hints_used": hints_used,
        "cached": bool(tutor_reply.get("cached", False)),
    }


@app.post("/hint/level")
def record_hint_level(payload: HintLevelRequest):
    """Log which hint level (1-3) the student opened for a topic."""
    if payload.level not in (1, 2, 3):
        raise HTTPException(status_code=400, detail="Hint level must be 1, 2, or 3.")

    resolved_topic = _resolve_topic(payload.topic)
    record = log_hint_level(
        student_id=payload.student_id,
        topic=resolved_topic,
        level=payload.level,
    )
    return {
        "status": "logged",
        "student_id": payload.student_id,
        "topic": resolved_topic,
        "level": payload.level,
        "max_hint_level_used": record["max_hint_level_used"],
    }


@app.post("/explain")
def explain_it_back(payload: ExplainRequest):
    """Evaluate a student's explanation and save their latest understanding verdict."""
    resolved_topic = _resolve_topic(payload.topic)
    secret_answer = payload.correct_answer or _find_correct_answer(
        resolved_topic, payload.question
    )

    result = evaluate_explanation(
        topic=resolved_topic,
        question=payload.question,
        correct_answer=secret_answer,
        student_explanation=payload.student_explanation,
        language=payload.language,
    )
    # A "fallback" means the AI was unreachable, so nothing was judged: don't save a verdict.
    if result.get("status") != "fallback":
        save_understanding(
            student_id=payload.student_id,
            topic=resolved_topic,
            verdict=result["verdict"],
        )
    return {
        **result,
        "student_id": payload.student_id,
        "topic": resolved_topic,
    }


@app.post("/submit")
def submit_quiz(payload: SubmitRequest):
    """Save a student's Before or After quiz score (accepts raw score or answers map)."""
    resolved_topic = _resolve_topic(payload.topic)
    resolved_stage = _resolve_stage(payload.stage)

    if payload.score is not None:
        final_score = payload.score
    elif payload.answers is not None:
        questions = QUIZZES[resolved_topic][resolved_stage]
        final_score = sum(
            1
            for q in questions
            if payload.answers.get(q["id"], "").strip() == q["correct_answer"]
        )
    else:
        raise HTTPException(status_code=400, detail="Provide either 'score' or 'answers'.")

    record = save_score(
        student_id=payload.student_id,
        topic=resolved_topic,
        stage=resolved_stage,
        score=final_score,
    )
    return {"status": "saved", "record": record}


@app.get("/progress/{student_id}")
def read_progress(student_id: str):
    """Return Before/After scores, hints used, weak concepts, and Learning Gain."""
    return get_progress(student_id)


@app.get("/insights/{topic}")
def read_topic_insights(topic: str):
    """Return aggregated teacher insights for a topic from the database."""
    resolved_topic = _resolve_topic(topic)
    return get_topic_insights(resolved_topic)


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
