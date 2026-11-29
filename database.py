"""SQLite progress tracker for "A Tutor for Every Learner".

Stores each student's before_score, hints_used, weak_concept, and after_score
per topic, and computes Learning Gain (after_score - before_score).
"""

import sqlite3
from pathlib import Path
from typing import Optional

DB_PATH = Path(__file__).parent / "progress.db"


def _get_connection(db_path: Path = DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path = DB_PATH) -> None:
    """Create the progress table if it does not exist yet."""
    with _get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS progress (
                student_id TEXT NOT NULL,
                topic TEXT NOT NULL,
                before_score INTEGER,
                hints_used INTEGER NOT NULL DEFAULT 0,
                weak_concept TEXT,
                after_score INTEGER,
                PRIMARY KEY (student_id, topic)
            )
            """
        )


def _ensure_row(conn: sqlite3.Connection, student_id: str, topic: str) -> None:
    conn.execute(
        "INSERT OR IGNORE INTO progress (student_id, topic, hints_used) VALUES (?, ?, 0)",
        (student_id, topic),
    )


def log_hint(
    student_id: str,
    topic: str,
    weak_concept: Optional[str] = None,
    db_path: Path = DB_PATH,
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


def save_score(
    student_id: str,
    topic: str,
    stage: str,
    score: int,
    db_path: Path = DB_PATH,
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


def _format_row(row: sqlite3.Row) -> dict:
    before = row["before_score"]
    after = row["after_score"]
    learning_gain = (after - before) if (before is not None and after is not None) else None
    return {
        "student_id": row["student_id"],
        "topic": row["topic"],
        "before_score": before,
        "hints_used": row["hints_used"],
        "weak_concept": row["weak_concept"],
        "after_score": after,
        "learning_gain": learning_gain,
    }


def get_progress(student_id: str, db_path: Path = DB_PATH) -> dict:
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

    return {
        "student_id": student_id,
        "topics": topics,
        "total_hints_used": total_hints,
        "overall_learning_gain": sum(gains) if gains else None,
    }
