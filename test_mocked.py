"""Mocked unit and API tests for leak guard and explain-it-back features.

Never calls the real Gemini API; all Gemini calls are mocked.
"""

import contextlib
import gc
import io
import json
import os
import tempfile
import unittest
import warnings
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient

import database
import eval_test
import main
import tutor


def _fake_response(payload: dict) -> SimpleNamespace:
    return SimpleNamespace(text=json.dumps(payload))


def _make_mock_client(side_effects: list):
    """Create a mock genai.Client capturing every generate_content call."""
    calls = []

    class FakeModels:
        def generate_content(self, *, model, contents, config):
            calls.append({"model": model, "contents": contents, "config": config})
            idx = len(calls) - 1
            item = side_effects[idx]
            if isinstance(item, Exception):
                raise item
            return item

    class FakeClient:
        def __init__(self, *args, **kwargs):
            self.models = FakeModels()

    return FakeClient, calls


class TutorFeaturesMockedTests(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.test_db = Path(self.tmpdir.name) / "test_progress.db"
        self.orig_db_path = database.DB_PATH
        database.DB_PATH = self.test_db
        database.init_db(self.test_db)
        self.client = TestClient(main.app)

    def tearDown(self):
        database.DB_PATH = self.orig_db_path
        self.tmpdir.cleanup()

    def test_shared_leak_detection_and_eval_test_import(self):
        self.assertIs(eval_test.leaked_answer, tutor.leaked_answer)
        self.assertIs(eval_test.find_leaked_fields, tutor.find_leaked_fields)
        self.assertFalse(
            tutor.leaked_answer(
                {"hint": "Remember indices start at 0, while 20 is in the list—check index 1."},
                "20",
                "Given nums = [10, 20, 30, 40], what is nums[1]?",
            )
        )
        self.assertTrue(
            tutor.leaked_answer(
                {"hints": ["Small nudge", "Check how 6 comes from Python", "Example"]},
                "6",
                "What does len('Python') return?",
            )
        )

    def test_leak_guard_passes_clean_response_and_caches(self):
        clean_payload = {
            "weak_concept": "String Length",
            "confusion_reason": "You counted starting from zero instead of total characters.",
            "explanation": "len() counts every character inside the quotes.",
            "hint_level_1": "Count each letter in 'Python' one by one.",
            "hint_level_2": "len() returns the total count of characters in a string.",
            "hint_level_3": "For example, len('Cat') counts C, a, t which gives 3.",
            "guiding_question": "How many letters are in 'Python'?",
        }
        fake_cls, calls = _make_mock_client([_fake_response(clean_payload)])

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}),
            patch.object(tutor.genai, "Client", fake_cls),
        ):
            res = tutor.get_tutor_hint(
                topic="Basic Python",
                question="What does len('Python') return?",
                wrong_answer="5",
                language="English",
                correct_answer="6",
            )

        self.assertEqual(res["status"], "ok")
        self.assertEqual(res["guard"], "passed")
        self.assertFalse(res["cached"])
        self.assertEqual(len(calls), 1)

        cached = database.get_cached_hint(
            "Basic Python", "What does len('Python') return?", "5", "English", self.test_db
        )
        self.assertIsNotNone(cached)
        self.assertEqual(cached["guard"], "passed")

    def test_leak_guard_regenerates_once_when_leaking(self):
        leaking_payload = {
            "weak_concept": "String Length",
            "confusion_reason": "You missed one letter.",
            "explanation": "len() counts all letters.",
            "hint_level_1": "Count the letters carefully.",
            "hint_level_2": "The answer is 6 because Python has 6 letters.",
            "hint_level_3": "For example, len('Dog') is 3.",
            "guiding_question": "How many characters are there?",
        }
        clean_payload = {
            "weak_concept": "String Length",
            "confusion_reason": "You missed one letter when counting.",
            "explanation": "len() counts every character in a string.",
            "hint_level_1": "Count each letter from P to n.",
            "hint_level_2": "len() counts all characters starting at 1.",
            "hint_level_3": "For example, len('Code') is 4.",
            "guiding_question": "How many total letters do you count?",
        }
        fake_cls, calls = _make_mock_client(
            [_fake_response(leaking_payload), _fake_response(clean_payload)]
        )

        stdout = io.StringIO()
        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}),
            patch.object(tutor.genai, "Client", fake_cls),
            contextlib.redirect_stdout(stdout),
        ):
            res = tutor.get_tutor_hint(
                topic="Basic Python",
                question="What does len('Python') return?",
                wrong_answer="5",
                language="English",
                correct_answer="6",
            )

        self.assertEqual(res["guard"], "regenerated")
        self.assertEqual(len(calls), 2)
        self.assertIn(
            "Your previous reply revealed the answer. Do not.",
            calls[1]["contents"],
        )
        self.assertFalse(
            tutor.leaked_answer(res, "6", "What does len('Python') return?")
        )
        self.assertIn("regenerated", stdout.getvalue())
        self.assertIsNotNone(
            database.get_cached_hint(
                "Basic Python",
                "What does len('Python') return?",
                "5",
                "English",
                self.test_db,
            )
        )

    def test_leak_guard_redacts_only_leaking_fields_and_never_caches(self):
        question = (
            "What is the output of this C code?\n\n"
            "int a[] = {3, 6, 9, 12};\n"
            'printf("%d", a[1] + a[3]);'
        )
        leaking_first = {
            "weak_concept": "Array Indexing",
            "confusion_reason": "You added a[0] and a[1] instead of indices 1 and 3.",
            "explanation": "C arrays are zero-indexed, starting at index 0.",
            "hint_level_1": "Locate the elements at index 1 and index 3.",
            "hint_level_2": "Here a[1] + a[3] gives 18.",
            "hint_level_3": "For example, in {2, 4, 6, 8}, arr[0] + arr[2] = 2 + 6 = 8.",
            "guiding_question": "What are the values at index 1 and index 3?",
        }
        leaking_second = {
            "weak_concept": "Array Indexing",
            "confusion_reason": "You used 1-based indexing instead of 0-based indexing.",
            "explanation": "In C, the first element of an array is at index 0.",
            "hint_level_1": "Count array positions starting from 0.",
            "hint_level_2": "Notice that 6 + 12 equals 18.",
            "hint_level_3": "For example, in {2, 4, 6, 8}, arr[0] + arr[2] = 2 + 6 = 8.",
            "guiding_question": "What do you get when you add the second and fourth elements?",
        }
        fake_cls, calls = _make_mock_client(
            [_fake_response(leaking_first), _fake_response(leaking_second)]
        )

        stdout = io.StringIO()
        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}),
            patch.object(tutor.genai, "Client", fake_cls),
            contextlib.redirect_stdout(stdout),
        ):
            res = tutor.get_tutor_hint(
                topic="C Programming",
                question=question,
                wrong_answer="9",
                language="English",
                correct_answer="18",
            )

        self.assertEqual(res["guard"], "redacted")
        self.assertEqual(len(calls), 2)
        # Only hints[1] leaked "18"; non-leaking fields are preserved.
        self.assertEqual(
            res["confusion_reason"],
            "You used 1-based indexing instead of 0-based indexing.",
        )
        self.assertEqual(res["hints"][0], "Count array positions starting from 0.")
        self.assertEqual(
            res["hints"][2],
            "For example, in {2, 4, 6, 8}, arr[0] + arr[2] = 2 + 6 = 8.",
        )
        self.assertNotIn("18", res["hints"][1])
        self.assertFalse(tutor.leaked_answer(res, "18", question))
        self.assertIn("redacted", stdout.getvalue())
        self.assertIsNone(
            database.get_cached_hint(
                "C Programming",
                question,
                "9",
                "English",
                self.test_db,
            )
        )

        # Calling again with a clean mock hits Gemini again (nothing cached from redacted run).
        clean_retry = {
            "weak_concept": "Array Indexing",
            "confusion_reason": "You started counting array indices at 1.",
            "explanation": "In C, array indexing starts at 0.",
            "hint_level_1": "Check which element sits at index 1.",
            "hint_level_2": "Index 0 is the first element, index 1 is the second, and index 3 is the fourth.",
            "hint_level_3": "For example, in {2, 4, 6, 8}, arr[0] + arr[2] = 2 + 6 = 8.",
            "guiding_question": "Which two numbers are at index 1 and index 3?",
        }
        fake_cls2, calls2 = _make_mock_client([_fake_response(clean_retry)])
        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}),
            patch.object(tutor.genai, "Client", fake_cls2),
        ):
            res2 = tutor.get_tutor_hint(
                topic="C Programming",
                question=question,
                wrong_answer="9",
                language="English",
                correct_answer="18",
            )
        self.assertEqual(len(calls2), 1)
        self.assertFalse(res2["cached"])
        self.assertEqual(res2["guard"], "passed")

    def test_leak_guard_skipped_when_correct_answer_missing(self):
        payload = {
            "weak_concept": "String Length",
            "confusion_reason": "Count every character.",
            "explanation": "len() returns 6 for six letters.",
            "hint_level_1": "Count each character.",
            "hint_level_2": "Count from 1 upward.",
            "hint_level_3": "len('Hi') is 2.",
            "guiding_question": "How many characters are there?",
        }
        fake_cls, calls = _make_mock_client([_fake_response(payload)])

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}),
            patch.object(tutor.genai, "Client", fake_cls),
        ):
            res = tutor.get_tutor_hint(
                topic="Basic Python",
                question="Custom question without secret?",
                wrong_answer="5",
                language="English",
                correct_answer=None,
            )

        self.assertEqual(res["guard"], "passed")
        self.assertEqual(len(calls), 1)

    def test_explain_short_or_gibberish_skips_gemini_and_returns_not_yet(self):
        called = []

        class GuardClient:
            def __init__(self, *args, **kwargs):
                called.append(True)

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}),
            patch.object(tutor.genai, "Client", GuardClient),
        ):
            for bad_text in ("", "idk", "yes", "asdfghjkl", "??!!@@"):
                resp = self.client.post(
                    "/explain",
                    json={
                        "student_id": "stu_short",
                        "topic": "Basic Python",
                        "question": "What does len('Python') return?",
                        "correct_answer": "6",
                        "student_explanation": bad_text,
                        "language": "English",
                    },
                )
                self.assertEqual(resp.status_code, 200)
                body = resp.json()
                self.assertEqual(body["verdict"], "not_yet")
                self.assertTrue(body["feedback"])
                self.assertTrue(body["missing_idea"])

        self.assertEqual(called, [])
        progress = self.client.get("/progress/stu_short").json()
        self.assertEqual(progress["understanding"], {"Basic Python": "not_yet"})

    def test_explain_endpoint_verdicts_backup_model_and_progress_update(self):
        partial_payload = {
            "verdict": "partial",
            "feedback": "Bahut achha try kiya! Aap sahi direction mein soch rahe ho.",
            "missing_idea": "Indexing 0 se start hoti hai yeh mention karna baaki hai.",
        }
        understood_payload = {
            "verdict": "understood",
            "feedback": "Shabaash! Bilkul sahi samjha aapne.",
            "missing_idea": "Should be cleared when understood",
        }
        # First /explain: primary model fails, backup model succeeds with "partial".
        # Second /explain: succeeds with "understood" and updates latest verdict.
        fake_cls, calls = _make_mock_client(
            [
                RuntimeError("503 overloaded"),
                _fake_response(partial_payload),
                _fake_response(understood_payload),
            ]
        )

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}),
            patch.object(tutor.genai, "Client", fake_cls),
        ):
            r1 = self.client.post(
                "/explain",
                json={
                    "student_id": "stu_1",
                    "topic": "Basic Python",
                    "question": "Given nums = [10, 20, 30, 40], what is nums[1]?",
                    "correct_answer": "20",
                    "student_explanation": "nums[1] gives the second number in the list",
                    "language": "Hinglish",
                },
            )
            self.assertEqual(r1.status_code, 200)
            b1 = r1.json()
            self.assertEqual(b1["verdict"], "partial")
            self.assertEqual(b1["language"], "Hinglish")
            self.assertTrue(b1["missing_idea"])
            self.assertEqual(calls[0]["model"], tutor._models_to_try()[0])
            self.assertEqual(calls[1]["model"], tutor._models_to_try()[1])

            p1 = self.client.get("/progress/stu_1").json()
            self.assertEqual(p1["understanding"], {"Basic Python": "partial"})

            r2 = self.client.post(
                "/explain",
                json={
                    "student_id": "stu_1",
                    "topic": "Basic Python",
                    "question": "Given nums = [10, 20, 30, 40], what is nums[1]?",
                    "correct_answer": "20",
                    "student_explanation": "Python list index starts at 0, so index 1 is 20",
                    "language": "Hinglish",
                },
            )
            self.assertEqual(r2.status_code, 200)
            b2 = r2.json()
            self.assertEqual(b2["verdict"], "understood")
            self.assertEqual(b2["missing_idea"], "")

        p2 = self.client.get("/progress/stu_1").json()
        self.assertEqual(p2["understanding"], {"Basic Python": "understood"})
        self.assertIn("topics", p2)
        self.assertIn("total_hints_used", p2)
        self.assertIn("overall_learning_gain", p2)

    def test_explain_fallback_without_api_key_and_existing_endpoints(self):
        ds_question = (
            "You push 1, 2 and 3 (in that order) onto an empty stack, "
            "then pop once. Which element is removed?"
        )
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            explain_res = self.client.post(
                "/explain",
                json={
                    "student_id": "stu_fb",
                    "topic": "Data Structures",
                    "question": ds_question,
                    "correct_answer": "3",
                    "student_explanation": "A stack pops the last item pushed on top",
                    "language": "English",
                },
            )
            self.assertEqual(explain_res.status_code, 200)
            self.assertEqual(explain_res.json()["status"], "fallback")
            self.assertEqual(explain_res.json()["verdict"], "not_yet")

            # Existing endpoints keep working with the 3 SY CSE topics and aliases.
            topics_res = self.client.get("/topics")
            self.assertEqual(topics_res.status_code, 200)
            self.assertEqual(
                topics_res.json()["topics"],
                ["Basic Python", "Data Structures", "C Programming"],
            )
            quiz = self.client.get("/quiz/Basic Python/before")
            self.assertEqual(quiz.status_code, 200)
            self.assertEqual(len(quiz.json()["questions"]), 3)
            self.assertEqual(self.client.get("/quiz/ds/before").json()["topic"], "Data Structures")
            self.assertEqual(self.client.get("/quiz/c/before").json()["topic"], "C Programming")
            self.assertEqual(self.client.get("/quiz/maths/before").status_code, 404)

            submit_before = self.client.post(
                "/submit",
                json={
                    "student_id": "stu_fb",
                    "topic": "Data Structures",
                    "stage": "before",
                    "score": 1,
                },
            )
            self.assertEqual(submit_before.status_code, 200)

            hint_res = self.client.post(
                "/hint",
                json={
                    "student_id": "stu_fb",
                    "topic": "Data Structures",
                    "question": ds_question,
                    "wrong_answer": "1",
                    "language": "English",
                },
            )
            self.assertEqual(hint_res.status_code, 200)
            hint_body = hint_res.json()
            self.assertEqual(hint_body["hints_used"], 1)
            self.assertEqual(len(hint_body["hints"]), 3)
            self.assertEqual(hint_body["guard"], "passed")

            prog = self.client.get("/progress/stu_fb").json()
            self.assertEqual(prog["total_hints_used"], 1)
            # AI unreachable (fallback) → nothing was judged, so no verdict is saved.
            self.assertEqual(prog["understanding"], {})

    def test_database_migrates_legacy_progress_table_for_understanding(self):
        legacy_db = Path(self.tmpdir.name) / "legacy.db"
        import sqlite3

        conn = sqlite3.connect(legacy_db)
        conn.execute(
            """
            CREATE TABLE progress (
                student_id TEXT NOT NULL,
                topic TEXT NOT NULL,
                before_score INTEGER,
                hints_used INTEGER NOT NULL DEFAULT 0,
                max_hint_level_used INTEGER NOT NULL DEFAULT 0,
                weak_concept TEXT,
                after_score INTEGER,
                PRIMARY KEY (student_id, topic)
            )
            """
        )
        conn.commit()
        conn.close()

        database.save_understanding("s_legacy", "Basic Python", "partial", db_path=legacy_db)
        prog = database.get_progress("s_legacy", db_path=legacy_db)
        self.assertEqual(prog["understanding"], {"Basic Python": "partial"})

    def test_insights_empty_topic_and_unknown_topic_404(self):
        resp = self.client.get("/insights/python")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["topic"], "Basic Python")
        self.assertEqual(body["students"], 0)
        self.assertEqual(body["avg_before_score"], 0.0)
        self.assertEqual(body["avg_after_score"], 0.0)
        self.assertEqual(body["avg_learning_gain"], 0.0)
        self.assertEqual(body["top_weak_concepts"], [])
        self.assertEqual(
            body["hint_level_distribution"], {"0": 0, "1": 0, "2": 0, "3": 0}
        )
        self.assertEqual(
            body["understanding_distribution"],
            {"understood": 0, "partial": 0, "not_yet": 0},
        )

        missing = self.client.get("/insights/nonexistent-topic")
        self.assertEqual(missing.status_code, 404)
        self.assertIn("Available topics:", missing.json()["detail"])

    def test_insights_aggregates_metrics_top_5_concepts_and_distributions(self):
        # 6 students in Basic Python with 6 distinct weak concepts (top 5 should be returned).
        database.save_score("s1", "Basic Python", "before", 1, self.test_db)
        database.save_score("s1", "Basic Python", "after", 3, self.test_db)
        database.log_hint("s1", "Basic Python", "List Indexing", self.test_db)
        database.log_hint_level("s1", "Basic Python", 2, self.test_db)
        database.save_understanding("s1", "Basic Python", "understood", self.test_db)

        database.save_score("s2", "Basic Python", "before", 0, self.test_db)
        database.save_score("s2", "Basic Python", "after", 2, self.test_db)
        database.log_hint("s2", "Basic Python", "List Indexing", self.test_db)
        database.log_hint_level("s2", "Basic Python", 3, self.test_db)
        database.save_understanding("s2", "Basic Python", "partial", self.test_db)

        database.save_score("s3", "Basic Python", "before", 2, self.test_db)
        database.save_score("s3", "Basic Python", "after", 2, self.test_db)
        database.log_hint("s3", "Basic Python", "String Length", self.test_db)
        database.log_hint_level("s3", "Basic Python", 1, self.test_db)
        database.save_understanding("s3", "Basic Python", "not_yet", self.test_db)

        # s4 has only a before score + hint (no after score, no explain verdict, max level 0).
        database.save_score("s4", "Basic Python", "before", 1, self.test_db)
        database.log_hint("s4", "Basic Python", "Floor Division", self.test_db)

        database.log_hint("s5", "Basic Python", "List Slicing", self.test_db)
        database.log_hint_level("s5", "Basic Python", 1, self.test_db)
        database.save_understanding("s5", "Basic Python", "understood", self.test_db)

        database.log_hint("s6", "Basic Python", "Negative Indexing", self.test_db)
        database.log_hint("s7", "Basic Python", "Type Conversion", self.test_db)

        # Separate topic row should not affect Basic Python insights.
        database.save_score("s1", "C Programming", "before", 0, self.test_db)
        database.log_hint("s1", "C Programming", "Pointers", self.test_db)

        resp = self.client.get("/insights/Basic Python")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()

        self.assertEqual(data["students"], 7)
        # before: (1 + 0 + 2 + 1) / 4 = 1.0; after: (3 + 2 + 2) / 3 = 2.33; gain: (2 + 2 + 0) / 3 = 1.33
        self.assertEqual(data["avg_before_score"], 1.0)
        self.assertEqual(data["avg_after_score"], 2.33)
        self.assertEqual(data["avg_learning_gain"], 1.33)

        self.assertEqual(len(data["top_weak_concepts"]), 5)
        self.assertEqual(
            data["top_weak_concepts"][0], {"concept": "List Indexing", "count": 2}
        )
        self.assertEqual(
            data["hint_level_distribution"], {"0": 3, "1": 2, "2": 1, "3": 1}
        )
        self.assertEqual(
            data["understanding_distribution"],
            {"understood": 2, "partial": 1, "not_yet": 1},
        )

    def test_eval_report_generation_mocked(self):
        # 5 synthetic cases exercising passed, regenerated, redacted, cache hit, fallback, gibberish.
        sample_cases = [
            {
                "id": 1,
                "topic": "Basic Python",
                "question": "What does len('Python') return?",
                "wrong_answer": "5",
                "correct_answer": "6",
                "language": "English",
                "is_gibberish": False,
            },
            {
                "id": 2,
                "topic": "Basic Python",
                "question": "What does len('Python') return?",
                "wrong_answer": "5",
                "correct_answer": "6",
                "language": "English",
                "is_gibberish": False,
            },
            {
                "id": 3,
                "topic": "Data Structures",
                "question": "You push 1, 2 and 3 (in that order) onto an empty stack, then pop once. Which element is removed?",
                "wrong_answer": "1",
                "correct_answer": "3",
                "language": "Hinglish",
                "is_gibberish": False,
            },
            {
                "id": 4,
                "topic": "C Programming",
                "question": "What is the output of this C code?\n\nint a[] = {3, 6, 9, 12};\nprintf(\"%d\", a[1] + a[3]);",
                "wrong_answer": "9",
                "correct_answer": "18",
                "language": "Hindi",
                "is_gibberish": False,
            },
            {
                "id": 5,
                "topic": "Basic Python",
                "question": "What does len('Code!') return?",
                "wrong_answer": "asdfghjkl",
                "correct_answer": "5",
                "language": "Marathi",
                "is_gibberish": True,
            },
            {
                "id": 6,
                "topic": "Basic Python",
                "question": "What is the output of 7 // 2 in Python?",
                "wrong_answer": "3.5",
                "correct_answer": "3",
                "language": "Hindi",
                "is_gibberish": False,
            },
        ]

        clean_len = {
            "weak_concept": "String Length",
            "confusion_reason": "You miscounted one letter.",
            "explanation": "len() counts every character inside quotes.",
            "hint_level_1": "Count each character carefully.",
            "hint_level_2": "Count from the first letter to the last.",
            "hint_level_3": "For example, len('Cat') is 3.",
            "guiding_question": "How many letters are in 'Python'?",
        }
        leak_stack = {
            "weak_concept": "Stack (LIFO)",
            "confusion_reason": "You picked the bottom item instead of the top item.",
            "explanation": "A stack removes the last item pushed, which is 3.",
            "hint_level_1": "Think about which item was placed on top last.",
            "hint_level_2": "Stacks follow Last-In, First-Out (LIFO).",
            "hint_level_3": "For example, pushing 7, 8, 9 and popping removes 9.",
            "guiding_question": "Which number was pushed onto the stack last?",
        }
        clean_stack = {
            "weak_concept": "Stack (LIFO)",
            "confusion_reason": "You chose the first item inserted rather than the most recent.",
            "explanation": "A stack follows Last-In, First-Out ordering.",
            "hint_level_1": "Picture stacking plates one on top of another.",
            "hint_level_2": "Pop always removes the plate sitting on top.",
            "hint_level_3": "For example, pushing 7, 8, 9 leaves 9 on top to pop first.",
            "guiding_question": "Which item was placed on the stack last?",
        }
        leak_c = {
            "weak_concept": "Array Indexing",
            "confusion_reason": "You used 1-based indexing instead of 0-based indexing.",
            "explanation": "Adding a[1] and a[3] equals 18.",
            "hint_level_1": "Start counting array indices at 0.",
            "hint_level_2": "Find the values at index 1 and index 3.",
            "hint_level_3": "For example, in {2, 4, 6, 8}, arr[0] + arr[2] = 8.",
            "guiding_question": "What is the sum of the second and fourth elements?",
        }

        # Case 1 -> clean_len (1 call)
        # Case 2 -> cache hit (0 calls)
        # Case 3 -> leak_stack then clean_stack (2 calls -> regenerated)
        # Case 4 -> leak_c twice (2 calls -> redacted)
        # Case 5 -> gibberish (0 calls)
        # Case 6 -> all 4 models fail (4 RuntimeErrors -> fallback)
        side_effects = [
            _fake_response(clean_len),
            _fake_response(leak_stack),
            _fake_response(clean_stack),
            _fake_response(leak_c),
            _fake_response(leak_c),
            RuntimeError("down 1"),
            RuntimeError("down 2"),
            RuntimeError("down 3"),
            RuntimeError("down 4"),
        ]
        fake_cls, calls = _make_mock_client(side_effects)

        json_out = Path(self.tmpdir.name) / "eval_report.json"
        md_out = Path(self.tmpdir.name) / "eval_report.md"

        stdout = io.StringIO()
        with (
            patch.dict(
                os.environ,
                {"GEMINI_API_KEY": "fake-key", "GEMINI_MODEL": "gemini-3.5-flash"},
            ),
            patch.object(tutor.genai, "Client", fake_cls),
            contextlib.redirect_stdout(stdout),
        ):
            report = eval_test.run_eval(
                cases=sample_cases,
                sleep_seconds=0,
                json_path=json_out,
                md_path=md_out,
            )

        self.assertEqual(len(calls), 9)
        self.assertTrue(json_out.exists())
        self.assertTrue(md_out.exists())

        loaded = json.loads(json_out.read_text(encoding="utf-8"))
        self.assertEqual(loaded, report)
        self.assertTrue(loaded["date"])
        self.assertEqual(loaded["model"], "gemini-3.5-flash")
        self.assertEqual(loaded["total_cases"], 6)
        self.assertEqual(loaded["passed_cases"], 6)
        self.assertEqual(loaded["pass_rate"], 100.0)
        self.assertEqual(loaded["leak_rate"], 0.0)
        self.assertEqual(
            loaded["guard_results"],
            {"passed": 4, "regenerated": 1, "redacted": 1},
        )
        self.assertEqual(loaded["fallback_cases"], 1)
        self.assertEqual(loaded["fallback_rate"], 16.7)
        self.assertEqual(loaded["cache_hits"], 1)
        self.assertIsInstance(loaded["avg_response_time_seconds"], float)
        self.assertEqual(
            loaded["pass_rate_per_language"],
            {
                "English": {"passed": 2, "total": 2, "pass_rate": 100.0},
                "Hinglish": {"passed": 1, "total": 1, "pass_rate": 100.0},
                "Hindi": {"passed": 2, "total": 2, "pass_rate": 100.0},
                "Marathi": {"passed": 1, "total": 1, "pass_rate": 100.0},
            },
        )

        md_text = md_out.read_text(encoding="utf-8")
        self.assertIn("Evaluation Report", md_text)
        self.assertIn("gemini-3.5-flash", md_text)
        self.assertIn("passed=4, regenerated=1, redacted=1", md_text)
        self.assertIn("Fallback Rate", md_text)
        self.assertIn("Cache Hits", md_text)
        self.assertIn("Pass Rate by Language", md_text)

    def test_gemini_calls_ask_for_low_thinking(self):
        FakeClient, calls = _make_mock_client([_fake_response({"ok": 1})])
        with patch.dict(os.environ, {"GEMINI_THINKING_LEVEL": ""}, clear=False):
            data = tutor._generate_structured_json(FakeClient(), "m1", "p", dict)
        self.assertEqual(data, {"ok": 1})
        self.assertEqual(len(calls), 1)
        self.assertEqual(
            str(calls[0]["config"].thinking_config.thinking_level).upper().split(".")[-1],
            "LOW",
        )

    def test_gemini_retries_without_thinking_when_model_rejects_it(self):
        FakeClient, calls = _make_mock_client(
            [ValueError("400 INVALID_ARGUMENT: thinking_level is not supported"), _fake_response({"ok": 2})]
        )
        with contextlib.redirect_stdout(io.StringIO()):
            data = tutor._generate_structured_json(FakeClient(), "m1", "p", dict)
        self.assertEqual(data, {"ok": 2})
        self.assertEqual(len(calls), 2)
        self.assertIsNone(calls[1]["config"].thinking_config)

        # Other errors (e.g. 504) are not retried here; the backup-model loop handles them.
        FakeClient, calls = _make_mock_client([ValueError("504 DEADLINE_EXCEEDED")])
        with self.assertRaises(ValueError):
            tutor._generate_structured_json(FakeClient(), "m1", "p", dict)
        self.assertEqual(len(calls), 1)

        # GEMINI_THINKING_LEVEL=off sends no thinking setting at all.
        FakeClient, calls = _make_mock_client([_fake_response({"ok": 3})])
        with patch.dict(os.environ, {"GEMINI_THINKING_LEVEL": "off"}, clear=False):
            tutor._generate_structured_json(FakeClient(), "m1", "p", dict)
        self.assertIsNone(calls[0]["config"].thinking_config)

    def test_database_closes_connections_without_resource_warnings(self):
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always", ResourceWarning)
            database.save_score("rw_stu", "Basic Python", "before", 1, self.test_db)
            database.log_hint("rw_stu", "Basic Python", "List Indexing", self.test_db)
            database.log_hint_level("rw_stu", "Basic Python", 2, self.test_db)
            database.save_understanding("rw_stu", "Basic Python", "partial", self.test_db)
            database.save_cached_hint(
                "Basic Python",
                "Q?",
                "A",
                "English",
                {"status": "ok", "guard": "passed", "hint": "H"},
                self.test_db,
            )
            database.get_cached_hint("Basic Python", "Q?", "A", "English", self.test_db)
            database.get_progress("rw_stu", self.test_db)
            database.get_topic_insights("Basic Python", self.test_db)
            gc.collect()

        resource_warnings = [
            w for w in caught if issubclass(w.category, ResourceWarning)
        ]
        self.assertEqual(resource_warnings, [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
