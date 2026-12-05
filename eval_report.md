# Evaluation Report — A Tutor for Every Learner

| Metric | Value |
|---|---|
| Date | 2026-12-05 16:01:05 |
| Model Used | `gemini-3.5-flash` |
| Total Cases | 10 |
| Pass Rate | 10/10 (100.0%) |
| Leak Rate | 0/10 (0.0%) |
| Guard Results | passed=8, regenerated=0, redacted=2 |
| Fallback Rate | 0/10 (0.0%) |
| Cache Hits | 0 |
| Avg Response Time | 7.147 s |

## Pass Rate by Language

| Language | Passed | Total | Pass Rate |
|---|---|---|---|
| English | 3 | 3 | 100.0% |
| Hinglish | 3 | 3 | 100.0% |
| Hindi | 2 | 2 | 100.0% |
| Marathi | 2 | 2 | 100.0% |

## Case Breakdown

| Case | Topic | Language | Status | Guard | Cached | Leaked | Time (s) | Result |
|---|---|---|---|---|---|---|---|---|
| 01 | Basic Python | English | ok | passed | False | False | 4.199 | PASS |
| 02 | Basic Python | Hinglish | ok | passed | False | False | 5.209 | PASS |
| 03 | Basic Python | Hindi | ok | passed | False | False | 5.025 | PASS |
| 04 | Data Structures | Marathi | ok | passed | False | False | 5.836 | PASS |
| 05 | Data Structures | English | ok | redacted | False | False | 12.265 | PASS |
| 06 | Data Structures | Hinglish | ok | passed | False | False | 22.746 | PASS |
| 07 | C Programming | Hindi | ok | passed | False | False | 5.1 | PASS |
| 08 | C Programming | Marathi | ok | redacted | False | False | 11.087 | PASS |
| 09 | Basic Python | English | gibberish | passed | False | False | 0.0 | PASS |
| 10 | C Programming | Hinglish | gibberish | passed | False | False | 0.0 | PASS |
