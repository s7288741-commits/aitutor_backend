# GOTCHAS: traps we already stepped in. Read before touching tutor.py or .env.

## Gemini API key and setup
- AI Studio now issues keys starting with `AQ.`. That is NORMAL. Do not hunt for an `AIza...` key.
- NEVER use `genai.Client(vertexai=True, ...)`. It routes to Google Cloud Vertex AI and fails with
  403 SERVICE_DISABLED. Use plain `genai.Client(api_key=...)`.
- `os.getenv('GEMINI_API_KEY')`: the argument is the variable NAME, never the key itself.
- `.env` format: `GEMINI_API_KEY=AQ....` on one line, no spaces, no quotes.
- Never paste keys into any chat. If a key leaks, delete it at aistudio.google.com/apikey.

## Models
- `gemini-2.5-flash` is BLOCKED for new users (404). Main model: `gemini-3.5-flash` (set in .env GEMINI_MODEL).
- Backups that worked: `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`.
- `gemini-3.7-flash` / `gemini-3.8-flash` often return 503/504 (overloaded).
- A model appearing in `models.list()` does NOT mean it works. Test it with `check_models.py`.

## Errors and what they mean
- 401 ACCESS_TOKEN_TYPE_UNSUPPORTED → wrong client setup or wrong key
- 403 SERVICE_DISABLED → vertexai=True is on somewhere (or GOOGLE_GENAI_USE_VERTEXAI is set)
- 404 → model retired or blocked → pick another model
- 429 → free quota: about 5 requests/min and about 20/day PER MODEL. The daily limit resets every 24 h.
- 503 / 504 → Google overloaded, temporary → backup models handle it
- Without a timeout, the SDK silently retries for minutes and looks "stuck". We use timeout=20000 per model, attempts=1. Up to 4 models = 80 s, so the frontend waits 90 s for /hint and /explain (services/api.ts AI_TIMEOUT_MS).

## Testing
- `eval_test.py` uses about 8 live AI calls. Do NOT run it casually. Run it only on fresh-quota days.
- `status=fallback` + PASS ≠ working. It means the AI was never reached.
- The leak checker must ignore numbers that appear in the question itself (abs(-12) → "12" is not a leak).
- Antigravity's sandbox has NO internet. Its "tests passed" means mocks only. Always re-test live on the Mac.

## Environment (Mac)
- Use global `python3` (/Library/Frameworks/Python.framework/Versions/3.14). `.venv` is empty. Ignore it.
- Stop a running command with Control + C (not Cmd + C).
- The server blocks its terminal. Open a 2nd terminal tab (+) for other commands.

## Content
- AI-written quiz questions can have 2 correct options. A human must check every answer key.
  (We fixed: "Next week he ___" had "starts"; "Tomorrow I ___" had "visit".)
- Editing JSON by hand can break it. Validate with: `python3 -c "import json; json.load(open('quizzes.json'))"`

## Database
- Python's `with sqlite3.connect(...) as conn:` only commits/rolls back; it does NOT close the connection. Always close via `finally: conn.close()` in `_get_connection()`.
- Gemini 3 "thinks" a lot by default: /explain took >30 s and got 504 DEADLINE_EXCEEDED (the SDK sends our timeout to Google). We send thinking_level LOW (GEMINI_THINKING_LEVEL in .env, "off" disables); a model that rejects it is retried without it. Success lines print "[Gemini ok] model=... in Xs".
