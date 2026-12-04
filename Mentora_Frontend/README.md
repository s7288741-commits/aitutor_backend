# Mentora — Frontend

**Understand. Learn. Master.**

Mentora is an adaptive AI tutor that doesn't stop at the right answer. It finds where a student is stuck, teaches with hints that never give the answer away, and then checks that the student can explain the idea in their own words.

This folder is the web app students and teachers use. It runs on the FastAPI + Gemini backend in the root of this repository.

> Homingo Hackathon · Track C3 · *A Tutor for Every Learner*

---

## Three proofs of learning

Most tutors measure only whether the final answer was right. Mentora collects three separate kinds of evidence for each subject:

| # | Proof | How it is measured |
|---|---|---|
| 01 | **Score went up** | A 3-question diagnostic before tutoring and 3 *different* questions on the same skills afterwards. Learning gain = after − before. |
| 02 | **Needed less help** | Hints are given in 3 levels. Mentora records the highest level the student opened (0–3). |
| 03 | **Can explain why** | The student explains a correct answer in their own words. The AI judges it as *understood*, *partly* or *not yet*. |

---

## A learning session

```
Choose subject → Diagnostic (3 Qs) → Tutor: hint ladder on each miss → Explain it back → Final check (3 new Qs) → Three proofs
```

1. **Diagnostic:** 3 questions find the starting point.
2. **Tutor:** for every wrong answer, the student opens hints one level at a time and tries again. The answer is never shown.
   - Level 1: a gentle nudge.
   - Level 2: guidance on the concept.
   - Level 3: a similar worked example.
3. **Explain it back:** the student writes why a correct answer is right, and gets feedback.
4. **Final check:** 3 new questions on the same skills.
5. **Results:** before → after score, highest hint level, and the explanation verdict, plus the concept to work on next.

Hints and feedback come in **English, Hinglish, हिन्दी (Hindi) and मराठी (Marathi)**. Students can switch language at any time, even in the middle of a session.

---

## Pages

| Route | Page |
|---|---|
| `/` | Landing page: the idea, the three proofs, how a session works |
| `/dashboard` | Sign-in (by student ID), tutoring language, subjects, progress |
| `/learn/[subject]` | Subject introduction and session plan |
| `/assessment/[subject]/before` | Diagnostic quiz |
| `/tutor/[subject]` | Hint ladder, retries and explain-it-back |
| `/assessment/[subject]/after` | Final check |
| `/results/[subject]` | The three proofs for one subject |
| `/results` | History across all subjects |
| `/teacher` | Class insights: averages, common mistakes, hint use, verdicts |
| any other address | Custom 404 page; a separate page catches screen errors |

### How students sign in

The backend tracks progress by `student_id` and has no passwords or accounts, so the frontend matches that:

- **New student:** enter a name or a pseudonym. Mentora creates an ID such as `aarav-3f2c`.
- **Returning student:** "I already have a student ID" lets them type it again.
- **Switch student:** this option in the top-right menu signs the student out.

No personal data is needed, which fits the hackathon rule to use synthetic student data.

---

## Quick start

You need **Node.js 20+** for the frontend and **Python 3** for the backend.

### 1. Start the backend (repository root)

```bash
python3 -m pip install -r requirements.txt
# create .env in the repository root with GEMINI_API_KEY=... (see the root README)
python3 -m uvicorn main:app --reload
```

The API runs at **http://127.0.0.1:8000**, and its endpoint docs are at `/docs`.

### 2. Start the frontend (this folder)

```bash
cd Mentora_Frontend
npm install
cp .env.example .env.local      # Windows PowerShell: Copy-Item .env.example .env.local
```

To use the real backend, set this in `.env.local`:

```
NEXT_PUBLIC_API_MODE=live
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Then:

```bash
npm run dev
```

Open **http://localhost:3000**.

### Demo mode (no backend needed)

Leave `NEXT_PUBLIC_API_MODE=mock`, the default. The app then runs on its own with the same subjects and questions as the backend. Simulated AI replies and data stored in the browser are clearly marked **Demo data** in the interface. Use it for UI work or when the AI quota is used up.

---

## Environment variables

| Variable | Values | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_MODE` | `mock` (default) · `live` | Demo data in the browser, or the FastAPI backend |
| `NEXT_PUBLIC_API_BASE_URL` | e.g. `http://127.0.0.1:8000` | Backend address in live mode |

> ⚠️ Anything starting with `NEXT_PUBLIC_` is visible in the browser. **The Gemini API key belongs only in the backend's `.env`. Never put it here.**

---

## How the frontend uses the backend

All calls go through one file, [`services/api.ts`](services/api.ts). It also normalises small differences in response shapes, so the pages don't need to.

| Frontend action | Endpoint | Uses AI? |
|---|---|---|
| List subjects | `GET /topics` | No |
| Load a quiz | `GET /quiz/{topic}/{stage}` | No |
| Save a quiz score | `POST /submit` | No |
| Get the 3-level hint ladder | `POST /hint` | **Yes** (cached by the backend) |
| Record that a hint level was opened | `POST /hint/level` | No |
| Evaluate an explanation | `POST /explain` | **Yes** |
| Student results | `GET /progress/{student_id}` | No |
| Teacher insights | `GET /insights/{topic}` | No |

The Gemini free tier allows about 20 AI calls per model per day. The frontend calls AI only for hints and explanations.

---

## Integrity rules built into the UI

- **The answer is never shown.** The quiz API includes `correct_answer`, which the frontend uses only to mark answers and sends to the AI as context. It never appears on screen, including in hints, retries and summaries.
- **No fabricated results.**
  - The teacher page shows only real aggregated sessions. The synthetic sample class appears only on request, in demo mode, and is labelled as a sample.
  - If the AI can't be reached, the explanation is marked as not checked, rather than given a verdict.
- **Clear AI fallbacks.** When Gemini is busy or the input looks like gibberish, the UI says so and shows the backend's safe general guidance.
- **Synthetic identities only.** Students sign in with a pseudonym and an ID, with no personal details.

---

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling | Tailwind CSS v4 with design tokens, shadcn/Base UI primitives |
| Motion | Motion (`motion/react`) |
| Charts | Recharts |
| Icons | Lucide |
| Fonts | Instrument Serif (display), Geist & Geist Mono (interface, numbers), Noto Sans/Serif Devanagari (Hindi, Marathi) |

---

## Design and experience

The visual direction is set out in [`DESIGN.md`](DESIGN.md): an editorial, dark theme (obsidian and charcoal with ivory text and champagne accents), with careful type and plenty of space.

- **Motion with a purpose:**
  - Pages transition smoothly, headlines reveal line by line and lists stagger in.
  - Quiz questions slide in the direction you move.
  - The hint ladder fills as levels open, scores count up, and charts animate when scrolled into view.
  - All motion respects the operating system's *reduce motion* setting.
- **Refreshing is safe:** a quiz or tutor session in progress (current question, answers, hint level) survives a page refresh in the same tab.
- **Responsive:** checked at 375 px (phone), 768 px (tablet) and desktop. The mobile navigation and phone layouts are designed for those widths.
- **Accessible:**
  - Keyboard navigation, with arrow keys moving between quiz options.
  - A skip link and visible focus rings.
  - Screen-reader labels, and live regions for feedback.
  - The `lang` attribute is set for Hindi and Marathi text.

---

## Project structure

```
Mentora_Frontend/
├── app/                     # Routes (App Router)
│   ├── page.tsx             # Landing
│   ├── dashboard/           # Sign-in + dashboard
│   ├── learn/[topic]/       # Subject intro
│   ├── assessment/[topic]/[stage]/   # Diagnostic & final check
│   ├── tutor/[topic]/       # Tutor session
│   ├── results/             # All results + per subject
│   ├── teacher/             # Teacher insights
│   ├── not-found.tsx · error.tsx · template.tsx · layout.tsx
│   └── globals.css          # Design tokens, type scale, surfaces
├── components/
│   ├── quiz/                # Quiz runner, option list
│   ├── tutor/               # Tutor flow, hint ladder, explain-back
│   ├── progress/            # Three-proofs results
│   ├── analytics/           # Teacher insights, charts
│   ├── dashboard/ · learn/ · layout/ · state/ · motion/ · ui/
├── lib/                     # Session store, i18n, motion tokens, hooks
├── services/
│   ├── api.ts               # The only place that calls the backend
│   └── mock.ts              # Demo mode (mirrors ../quizzes.json)
├── types/api.ts             # Request/response types
├── DESIGN.md                # Visual design specification
└── .env.example             # Copy to .env.local
```

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then type check |

---

## Notes and limits

- The words around the learning screens (navigation, landing page) are in English. The quiz, tutor, hints and explain-back screens switch to the chosen language. Quiz questions come from the backend in English.
- A student's step-by-step progress through a subject is stored in their browser. Scores, hint levels and verdicts are stored by the backend under their student ID.
- In demo mode, data stays in that browser's `localStorage`.

---

## Team

- **Frontend (this folder):** the web app, user experience, motion, integration.
- **Backend (repository root):** AI tutor engine, Gemini prompts and guards, SQLite progress, evaluation tests.
