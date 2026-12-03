from pathlib import Path
import json
import joblib
import pandas as pd
import math
root=Path(__file__).resolve().parent
contract=json.loads((root/'feature_contract.json').read_text())
model=joblib.load(root/'artifacts/failure_pipeline.joblib')
assert list(model.feature_names_in_)==contract['feature_order']
for i,sample in enumerate(json.loads((root/'sample_prediction_requests.json').read_text()),1):
    row=pd.DataFrame([sample['input']],columns=contract['feature_order'])
    p=float(model.predict_proba(row)[0,list(model.classes_).index(1)])
    assert 0<=p<=1 and math.isclose(p,sample['expected_failure_probability'],abs_tol=1e-9)
    print(f'Case {i}: {p:.12f} PASS')
