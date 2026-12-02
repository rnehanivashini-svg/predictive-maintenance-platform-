# Predictive Maintenance Frontend

Dashboard for the Predictive Maintenance & Asset Monitoring Platform. This folder is the frontend only. Do not add backend, database, or machine-learning files here.

## What is included

Phase 1 and Phase 2:

- Page shell with sidebar, top bar, and main content
- Overview summary cards using labeled AI4I demo totals (10,000 records, 339 failures, 3.39% failure rate)
- Light and dark theme toggle
- Responsive layout, including a collapsible mobile menu
- Chart.js and Lucide loaded for later sections

Machine records, analytics charts, maintenance details, and live API calls are not connected yet.

The cards always show **Demo Data**. Refresh replays that demo state. It does not call the backend and does not present the numbers as live API results.

## Run locally

From the `frontend` folder:

```bash
python3 -m http.server 5500
```

Open [http://127.0.0.1:5500](http://127.0.0.1:5500).

A local server is required so the browser loads the CSS and JavaScript as separate files. Inter, Lucide, and Chart.js are loaded from public CDNs, so the page needs a network connection for fonts and icons.

## Planned API

Keep the base URL in `APP_CONFIG` inside `script.js`. Expected endpoints, once the backend schema is confirmed:

- `GET /api/summary`
- `GET /api/readings?limit=10`

Do not guess JSON field names. Inspect a real response before mapping data into the cards, table, or charts.

## Data source

AI4I 2020 Predictive Maintenance Dataset. These are synthetic historical observations, not a live sensor feed.
