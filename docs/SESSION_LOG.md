# SESSION LOG (newest at the bottom, at most 5 lines per entry, file ≤ 60 lines)

## 29 Nov
- Built the core backend with Antigravity. Fixed the API key setup (AQ key, no vertexai), switched to gemini-3.5-flash.
- eval_test.py 10/10 live. Fixed the leak checker's false alarm. Pushed to GitHub with a README.

## 1 Dec
- Data-driven subjects: GET /topics, 2 new topics; fixed 2 ambiguous English questions.
- Stage 1 done: hint ladder, hint_cache, POST /hint/level, test_mocked.py added.
- Added AGENTS.md + docs/ context system and session routines.

## 2 Dec
- Stage 2 done: leak guard (regenerate once → redact leaking fields) and POST /explain (understood/partial/not_yet).
- Verified py_compile and test_mocked.py (9/9 mocked tests passing).

## 2 Dec (Stage 3)
- Stage 3 done: GET /insights/{topic} (teacher insights from SQLite) and eval_test.py JSON/Markdown reports.
- Fixed SQLite ResourceWarning by closing connections in database.py; test_mocked.py 13/13 passing.
