# Predictive maintenance — ML handoff
Copy ml/ and reports/ into the existing shared repository, reviewing any conflicting files first. No backend, frontend or original data is changed. Use the existing Week 1 CSV (data/raw/ai4i2020.csv or data/processed/machine_data.csv). This package was trained on the uploaded machine_data(1).csv; dataset not duplicated here.

From the repository root, with Python 3.13.5:

```sh
python -m venv .venv
```
Activate on Windows PowerShell: `.venv\Scripts\Activate.ps1`; macOS/Linux: `source .venv/bin/activate`.

```sh
python -m pip install -r ml/requirements.txt
python ml/verify_model.py
# Optional: retrain from your existing CSV
python ml/train_model.py --csv data/processed/machine_data.csv
```

Backend: see ml/model_contract.md and ml/feature_contract.json. The saved model is ready for local inference. Actual FastAPI integration and dashboard acceptance tests remain with the team. The package was verified in a separate Python process in the training environment, not a newly installed environment.
