# A Tutor for Every Learner: AI Backend

An AI tutor for **SY CSE students** that **teaches instead of telling**. When a student gets a question wrong, the AI works out *why* they were confused, explains the idea in their own language, and gives **one small hint**. It never gives away the answer.

It proves learning with a **Before quiz → AI hints → After quiz** loop and stores the improvement as a **Learning Gain** score.

**Audience:** SY CSE students
**Topics:** Basic Python, Data Structures, C Programming
**Languages:** English, Hinglish, Hindi, Marathi

---

## How it works

```
Before quiz  →  wrong answer  →  AI hint (no answer revealed)  →  After quiz  →  Learning Gain
```

1. The student takes a 3-question **Before** quiz, and the score is saved.
2. For each wrong answer, the AI tutor:
   - finds the reason for the confusion,
   - explains the concept simply in the student's language,
   - gives one hint and one guiding question.
3. The student takes 3 **new** questions in the **After** quiz.
4. **Learning Gain = After score − Before score** shows whether they actually learned.

---

## Tech stack (₹0)

| Part | Tool |
|---|---|
| API server | Python, FastAPI, Uvicorn |
| AI | Google Gemini API (free tier) via `google-genai` |
| Database | SQLite (built into Python) |
| Secrets | `python-dotenv` (`.env` file, never committed) |

---

## Setup

```bash
git clone <https://github.com/s7288741-commits/aitutor_backend>
cd aitutor_backend
python3 -m pip install -r requirements.txt
```

Get a free API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey), then create a file named `.env` in this folder:

```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash
```

> `.env` is listed in `.gitignore`. Never commit it or share your key.

Run the server:

```bash
python3 -m uvicorn main:app --reload
```

Open **http://127.0.0.1:8000/docs** to see and test every endpoint.

---

## API endpoints

Base URL: `http://127.0.0.1:8000` (CORS is enabled for the frontend)

| Method | Endpoint | Purpose | Uses AI? |
|---|---|---|---|
| GET | `/` | Health check | No |
| GET | `/quiz/{topic}/{stage}` | Get 3 quiz questions | No |
| POST | `/hint` | Get an AI hint for a wrong answer | **Yes** |
| POST | `/submit` | Save a Before/After quiz score | No |
| GET | `/progress/{student_id}` | Scores, hints used, weak concepts, Learning Gain | No |

**`/quiz` values:** `topic` = `Basic Python`, `Data Structures`, or `C Programming` (or aliases like `python`, `ds`, `c`); `stage` = `before` or `after`.

**`POST /hint` body**

```json
{
  "student_id": "s1",
  "topic": "Basic Python",
  "question": "What is the output of print(len('Hello'))?",
  "wrong_answer": "4",
  "correct_answer": "5",
  "language": "Hinglish"
}
```

Required: `student_id`, `topic`, `question`, `wrong_answer`. Optional: `correct_answer` (helps the AI, never shown to the student) and `language`.

**`POST /submit` body**

```json
{
  "student_id": "s1",
  "topic": "Basic Python",
  "stage": "before",
  "score": 1
}
```

Required: `student_id`, `topic`, `stage`. Send either `score` or `answers`.

---

## Testing

```bash
python3 eval_test.py
```

This runs **10 synthetic (fake) students**, with no real personal data, across all 3 topics and all 4 languages, including gibberish inputs. For each case it checks:

- **No answer leak:** the AI must not reveal the correct answer.
- **No crash:** gibberish input is handled safely.

Latest result: initial 2-topic eval **10/10 passed** with live Gemini responses (3-topic SY CSE eval ready to run).

> Each run uses about 8 AI requests. The free tier allows about 20 requests per model per day, so don't run it repeatedly.

`check_models.py` checks which Gemini models are responding right now. It's useful if a model is busy.

---

## Reliability

- **Backup models:** if the main model is busy (503/504) or rate-limited (429), the tutor automatically tries `gemini-3.6-flash`, `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`.
- **Fast fail:** each AI call times out after 30 seconds instead of hanging.
- **Safe fallback:** if every model fails, the student still gets a helpful default message instead of an error.
- **Key safety:** error logs hide the API key as `[REDACTED]`.

---

## Project structure

```
aitutor_backend/
├── main.py            # FastAPI server and the endpoints
├── tutor.py           # AI tutor engine (prompt rules, backups, fallback)
├── database.py        # SQLite storage and Learning Gain calculation
├── quizzes.json       # Before/After questions for all 3 SY CSE topics
├── eval_test.py       # 10 synthetic-student safety tests
├── check_models.py    # Checks which Gemini models are available
├── requirements.txt   # Python packages
└── .gitignore         # Keeps .env and the database out of Git
```

---

## Team

- **Backend (AI tutor, database, testing):** this repository
- **Frontend (website screens, progress dashboard, demo video):** teammate
