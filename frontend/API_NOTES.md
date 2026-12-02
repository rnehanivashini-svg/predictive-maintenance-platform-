# API Notes

API base URL: http://127.0.0.1:8000 (set in `APP_CONFIG.apiBaseUrl` in script.js)

## Routes available now (from backend/main.py)

- GET /health -> {"status": "ok"}
- GET /api/summary -> {"total_records": <number>, "failure_count": <number>}
  The frontend calculates failure rate = failure_count / total_records.
- GET /api/readings?limit=10&offset=0 -> {"count": <number>, "readings": [ ... ]}
  Each reading has: udi, product_id, machine_type, air_temperature, process_temperature,
  rotational_speed, torque, tool_wear, failure (0 or 1).
  Allowed limit: 1 to 100. Offset: 0 or higher.

## Route names that differ from the project guide

- The guide suggests GET /api/machines. The backend uses GET /api/readings, so the frontend uses /api/readings.
- The guide suggests {"status": "working"} for /health. The backend returns {"status": "ok"}.

## Not available yet

- GET /api/machines/{udi} (record detail)
- POST /api/predict
- GET, POST and PATCH /api/maintenance
- GET /api/alerts

## Notes

- Frontend runs on port 5500, so http://localhost:5500 and http://127.0.0.1:5500 must be in the backend CORS allow_origins list.
- The frontend never reads the CSV; all data comes from the API.
- No database keys are stored in the frontend.