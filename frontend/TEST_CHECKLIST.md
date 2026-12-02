# Frontend Test Checklist

Test date: 2026-12-02

**Test setup:** these tests were run against a temporary local test server that served the
project's AI4I CSV with the same routes and response shapes as `backend/main.py`
(`/api/summary`, `/api/readings`). They were NOT run against the real FastAPI + Supabase backend yet.
Repeat the "Real backend" section once the database connection is available.

## Tested with local test server

| Flow | Result | Notes |
| --- | --- | --- |
| Overview cards load (10,000 total, 339 failed, 3.39%) | PASS | Status badge turns green "Loaded" |
| Machine Records table loads 10 rows | PASS | Units shown (K, rpm, Nm, min) |
| Next / Previous pagination | PASS | Previous disabled on first page; "Showing 11–20" text correct |
| Filter current page | PASS | Matches IDs and Normal/Failed; shows "X of 10 rows match" |
| Failed record display (Record 51 on page 5) | PASS | Red "Failed" badge; filter "failed" leaves 1 row |
| Analytics chart (Normal vs. Failed) | PASS | Tooltips show 9,661 (96.61%) and 339 (3.39%) |
| Backend stopped: error states | PASS | Cards show "—", red Error badge, table error message, chart cleared, no stale numbers |
| Backend restarted: recovery | PASS | Refresh data restores cards, table and chart |
| Browser problems panel | PASS | No errors or warnings in the editor |
| Narrow-window layout | PASS | Sidebar hides behind the menu button; table scrolls sideways; filter and Previous/Next fit |

## Real backend (to do)

| Flow | Result | Notes |
| --- | --- | --- |
| /api/summary returns real counts from Supabase | NOT TESTED | Needs the real database connection |
| /api/readings returns real rows | NOT TESTED | |
| CORS allows http://127.0.0.1:5500 | NOT TESTED | Backend CORS list must include port 5500 |
| Cards match the database SQL counts | NOT TESTED | |

## Not built yet

- Record detail view
- Six-field prediction form (needs POST /api/predict)
- Maintenance tasks (needs maintenance routes)
- Alerts (needs GET /api/alerts)

## Still to test

- Browser console free of errors
- Dark theme on every page