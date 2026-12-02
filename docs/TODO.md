# TODO (source of truth)

Format: [x] done · [ ] to do · [~] in progress

## Backend stages
- [x] Stage 0: core backend: /quiz, /hint, /submit, /progress, SQLite, eval_test.py (10/10 live)
- [x] Stage 0b: data-driven subjects: GET /topics, 4 topics, answer keys checked by a human
- [x] Stage 1: hint ladder (3 levels, 1 AI call), hint_cache, POST /hint/level, max_hint_level_used
- [x] Stage 2: leak guard (regenerate → redact) + POST /explain (understood / partial / not_yet)
- [x] Stage 3: GET /insights/{topic} (top mistakes, avg learning gain) + eval report file with metrics
- [ ] Stage 4: integration with the frontend (Thu 4 Dec). FEATURE FREEZE Thu night.

## Before submission
- [ ] Final live eval run on Fri 5 Dec (fresh quota) → save the results for the README
- [ ] README: eval results + architecture diagram
- [ ] Record the demo video on Sat 6 Dec morning (fresh quota)
- [ ] Submit by 6 pm IST, 6 Dec

## Teammate needs to know
- [x] Handover note with endpoints and fields sent
- [ ] Tell them: /hint now returns `hints` (3 levels) and `cached`; new POST /hint/level
- [ ] Tell them: GET /topics exists (build the subject menu from it)
- [ ] Tell them about POST /explain once Stage 2 is done
- [ ] Tell them about GET /insights/{topic} for the teacher dashboard
