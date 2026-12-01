# AGENTS.md: A Tutor for Every Learner (backend)

Read this first in every session. Keep this file under 60 lines.

## Project in one line
An AI tutor that never gives the answer. It gives hints in 4 languages and proves
learning 3 ways: score gain, fewer hints needed, and explaining the answer back.
Hackathon deadline: 6 Dec, 11:59 pm IST (we submit by 6 pm).

## Stack
Python 3.14 (global `python3`, NOT `.venv`), FastAPI, Uvicorn, SQLite,
Google Gemini via `google-genai`, `python-dotenv`. Cost must stay ₹0.

## Files to read on "start session"
- `docs/TODO.md`: what is done and what's next (source of truth)
- `docs/GOTCHAS.md`: known traps. Read BEFORE changing tutor.py or .env.
- `docs/ARCHITECTURE.md`: only if the task touches endpoints, the DB or the AI pipeline
- `docs/ROADMAP.md`: only if planning or prioritising

## Hard rules
1. NEVER call the real Gemini API in tests. Use mocks (`test_mocked.py`). Free quota is about 20 calls per model per day.
2. NEVER print, log or commit the API key. `.env` stays git-ignored.
3. Keep every existing endpoint and response field working. The frontend depends on them.
4. Change only the files the task names. Ask before touching others.
5. Small steps: one feature per session/chat. Big multi-file prompts crash the agent.
6. After any change: run `python3 -m py_compile *.py` and `python3 test_mocked.py`.
7. Explain changes in plain English. The owner must be able to explain them to judges.

## Session routines
When I say **"start session"**:
1. Read `docs/TODO.md` and `docs/GOTCHAS.md`.
2. Run `git status` and report anything uncommitted.
3. Reply in at most 8 lines: last thing done, next task, any risks. Then wait.

When I say **"end session"**:
1. Run py_compile and `test_mocked.py`, and report the results.
2. Update `docs/TODO.md` (tick what's done, add new items).
3. Add one dated entry to `docs/SESSION_LOG.md` (at most 5 lines). If the log is over 60 lines,
   delete the oldest entries.
4. Add any new trap we hit to `docs/GOTCHAS.md`.
5. Show me the exact git commands to commit and push. Do not push yourself.

## File size ceilings (keep context cheap)
AGENTS.md ≤ 60 lines · each file in docs/ ≤ 100 lines · SESSION_LOG.md ≤ 60 lines.
If a file would go over, summarise or delete old content instead of appending.
