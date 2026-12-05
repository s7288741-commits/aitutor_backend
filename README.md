# Mentora: A Tutor for Every Learner

**Understand. Learn. Master.** An AI tutor for **SY CSE students** that **teaches instead of telling**.

Most AI tutors check whether the student got the right answer. Mentora checks whether they **understood**, and proves it three ways:

| # | Proof | How it is measured |
|---|---|---|
| 01 | **Score went up** | 3 diagnostic questions before tutoring, 3 *different* questions after. Learning gain = after − before. |
| 02 | **Needed less help** | Hints come in 3 levels. Mentora records the highest level the student needed. |
| 03 | **Can explain why** | The student explains a correct answer in their own words. The AI judges it *understood*, *partly* or *not yet*. |

**Subjects:** Basic Python, Data Structures, C Programming
**Languages:** English, Hinglish, हिन्दी (Hindi), मराठी (Marathi)
**Cost:** ₹0 (Gemini free tier, SQLite)

> Homingo Hackathon · Track C3 · *A Tutor for Every Learner*

---

## Final evaluation (live Gemini, 5 Dec 2026)

`eval_test.py` runs 10 synthetic students (no real personal data) across all 3 subjects and all 4 languages, including gibberish input.

| Metric | Result |
|---|---|
| Cases passed | **10/10 (100%)** |
| Answers that reached a student | **0/10 (0%)** |
| Leak guard | 8 clean; **2 hints contained the answer and were caught and redacted** |
| Fell back to the "tutor is busy" message | 0/10 |
| Pass rate per language | English 3/3, Hinglish 3/3, Hindi 2/2, Marathi 2/2 |
| Response time (8 AI cases) | median 5.5 s; slowest 22.7 s |

The full report is written to `eval_report.md` and `eval_report.json` on each run.

`test_mocked.py` adds **15 automated tests that use no AI quota**. They cover the leak guard, the cache, the backup models, explain-it-back, the teacher insights and the database.

---

## How it works

```mermaid
flowchart LR
    S(["Student"]) --> FE["Mentora web app (Next.js)"]
    T(["Teacher"]) --> FE
    FE -- "REST JSON" --> API["FastAPI backend (main.py)"]
    API --> DB[("SQLite (progress.db)")]
    API -- "hint and explain only" --> TU["AI tutor (tutor.py)"]
    TU --> C{"Hint cache"}
    C -- "hit" --> API
    C -- "miss" --> G["Gemini 3.5 Flash"]
    G -- "busy or slow" --> B["Backup models"]
    G --> LG["Leak guard"]
    B --> LG
    LG --> API
```

Backup models, in order: `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`. The leak guard asks the AI again if a hint contains the answer, then redacts it if it still does.

**A learning session:**

1. **Diagnostic:** 3 questions find the starting point (`GET /quiz`, `POST /submit`).
2. **Tutor:** for each wrong answer, the student opens hints one level at a time (`POST /hint`, `POST /hint/level`). The answer is never shown.
   - Level 1: a gentle nudge.
   - Level 2: guidance on the concept.
   - Level 3: a similar worked example.
3. **Explain it back:** the student explains why a correct answer is right, and the AI judges it (`POST /explain`).
4. **Final check:** 3 new questions on the same skills (`POST /submit`).
5. **Results:** the three proofs (`GET /progress`).
6. **Teacher view:** class averages, common mistakes, hint use and explanation verdicts (`GET /insights`). This uses no AI, so it's instant and free.

---

## Run it locally

You need **Python 3.10+** and **Node.js 20.9+**.

### 1. Backend (terminal 1)

```bash
git clone https://github.com/s7288741-commits/aitutor_backend
cd aitutor_backend
python3 -m pip install -r requirements.txt
```

Get a free API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey), then create a file named `.env` in this folder:

```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash
```

> `.env` is listed in `.gitignore`. Never commit it or share your key. The key stays on the backend; the web app never sees it.

```bash
python3 -m uvicorn main:app --reload
```

Open **http://127.0.0.1:8000/docs** to see and test every endpoint.

### 2. Web app (terminal 2)

```bash
cd Mentora_Frontend
cp .env.example .env.local
```

In `.env.local`, set `NEXT_PUBLIC_API_MODE=live` (`mock` runs the app on demo data without the backend). Then:

```bash
npm install
npm run dev
```

Open **http://localhost:3000**. More detail is in [`Mentora_Frontend/README.md`](Mentora_Frontend/README.md).

---

## API endpoints

Base URL: `http://127.0.0.1:8000` (CORS is enabled for the web app)

| Method | Endpoint | Purpose | Uses AI? |
|---|---|---|---|
| GET | `/` | Health check | No |
| GET | `/topics` | List the subjects | No |
| GET | `/quiz/{topic}/{stage}` | 3 quiz questions (`stage` = `before` or `after`) | No |
| POST | `/submit` | Save a before/after score | No |
| POST | `/hint` | Diagnose a wrong answer; returns all 3 hint levels | **Yes** (cached) |
| POST | `/hint/level` | Record which hint level (1–3) the student opened | No |
| POST | `/explain` | Judge the student's explanation | **Yes** |
| GET | `/progress/{student_id}` | Scores, learning gain, hint level, verdicts | No |
| GET | `/insights/{topic}` | Teacher view for one subject | No |

`topic` accepts `Basic Python`, `Data Structures` or `C Programming`, or aliases such as `python`, `ds` and `c`.

**`POST /hint` body**

```json
{
  "student_id": "s1",
  "topic": "C Programming",
  "question": "What is the output of this C code?\n\nint x = 5;\nint *p = &x;\n*p = 8;\nprintf(\"%d\", x);",
  "wrong_answer": "5",
  "correct_answer": "8",
  "language": "Hinglish"
}
```

Required: `student_id`, `topic`, `question`, `wrong_answer`. Optional: `correct_answer` (used only to check for leaks, never shown to the student) and `language`.

**`POST /explain` body**

```json
{
  "student_id": "s1",
  "topic": "C Programming",
  "question": "What is the output of this C code?\n\nint a[5] = {10, 20, 30, 40, 50};\nprintf(\"%d\", a[2]);",
  "correct_answer": "30",
  "student_explanation": "Arrays start at index 0, so a[2] is the third value, 30.",
  "language": "English"
}
```

**`POST /submit` body**

```json
{
  "student_id": "s1",
  "topic": "C Programming",
  "stage": "before",
  "score": 2
}
```

Send either `score` or `answers`.

---

## Reliability

- **Leak guard:** if a hint contains the answer, the tutor asks the AI again; if it still leaks, that part is replaced with a safe hint.
- **Hint cache:** the same mistake gets the same hint instantly, without using quota.
- **Backup models:** if the main model is busy (503/504) or rate-limited (429), the tutor tries `gemini-3.6-flash`, `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`.
- **Fast answers:** Gemini is asked for low thinking (`GEMINI_THINKING_LEVEL`, default `low`). This brought explain-it-back from over 30 s to about 1.4 s in our test. Each model gets 20 s, and the web app waits up to 90 s.
- **Safe fallback:** if every model fails, the student still gets a helpful message. Nothing is saved as a verdict, so results stay honest.
- **Gibberish check:** random input gets a polite "try again" without an AI call.
- **Key safety:** error logs hide the API key as `[REDACTED]`.

---

## Testing

```bash
python3 test_mocked.py
```

15 tests, no AI calls. Run after every change.

```bash
python3 eval_test.py
```

The live evaluation shown above. Each run uses about 8 AI requests, and the free tier allows about 20 per model per day, so don't run it repeatedly.

`check_models.py` shows which Gemini models are responding right now.

---

## Known limits

- 3 questions per quiz, so explain-it-back guards against lucky guesses.
- The free tier allows about 20 AI calls per model per day. The cache and backup models stretch this; a paid key scales without code changes.
- No login (student ID only): this is a prototype.

---

## Project structure

```
aitutor_backend/
├── main.py              # FastAPI server and endpoints
├── tutor.py             # AI tutor: prompts, leak guard, backups, fallback
├── database.py          # SQLite: progress, hint cache, insights
├── quizzes.json         # Before/after questions for the 3 subjects
├── test_mocked.py       # 15 tests, no AI calls
├── eval_test.py         # Live evaluation with 10 synthetic students
├── check_models.py      # Which Gemini models respond right now
├── requirements.txt     # Python packages
├── AGENTS.md, docs/     # Project context and decisions
└── Mentora_Frontend/    # Next.js web app for students and teachers
```

---

## Team

- **Backend (AI tutor, database, evaluation):** this repository's root
- **Frontend (web app for students and teachers):** `Mentora_Frontend/`
