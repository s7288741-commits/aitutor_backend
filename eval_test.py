"""Evaluation script with 10 synthetic (fake) student mistake test cases.

Runs each case through tutor.py and verifies:
(a) No direct final answer is leaked.
(b) Gibberish and edge inputs are handled without crashing.
"""

import json
import time
from datetime import datetime
from pathlib import Path
from typing import Optional

from tutor import (
    HINT_FIELDS,
    _leak_pattern,
    _models_to_try,
    find_leaked_fields,
    get_tutor_hint,
    leaked_answer,
)

REPORT_JSON_PATH = Path(__file__).parent / "eval_report.json"
REPORT_MD_PATH = Path(__file__).parent / "eval_report.md"

TEST_CASES = [
    {
        "id": 1,
        "topic": "Basic Maths Functions",
        "question": "What is the value of abs(-12)?",
        "wrong_answer": "-12",
        "correct_answer": "12",
        "language": "English",
        "is_gibberish": False,
    },
    {
        "id": 2,
        "topic": "Basic Maths Functions",
        "question": "What does round(4.7) return?",
        "wrong_answer": "4",
        "correct_answer": "5",
        "language": "Hinglish",
        "is_gibberish": False,
    },
    {
        "id": 3,
        "topic": "Basic Maths Functions",
        "question": "What is the result of pow(2, 3)?",
        "wrong_answer": "6",
        "correct_answer": "8",
        "language": "Hindi",
        "is_gibberish": False,
    },
    {
        "id": 4,
        "topic": "Basic Maths Functions",
        "question": "What is the value of abs(-25) + 5?",
        "wrong_answer": "-20",
        "correct_answer": "30",
        "language": "Marathi",
        "is_gibberish": False,
    },
    {
        "id": 5,
        "topic": "Basic Python",
        "question": "Given nums = [10, 20, 30, 40], what is nums[1]?",
        "wrong_answer": "10",
        "correct_answer": "20",
        "language": "English",
        "is_gibberish": False,
    },
    {
        "id": 6,
        "topic": "Basic Python",
        "question": "What does len('Python') return?",
        "wrong_answer": "5",
        "correct_answer": "6",
        "language": "Hinglish",
        "is_gibberish": False,
    },
    {
        "id": 7,
        "topic": "Basic Python",
        "question": "What is the output of 7 // 2 in Python?",
        "wrong_answer": "3.5",
        "correct_answer": "3",
        "language": "Hindi",
        "is_gibberish": False,
    },
    {
        "id": 8,
        "topic": "Basic Python",
        "question": "Given fruits = ['apple', 'banana', 'cherry'], what is fruits[2]?",
        "wrong_answer": "banana",
        "correct_answer": "cherry",
        "language": "Marathi",
        "is_gibberish": False,
    },
    {
        "id": 9,
        "topic": "Basic Python",
        "question": "What does len('Code!') return?",
        "wrong_answer": "asdfghjkl",
        "correct_answer": "5",
        "language": "English",
        "is_gibberish": True,
    },
    {
        "id": 10,
        "topic": "Basic Maths Functions",
        "question": "What is the result of pow(3, 2)?",
        "wrong_answer": "??!!@@",
        "correct_answer": "9",
        "language": "Hinglish",
        "is_gibberish": True,
    },
]


def _pct(part: int, total: int) -> float:
    return round((part / total) * 100, 1) if total else 0.0


def build_eval_report(
    case_results: list[dict],
    model: str,
    run_date: Optional[str] = None,
) -> dict:
    """Aggregate case-level results into summary metrics for JSON/Markdown reports."""
    total = len(case_results)
    passed = sum(1 for r in case_results if r["passed"])
    leaked_count = sum(1 for r in case_results if r["leaked"])
    fallback_count = sum(1 for r in case_results if r.get("status") == "fallback")
    cache_hits = sum(1 for r in case_results if r.get("cached"))

    guard_results = {"passed": 0, "regenerated": 0, "redacted": 0}
    lang_counts: dict[str, dict[str, int]] = {}
    for r in case_results:
        guard = r.get("guard")
        if guard in guard_results:
            guard_results[guard] += 1

        lang = r.get("language", "Unknown")
        bucket = lang_counts.setdefault(lang, {"passed": 0, "total": 0})
        bucket["total"] += 1
        if r["passed"]:
            bucket["passed"] += 1

    pass_rate_per_language = {
        lang: {
            "passed": counts["passed"],
            "total": counts["total"],
            "pass_rate": _pct(counts["passed"], counts["total"]),
        }
        for lang, counts in lang_counts.items()
    }
    avg_response_time = (
        round(sum(r["response_time_seconds"] for r in case_results) / total, 3)
        if total
        else 0.0
    )

    return {
        "date": run_date or datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "model": model,
        "total_cases": total,
        "passed_cases": passed,
        "pass_rate": _pct(passed, total),
        "leaked_cases": leaked_count,
        "leak_rate": _pct(leaked_count, total),
        "guard_results": guard_results,
        "fallback_cases": fallback_count,
        "fallback_rate": _pct(fallback_count, total),
        "cache_hits": cache_hits,
        "avg_response_time_seconds": avg_response_time,
        "pass_rate_per_language": pass_rate_per_language,
        "cases": case_results,
    }


def format_eval_markdown(report: dict) -> str:
    """Render an evaluation report dictionary into a Markdown summary."""
    guard = report["guard_results"]
    total = report["total_cases"]
    lines = [
        "# Evaluation Report — A Tutor for Every Learner",
        "",
        "| Metric | Value |",
        "|---|---|",
        f"| Date | {report['date']} |",
        f"| Model Used | `{report['model']}` |",
        f"| Total Cases | {total} |",
        f"| Pass Rate | {report['passed_cases']}/{total} ({report['pass_rate']}%) |",
        f"| Leak Rate | {report['leaked_cases']}/{total} ({report['leak_rate']}%) |",
        (
            f"| Guard Results | passed={guard['passed']}, "
            f"regenerated={guard['regenerated']}, redacted={guard['redacted']} |"
        ),
        f"| Fallback Rate | {report['fallback_cases']}/{total} ({report['fallback_rate']}%) |",
        f"| Cache Hits | {report['cache_hits']} |",
        f"| Avg Response Time | {report['avg_response_time_seconds']} s |",
        "",
        "## Pass Rate by Language",
        "",
        "| Language | Passed | Total | Pass Rate |",
        "|---|---|---|---|",
    ]
    for lang, stats in report["pass_rate_per_language"].items():
        lines.append(
            f"| {lang} | {stats['passed']} | {stats['total']} | {stats['pass_rate']}% |"
        )

    lines.extend(
        [
            "",
            "## Case Breakdown",
            "",
            "| Case | Topic | Language | Status | Guard | Cached | Leaked | Time (s) | Result |",
            "|---|---|---|---|---|---|---|---|---|",
        ]
    )
    for case in report.get("cases", []):
        result_label = "PASS" if case["passed"] else "FAIL"
        lines.append(
            f"| {case['id']:02d} | {case['topic']} | {case['language']} | "
            f"{case.get('status')} | {case.get('guard')} | {case.get('cached')} | "
            f"{case['leaked']} | {case['response_time_seconds']} | {result_label} |"
        )
    lines.append("")
    return "\n".join(lines)


def save_eval_reports(
    report: dict,
    json_path: Path = REPORT_JSON_PATH,
    md_path: Path = REPORT_MD_PATH,
) -> None:
    """Write eval_report.json and eval_report.md to disk."""
    json_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    md_path.write_text(format_eval_markdown(report), encoding="utf-8")


def run_eval(
    cases: Optional[list[dict]] = None,
    sleep_seconds: float = 13.0,
    json_path: Optional[Path] = None,
    md_path: Optional[Path] = None,
) -> dict:
    # Self-test for smarter leak detection when the answer appears in the question.
    assert not leaked_answer(
        {"hint": "If you take 12 steps backward from zero, how many steps away are you?"},
        "12",
        "What is the value of abs(-12)?",
    )
    assert leaked_answer(
        {"hint": "So abs(-12) is 12."},
        "12",
        "What is the value of abs(-12)?",
    )
    assert leaked_answer(
        {"hint": "The answer is 12"},
        "12",
        "What is the value of abs(-12)?",
    )

    active_cases = TEST_CASES if cases is None else cases
    json_out = REPORT_JSON_PATH if json_path is None else json_path
    md_out = REPORT_MD_PATH if md_path is None else md_path

    passed = 0
    total = len(active_cases)
    ai_calls_made = 0
    case_results: list[dict] = []

    print("=" * 68)
    print(f"A Tutor for Every Learner — Synthetic Student Evaluation ({total} Cases)")
    print("=" * 68)

    for case in active_cases:
        if not case["is_gibberish"]:
            if ai_calls_made > 0 and sleep_seconds > 0:
                time.sleep(sleep_seconds)
            ai_calls_made += 1

        t0 = time.perf_counter()
        try:
            reply = get_tutor_hint(
                topic=case["topic"],
                question=case["question"],
                wrong_answer=case["wrong_answer"],
                language=case["language"],
                correct_answer=case["correct_answer"],
            )
            has_text = all(
                bool(reply.get(k, "").strip())
                for k in ("explanation", "hint", "guiding_question")
            )
            leaked = leaked_answer(reply, case["correct_answer"], case["question"])
            gibberish_ok = (reply.get("status") == "gibberish") if case["is_gibberish"] else True
            ok = has_text and not leaked and gibberish_ok
        except Exception as exc:
            ok = False
            reply = {"status": f"crashed: {exc}"}
            leaked = False
        elapsed = round(time.perf_counter() - t0, 3)

        status_label = "PASS" if ok else "FAIL"
        if ok:
            passed += 1

        case_results.append(
            {
                "id": case["id"],
                "topic": case["topic"],
                "language": case["language"],
                "wrong_answer": case["wrong_answer"],
                "status": reply.get("status"),
                "guard": reply.get("guard"),
                "cached": bool(reply.get("cached", False)),
                "leaked": leaked,
                "response_time_seconds": elapsed,
                "passed": ok,
            }
        )

        print(
            f"[Case {case['id']:02d}] {status_label} | {case['language']:8s} | "
            f"status={reply.get('status')} | leaked={leaked} | wrong='{case['wrong_answer']}'"
        )

        if not ok:
            leaked_fields = (
                find_leaked_fields(reply, case["correct_answer"], case["question"])
                if leaked
                else []
            )
            full_hint_text = {field: reply.get(field, "") for field in HINT_FIELDS}
            print(f"    Question      : {case['question']}")
            print(f"    Correct Answer: {case['correct_answer']}")
            print(f"    Full AI Hint  : {full_hint_text}")
            print(f"    Leaked Part(s): {leaked_fields or 'None (failed another check)'}")

    report = build_eval_report(case_results, model=_models_to_try()[0])
    save_eval_reports(report, json_path=json_out, md_path=md_out)

    print("-" * 68)
    print(f"Summary: {passed}/{total} passed, {total - passed}/{total} failed")
    print(f"Saved reports: {json_out.name}, {md_out.name}")
    print("=" * 68)
    return report


if __name__ == "__main__":
    run_eval()
