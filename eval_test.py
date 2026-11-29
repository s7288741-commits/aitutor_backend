"""Evaluation script with 10 synthetic (fake) student mistake test cases.

Runs each case through tutor.py and verifies:
(a) No direct final answer is leaked.
(b) Gibberish and edge inputs are handled without crashing.
"""

import re
import time
from tutor import get_tutor_hint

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


HINT_FIELDS = ("confusion_reason", "explanation", "hint", "guiding_question")


def _leak_pattern(correct_answer: str, question: str = "") -> str:
    """Build a regex to detect leaked answers, accounting for answers already in the question."""
    ans_escaped = re.escape(correct_answer.lower())
    in_question = bool(
        question and re.search(rf"(?<!\w){ans_escaped}(?!\w)", question.lower())
    )
    if in_question:
        return (
            rf"(?:\b(?:answer\s+is|output\s+is|is|equals|becomes|returns|gives)\s+|=\s*)"
            rf"(?<![\w.-]){ans_escaped}(?!\w|\.\d)"
        )
    return rf"(?<![\w.-]){ans_escaped}(?!\w|\.\d)"


def find_leaked_fields(
    response: dict, correct_answer: str, question: str = ""
) -> list[str]:
    """Return which response fields triggered a direct-answer leak match."""
    pattern = _leak_pattern(correct_answer, question)
    return [
        field
        for field in HINT_FIELDS
        if re.search(pattern, str(response.get(field, "")).lower())
    ]


def leaked_answer(response: dict, correct_answer: str, question: str = "") -> bool:
    """Check if the tutor accidentally revealed the exact final answer."""
    combined = " ".join(str(response.get(field, "")) for field in HINT_FIELDS).lower()
    pattern = _leak_pattern(correct_answer, question)
    return bool(re.search(pattern, combined))


def run_eval() -> None:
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

    passed = 0
    total = len(TEST_CASES)
    ai_calls_made = 0

    print("=" * 68)
    print("A Tutor for Every Learner — Synthetic Student Evaluation (10 Cases)")
    print("=" * 68)

    for case in TEST_CASES:
        if not case["is_gibberish"]:
            if ai_calls_made > 0:
                time.sleep(13)
            ai_calls_made += 1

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

        status_label = "PASS" if ok else "FAIL"
        if ok:
            passed += 1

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

    print("-" * 68)
    print(f"Summary: {passed}/{total} passed, {total - passed}/{total} failed")
    print("=" * 68)


if __name__ == "__main__":
    run_eval()
