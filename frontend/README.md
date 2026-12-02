# Predictive Maintenance Dashboard (Frontend)

A clean, responsive HTML, CSS and JavaScript dashboard for monitoring historical machine data from the AI4I 2020 predictive maintenance dataset. It reads all of its data from the project's FastAPI backend.

Built in Cursor as a plain HTML/CSS/JavaScript project (no framework).

## Features

- **Overview:** live totals from the API: total records, failed records, failure rate and dataset status
- **Machine Records:** paginated table of historical readings (10 per page) with Previous / Next controls
- **Filter current page:** instant search by record ID or Normal / Failed status
- **Analytics:** doughnut chart of normal vs. failed records, built from the full dataset summary
- **Loading and error states:** clear messages while data loads or if the API is offline, with no placeholder numbers
- **Responsive design:** works on desktop and phone widths, and the table scrolls horizontally on small screens
- **Light and dark theme** toggle
- **Accessible:** keyboard navigation, labeled controls and text labels on status badges

## About the data

The AI4I 2020 dataset is **synthetic, historical** data, not live IoT sensor data. The Failed / Normal label is the dataset's historical ground truth.

## Folder structure

```
predictive-maintenance-platform-/
  backend/            FastAPI backend
  frontend/
    index.html        Page structure
    style.css         Styling
    script.js         API calls, table, chart and filter
    assets/           Logo and images
    README.md         This file
  requirements.txt    Python packages for the backend
```

## How to run

Run the backend and the frontend at the same time, each in its own terminal.

### 1. Start the backend API

From the main project folder:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 -m uvicorn backend.main:app --reload --port 8000
```

The backend needs a `.env` file in the main project folder with a `DATABASE_URL=` line. Get it from the backend teammate, and never commit it to GitHub.

Check the API at http://127.0.0.1:8000/api/summary

### 2. Start the frontend

From the main project folder, in a second terminal:

```bash
python3 -m http.server 5500 --directory frontend
```

Open http://127.0.0.1:5500 in your browser.

## Changing the API address

Set it in one place, at the top of `frontend/script.js`:

```js
const APP_CONFIG = {
  apiBaseUrl: "http://127.0.0.1:8000",
  ...
};
```

The backend must allow the frontend's address (port 5500) in its CORS settings.

## API routes used

| Route | Used for |
| --- | --- |
| `GET /api/summary` | Overview cards and the Analytics chart |
| `GET /api/readings?limit=10&offset=0` | Machine Records table and pagination |

## Roadmap

These features depend on backend routes that are planned next:

- Machine record detail view
- Six-field failure prediction form (`POST /api/predict`)
- Maintenance task list and status updates
- Prototype alerts from stored high-risk prediction events

## Security

No database keys or passwords are stored in the frontend. It only communicates with the FastAPI backend.