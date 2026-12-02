"""SQLite progress tracker for "A Tutor for Every Learner".

Stores each student's before_score, hints_used, max_hint_level_used,
weak_concept, and after_score per topic, computes Learning Gain
(after_score - before_score), and caches AI hint responses.
"""

import json
import sqlite3
from collections import Counter
from contextlib import contextmanager
from pathlib import Path
from typing import Optional

DB_PATH = Path(__file__).parent / "progress.db"


def _resolve_db_path(db_path: Optional[Path]) -> Path:
    return db_path if db_path is not None else DB_PATH


@contextmanager
def _get_connection(db_path: Optional[Path] = None):
    conn = sqlite3.connect(_resolve_db_path(db_path))
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def init_db(db_path: Optional[Path] = None) -> None:
    """Create required SQLite tables and migrate existing schemas if needed."""
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS progress (
                student_id TEXT NOT NULL,
                topic TEXT NOT NULL,
                before_score INTEGER,
                hints_used INTEGER NOT NULL DEFAULT 0,
                max_hint_level_used INTEGER NOT NULL DEFAULT 0,
                weak_concept TEXT,
                after_score INTEGER,
                understanding TEXT,
                PRIMARY KEY (student_id, topic)
            )
            """
        )

        # Migrate existing progress tables created before newer columns existed.
        cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(progress)").fetchall()
        }
        if "max_hint_level_used" not in cols:
            conn.execute(
                "ALTER TABLE progress ADD COLUMN max_hint_level_used INTEGER NOT NULL DEFAULT 0"
            )
        if "understanding" not in cols:
            conn.execute(
                "ALTER TABLE progress ADD COLUMN understanding TEXT"
            )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS hint_cache (
                topic TEXT NOT NULL,
                question TEXT NOT NULL,
                wrong_answer TEXT NOT NULL,
                language TEXT NOT NULL,
                response_json TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (topic, question, wrong_answer, language)
            )
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS hint_level_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id TEXT NOT NULL,
                topic TEXT NOT NULL,
                level INTEGER NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )


def _ensure_row(conn: sqlite3.Connection, student_id: str, topic: str) -> None:
    conn.execute(
        """
        INSERT OR IGNORE INTO progress (student_id, topic, hints_used, max_hint_level_used)
        VALUES (?, ?, 0, 0)
        """,
        (student_id, topic),
    )


def log_hint(
    student_id: str,
    topic: str,
    weak_concept: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> int:
    """Increment hints_used for a student + topic and record their weak_concept."""
    init_db(db_path)
    with _get_connection(db_path) as conn:
        _ensure_row(conn, student_id, topic)
        conn.execute(
            """
            UPDATE progress
            SET hints_used = hints_used + 1,
                weak_concept = COALESCE(?, weak_concept)
            WHERE student_id = ? AND topic = ?
            """,
            (weak_concept, student_id, topic),
        )
        row = conn.execute(
            "SELECT hints_used FROM progress WHERE student_id = ? AND topic = ?",
            (student_id, topic),
        ).fetchone()
        return row["hints_used"] if row else 0


def log_hint_level(
    student_id: str,
    topic: str,
    level: int,
    db_path: Optional[Path] = None,
) -> dict:
    """Log which hint level (1-3) a student opened and update max_hint_level_used."""
    if level not in (1, 2, 3):
        raise ValueError("level must be 1, 2, or 3")

    init_db(db_path)
    with _get_connection(db_path) as conn:
        _ensure_row(conn, student_id, topic)
        conn.execute(
            "INSERT INTO hint_level_logs (student_id, topic, level) VALUES (?, ?, ?)",
            (student_id, topic, level),
        )
        conn.execute(
            """
            UPDATE progress
            SET max_hint_level_used = CASE
                WHEN max_hint_level_used IS NULL OR ? > max_hint_level_used THEN ?
                ELSE max_hint_level_used
            END
            WHERE student_id = ? AND topic = ?
            """,
            (level, level, student_id, topic),
        )
        row = conn.execute(
            "SELECT * FROM progress WHERE student_id = ? AND topic = ?",
            (student_id, topic),
        ).fetchone()
        return _format_row(row)


def _cache_key(topic: str, question: str, wrong_answer: str, language: str) -> tuple[str, str, str, str]:
    return (
        (topic or "").strip(),
        (question or "").strip(),
        (wrong_answer or "").strip(),
        (language or "").strip(),
    )


def get_cached_hint(
    topic: str,
    question: str,
    wrong_answer: str,
    language: str,
    db_path: Optional[Path] = None,
) -> Optional[dict]:
    """Return a previously cached status='ok' tutor response, if present."""
    init_db(db_path)
    key = _cache_key(topic, question, wrong_answer, language)
    with _get_connection(db_path) as conn:
        row = conn.execute(
            """
            SELECT response_json
            FROM hint_cache
            WHERE topic = ? AND question = ? AND wrong_answer = ? AND language = ?
            """,
            key,
        ).fetchone()
    if not row:
        return None
    try:
        cached = json.loads(row["response_json"])
    except json.JSONDecodeError:
        return None
    if not isinstance(cached, dict) or cached.get("status") != "ok":
        return None
    if cached.get("guard") == "redacted":
        return None
    return cached


def save_cached_hint(
    topic: str,
    question: str,
    wrong_answer: str,
    language: str,
    response: dict,
    db_path: Optional[Path] = None,
) -> None:
    """Store a status='ok' tutor response in hint_cache (never caches redacted results)."""
    if (
        not isinstance(response, dict)
        or response.get("status") != "ok"
        or response.get("guard") == "redacted"
    ):
        return

    init_db(db_path)
    key = _cache_key(topic, question, wrong_answer, language)
    payload = {k: v for k, v in response.items() if k != "cached"}
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO hint_cache (topic, question, wrong_answer, language, response_json)
            VALUES (?, ?, ?, ?, ?)
            """,
            (*key, json.dumps(payload, ensure_ascii=False)),
        )


def save_score(
    student_id: str,
    topic: str,
    stage: str,
    score: int,
    db_path: Optional[Path] = None,
) -> dict:
    """Save a 'before' or 'after' quiz score and return the updated topic record."""
    stage_clean = stage.strip().lower()
    if stage_clean not in {"before", "after"}:
        raise ValueError("stage must be 'before' or 'after'")

    init_db(db_path)
    column = "before_score" if stage_clean == "before" else "after_score"

    with _get_connection(db_path) as conn:
        _ensure_row(conn, student_id, topic)
        conn.execute(
            f"UPDATE progress SET {column} = ? WHERE student_id = ? AND topic = ?",
            (score, student_id, topic),
        )
        row = conn.execute(
            "SELECT * FROM progress WHERE student_id = ? AND topic = ?",
            (student_id, topic),
        ).fetchone()
        return _format_row(row)


def save_understanding(
    student_id: str,
    topic: str,
    verdict: str,
    db_path: Optional[Path] = None,
) -> dict:
    """Save the latest explain-it-back verdict for a student + topic."""
    verdict_clean = (verdict or "").strip().lower()
    if verdict_clean not in {"understood", "partial", "not_yet"}:
        raise ValueError("verdict must be 'understood', 'partial', or 'not_yet'")

    init_db(db_path)
    with _get_connection(db_path) as conn:
        _ensure_row(conn, student_id, topic)
        conn.execute(
            "UPDATE progress SET understanding = ? WHERE student_id = ? AND topic = ?",
            (verdict_clean, student_id, topic),
        )
        row = conn.execute(
            "SELECT * FROM progress WHERE student_id = ? AND topic = ?",
            (student_id, topic),
        ).fetchone()
        return _format_row(row)


def _format_row(row: sqlite3.Row) -> dict:
    before = row["before_score"]
    after = row["after_score"]
    learning_gain = (after - before) if (before is not None and after is not None) else None
    max_level = row["max_hint_level_used"]
    understanding = row["understanding"] if "understanding" in row.keys() else None
    return {
        "student_id": row["student_id"],
        "topic": row["topic"],
        "before_score": before,
        "hints_used": row["hints_used"],
        "max_hint_level_used": max_level if max_level is not None else 0,
        "weak_concept": row["weak_concept"],
        "after_score": after,
        "learning_gain": learning_gain,
        "understanding": understanding,
    }


def get_progress(student_id: str, db_path: Optional[Path] = None) -> dict:
    """Return all topic progress records and overall Learning Gain for a student."""
    init_db(db_path)
    with _get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM progress WHERE student_id = ? ORDER BY topic",
            (student_id,),
        ).fetchall()

    topics = [_format_row(r) for r in rows]
    gains = [t["learning_gain"] for t in topics if t["learning_gain"] is not None]
    total_hints = sum(t["hints_used"] for t in topics)
    understanding = {
        t["topic"]: t["understanding"]
        for t in topics
        if t["understanding"] is not None
    }

    return {
        "student_id": student_id,
        "topics": topics,
        "total_hints_used": total_hints,
        "overall_learning_gain": sum(gains) if gains else None,
        "understanding": understanding,
    }


def _avg_or_zero(values: list[int | float]) -> float:
    return round(sum(values) / len(values), 2) if values else 0.0


def get_topic_insights(topic: str, db_path: Optional[Path] = None) -> dict:
    """Return aggregated teacher insights for a topic from SQLite only."""
    init_db(db_path)
    with _get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM progress WHERE topic = ?",
            (topic,),
        ).fetchall()

    before_scores = [r["before_score"] for r in rows if r["before_score"] is not None]
    after_scores = [r["after_score"] for r in rows if r["after_score"] is not None]
    gains = [
        r["after_score"] - r["before_score"]
        for r in rows
        if r["before_score"] is not None and r["after_score"] is not None
    ]

    weak_counts = Counter(
        r["weak_concept"].strip()
        for r in rows
        if r["weak_concept"] and r["weak_concept"].strip()
    )
    top_weak_concepts = [
        {"concept": concept, "count": count}
        for concept, count in sorted(weak_counts.items(), key=lambda item: (-item[1], item[0]))[:5]
    ]

    hint_level_distribution = {"0": 0, "1": 0, "2": 0, "3": 0}
    understanding_distribution = {"understood": 0, "partial": 0, "not_yet": 0}
    for row in rows:
        max_level = row["max_hint_level_used"] if row["max_hint_level_used"] is not None else 0
        level_key = str(max_level)
        if level_key in hint_level_distribution:
            hint_level_distribution[level_key] += 1

        verdict = (row["understanding"] or "").strip().lower()
        if verdict in understanding_distribution:
            understanding_distribution[verdict] += 1

    return {
        "topic": topic,
        "students": len(rows),
        "avg_before_score": _avg_or_zero(before_scores),
        "avg_after_score": _avg_or_zero(after_scores),
        "avg_learning_gain": _avg_or_zero(gains),
        "top_weak_concepts": top_weak_concepts,
        "hint_level_distribution": hint_level_distribution,
        "understanding_distribution": understanding_distribution,
    }
