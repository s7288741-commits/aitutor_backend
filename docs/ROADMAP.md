# ROADMAP: deadline 6 Dec, 11:59 pm IST (we submit by 6 pm)

## Pitch (one sentence)
Most AI tutors show that students got the right answer. We show that they understood, and we prove
it three ways (score gain, fewer hints needed, explaining it back), in 4 Indian languages, at ₹0.

## Judging criteria → our evidence
| # | Criterion | Evidence |
|---|---|---|
| 01 | Problem fit & impact | Proof of understanding, not just answers; Hindi/Marathi/Hinglish; free |
| 02 | Technical depth | Pipeline: cache → Gemini (structured JSON) → leak guard → backups → fallback; SQLite; data-driven subjects |
| 03 | Reliability & evaluation | eval_test.py (live), test_mocked.py, leak guard, gibberish handling, eval report with metrics |
| 04 | Product & experience | Clear student flow, 3-step hints, result card, teacher view |
| 05 | Demo & communication | 3-minute video of one student's full journey |

## Day plan
| Day | Backend | Frontend (teammate) |
|---|---|---|
| Mon 1 Dec | Stage 1 ✅ | Subject/language picker, quiz screen |
| Tue 2 Dec | Stage 2: leak guard + /explain | Hint screen with "next hint" buttons |
| Wed 3 Dec | Stage 3: /insights + eval report | Result card + teacher view |
| Thu 4 Dec | Integration. FEATURE FREEZE at night | Integration |
| Fri 5 Dec | Final live eval, README + diagram | Polish |
| Sat 6 Dec | Record demo in the morning, submit by 6 pm | Same |

## Known limits (say these openly to the judges)
- 3 questions per quiz → explain-it-back guards against lucky guesses
- Free tier is about 20 calls/model/day → cache + backups; a paid key scales without code changes
- No login (student_id only); prototype scope
