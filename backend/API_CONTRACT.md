# Predictive Maintenance API Contract

## Base URL

http://127.0.0.1:8000

Interactive documentation: /docs

## Database

- Supabase PostgreSQL
- Table: public.machine_readings
- Total historical records: 10,000
- Failure records: 339
- UDI represents a dataset row identifier, not a physical machine ID.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Check server status |
| GET | /api/readings | Retrieve paginated readings |
| GET | /api/summary | Retrieve dataset statistics |
| GET | /api/machines | List machine records |
| GET | /api/machines/{udi} | Retrieve one record |
| POST | /api/predict | Submit prediction inputs |

## Machine Listing

GET /api/machines?limit=10

- Default limit: 10
- Minimum limit: 1
- Maximum limit: 100

Response contains:
- count: integer
- machines: array of machine records

## Individual Machine Record

GET /api/machines/1

Example response:

{
  "udi": 1,
  "product_id": "M14860",
  "machine_type": "M",
  "air_temperature": 298.1,
  "process_temperature": 308.6,
  "rotational_speed": 1551,
  "torque": 42.8,
  "tool_wear": 0,
  "failure": 0
}

## Summary

GET /api/summary

{
  "total_records": 10000,
  "failure_count": 339,
  "failure_rate": 3.39
}

Failure rate is expressed as a percentage.

## Prediction

POST /api/predict

Content-Type: application/json

Example request:

{
  "machine_type": "M",
  "air_temperature": 298.1,
  "process_temperature": 308.6,
  "rotational_speed": 1551,
  "torque": 42.8,
  "tool_wear": 0
}

## Input Specifications

| Field | Type | Unit / Constraint |
|---|---|---|
| machine_type | string | L, M or H |
| air_temperature | float | Kelvin, positive |
| process_temperature | float | Kelvin, positive |
| rotational_speed | integer | RPM, positive |
| torque | float | Nm, nonnegative |
| tool_wear | integer | Minutes, nonnegative |

## Current Prediction Response

{
  "failure_probability": 0.15,
  "predicted_failure": false,
  "model_version": "mock-v1",
  "risk_level": "Low",
  "is_mock": true
}

IMPORTANT: Prediction currently uses a temporary mock.
The probability and risk level are placeholders, not
actual machine learning results.

Real model integration is pending Data Science handoff.

## HTTP Status Codes

- 200: Successful request
- 404: Machine record not found
- 422: Invalid or missing input
- 503: Database temporarily unavailable

## CORS

Currently permitted development origins:

- http://localhost:3000
- http://localhost:5173
- http://127.0.0.1:3000
- http://127.0.0.1:5173

Supported methods: GET and POST.

## Testing Status

- Existing GET endpoints: Passed
- Machine listing and detail: Passed
- Missing record validation: Passed
- Invalid limit validation: Passed
- Five valid mock prediction requests: Passed
- Three invalid prediction requests: Passed
- Simulated database connection failure: Passed
- CORS preflight for localhost ports 3000 and 5173: Passed

## Pending Integration

- Trained ML pipeline from Data Science
- Exact model feature mapping
- Real prediction verification
- Frontend confirmation of API contract and port
- End-to-end frontend integration
- Remaining edge-case tests
