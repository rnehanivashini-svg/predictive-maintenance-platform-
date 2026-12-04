# Model integration contract — v1
Random Forest, trained on the supplied AI4I CSV. Use Python 3.13.5 and pinned ml/requirements.txt. Load only the trusted team-created artifact. All preprocessing is included: numeric median imputation and scaling, categorical most-frequent imputation and one-hot encoding. Do not preprocess twice. Validate all six fields, finite numeric values and machine_type L/M/H at the API boundary. Temperatures are Kelvin. See feature_contract.json for exact ordered names and units.

```python
import joblib
import pandas as pd
from pathlib import Path
# Set root to the repository root.
model = joblib.load(root / 'ml/artifacts/failure_pipeline.joblib')
features = list(model.feature_names_in_)
# payload is the validated request dictionary.
row = pd.DataFrame([payload], columns=features)
p = float(model.predict_proba(row)[0, list(model.classes_).index(1)])
risk = 'Low' if p < 0.25 else 'Medium' if p < 0.60 else 'High'
response = {'failure_probability': p, 'risk_level': risk, 'model_version': 'v1'}
```

Use sample_prediction_requests.json for five exact expected outputs; compare with absolute tolerance 1e-9. Risk cutoffs are demonstration conventions, distinct from the 0.5 classification threshold. Scores are not calibrated safety probabilities or time-to-failure forecasts. No API was implemented or tested in this package.
