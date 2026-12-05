# ARCHITECTURE

**Audience:** SY CSE students
**Subjects (`quizzes.json`):** Basic Python, Data Structures, C Programming

## Student flow
1. Pick subject + language → GET /topics
2. Before quiz → GET /quiz/{topic}/before → POST /submit (stage "before")
3. Wrong answer → POST /hint → show level 1; "next hint" → POST /hint/level (2, then 3)
4. Explain it back → POST /explain → understood / partial / not_yet   (Stage 2)
5. After quiz → GET /quiz/{topic}/after → POST /submit (stage "after")
6. Result card → GET /progress/{student_id}
7. Teacher view → GET /insights/{topic}   (Stage 3)

## Hint pipeline (tutor.py → get_tutor_hint)
```
input → gibberish check ──yes──► gibberish response (no AI call)
          │no
          ▼
     hint_cache hit? ──yes──► cached result (cached: true, no AI call)
          │no
          ▼
     Gemini (GEMINI_MODEL, structured JSON, 20 s timeout per model, 1 attempt; frontend waits 90 s)
          │ 503/504/429/timeout → backups: 3.6-flash → 3.5-flash-lite → 3.1-flash-lite
          │ all fail → safe fallback message (status: fallback)
          ▼
     leak guard (Stage 2): leaked? → regenerate once → still leaked? → redact
          ▼
     save to hint_cache (only status ok and not redacted) → return
```

## Files
| File | Role |
|---|---|
| main.py | FastAPI app, endpoints, CORS, topic resolving |
| tutor.py | Prompt rules, Gemini calls, backups, fallback, gibberish check |
| database.py | SQLite (progress.db): progress, hint_cache, hint_level_logs |
| quizzes.json | Topics → before/after questions (id, concept, question, options, correct_answer) |
| eval_test.py | 10 synthetic students, LIVE AI (leak + crash checks) |
| test_mocked.py | Mocked tests, NO AI calls. Run after every change. |
| check_models.py | Shows which Gemini models respond right now |

## Endpoints (existing fields must never break)
| Method | Path | Required body fields | AI? |
|---|---|---|---|
| GET | / | | no |
| GET | /topics | | no |
| GET | /quiz/{topic}/{stage} | | no |
| POST | /hint | student_id, topic, question, wrong_answer (+ optional correct_answer, language) | yes |
| POST | /hint/level | student_id, topic, level (1-3) | no |
| POST | /submit | student_id, topic, stage (+ score OR answers) | no |
| GET | /progress/{student_id} | | no |

/hint response includes: status, weak_concept, confusion_reason, explanation, hint, guiding_question,
hints[3], cached.
