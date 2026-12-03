import argparse, json, sys, platform, importlib.metadata as md
from pathlib import Path
import pandas as pd
import numpy as np
import joblib
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_validate
from sklearn.metrics import (precision_score, recall_score, f1_score, roc_auc_score, average_precision_score, confusion_matrix, ConfusionMatrixDisplay, PrecisionRecallDisplay, RocCurveDisplay)
from sklearn.inspection import permutation_importance
ROOT=Path(__file__).resolve().parents[1]
NAMES={'Type':'machine_type','Air temperature [K]':'air_temperature','Process temperature [K]':'process_temperature','Rotational speed [rpm]':'rotational_speed','Torque [Nm]':'torque','Tool wear [min]':'tool_wear'}
FEATURES=list(NAMES.values())
def pipeline(classifier):
    prep=ColumnTransformer([('numeric',Pipeline([('impute',SimpleImputer(strategy='median')),('scale',StandardScaler())]),FEATURES[1:]),('category',Pipeline([('impute',SimpleImputer(strategy='most_frequent')),('encode',OneHotEncoder(handle_unknown='ignore'))]),FEATURES[:1])])
    return Pipeline([('preprocess',prep),('classifier',classifier)])
def main():
    parser=argparse.ArgumentParser(); parser.add_argument('--csv',type=Path,default=ROOT/'data/raw/ai4i2020.csv'); args=parser.parse_args()
    df=pd.read_csv(args.csv).rename(columns=NAMES); X=df[FEATURES]; y=df['Machine failure']; assert set(y.unique())=={0,1}
    a,b,c,d=train_test_split(X,y,test_size=.2,stratify=y,random_state=42)
    out=ROOT/'ml'; reports=ROOT/'reports'; figures=reports/'figures'; figures.mkdir(parents=True,exist_ok=True); (out/'artifacts').mkdir(exist_ok=True)
    models={'Logistic Regression':pipeline(LogisticRegression(max_iter=1000,class_weight='balanced',random_state=42)), 'Random Forest':pipeline(RandomForestClassifier(n_estimators=200,class_weight='balanced',random_state=42,n_jobs=1))}
    cv=StratifiedKFold(3,shuffle=True,random_state=42); rows=[]
    for name,m in models.items():
        scores=cross_validate(m,a,c,cv=cv,scoring={'ap':'average_precision','recall':'recall','f1':'f1'},n_jobs=1)
        rows.append({'model':name,**{f'cv_{k}':float(scores['test_'+k].mean()) for k in ['ap','recall','f1']}})
    winner=max(rows,key=lambda r:r['cv_ap'])['model']; print('Selected by training CV:',winner,flush=True)
    figpr,axpr=plt.subplots(); figroc,axroc=plt.subplots()
    for r in rows:
        name=r['model']; m=models[name]; m.fit(a,c); p=m.predict_proba(b)[:,list(m.classes_).index(1)]; pred=(p>=.5).astype(int); tn,fp,fn,tp=confusion_matrix(d,pred,labels=[0,1]).ravel()
        r.update(precision=precision_score(d,pred,zero_division=0),recall=recall_score(d,pred),f1=f1_score(d,pred),roc_auc=roc_auc_score(d,p),average_precision=average_precision_score(d,p),tn=tn,fp=fp,fn=fn,tp=tp)
        ConfusionMatrixDisplay.from_predictions(d,pred,display_labels=['Normal','Failure']); plt.title(name+' — held-out test'); plt.tight_layout(); plt.savefig(figures/(name.lower().replace(' ','_')+'_confusion.png'),dpi=160); plt.close()
        PrecisionRecallDisplay.from_predictions(d,p,name=name,ax=axpr); RocCurveDisplay.from_predictions(d,p,name=name,ax=axroc)
    axpr.axhline(d.mean(),linestyle='--',label='Failure prevalence'); axpr.legend(); figpr.tight_layout(); figpr.savefig(figures/'precision_recall.png',dpi=160); figroc.tight_layout(); figroc.savefig(figures/'roc.png',dpi=160); plt.close('all')
    pd.DataFrame(rows).to_csv(reports/'metrics.csv',index=False)
    model=models[winner]; path=out/'artifacts/failure_pipeline.joblib'; joblib.dump(model,path,compress=3); loaded=joblib.load(path)
    samples=[]
    for idx in list(b[b.machine_type=='L'].index[:1])+list(b[b.machine_type=='M'].index[:1])+list(b[b.machine_type=='H'].index[:1])+list(b[d==1].index[:2]):
        row=b.loc[[idx]]; prob=float(loaded.predict_proba(row)[0,list(loaded.classes_).index(1)]); assert np.isclose(prob,model.predict_proba(row)[0,1]); samples.append({'input':row.to_dict('records')[0],'expected_failure_probability':prob,'risk_level':'Low' if prob<.25 else 'Medium' if prob<.6 else 'High','historical_label':int(d.loc[idx])})
    (out/'sample_prediction_requests.json').write_text(json.dumps(samples,indent=2))
    versions={k:md.version(k) for k in ['numpy','pandas','scipy','scikit-learn','joblib','matplotlib','threadpoolctl']}; (out/'requirements.txt').write_text(''.join(f'{k}=={v}\n' for k,v in versions.items()))
    contract={'model_version':'v1','selected_model':winner,'python_version':platform.python_version(),'feature_order':FEATURES,'features':[{'name':n,'type':t,'unit':u} for n,t,u in zip(FEATURES,['string','number','number','integer','number','integer'],['L/M/H','K','K','rpm','Nm','min'])],'positive_class':1,'classification_threshold':.5,'risk_thresholds':{'medium':.25,'high':.6},'preprocessing':'Included: numeric median imputation and standard scaling; categorical most-frequent imputation and one-hot encoding. Pass raw named DataFrame; validate all six fields and L/M/H at API boundary.'}
    (out/'feature_contract.json').write_text(json.dumps(contract,indent=2)); (reports/'run_summary.json').write_text(json.dumps({'selected':winner,'shape':list(df.shape),'counts':{str(k):int(v) for k,v in y.value_counts().items()},'train_counts':{str(k):int(v) for k,v in c.value_counts().items()},'test_counts':{str(k):int(v) for k,v in d.value_counts().items()},'python':platform.python_version()},indent=2))
    imp=permutation_importance(model,b,d,scoring='average_precision',n_repeats=5,random_state=42,n_jobs=1); order=np.argsort(imp.importances_mean); fig,ax=plt.subplots(figsize=(8,4)); ax.barh(np.array(FEATURES)[order],imp.importances_mean[order],xerr=imp.importances_std[order]); ax.set_xlabel('Decrease in average precision'); ax.set_title('Held-out permutation importance (descriptive)'); fig.tight_layout(); fig.savefig(figures/'feature_importance.png',dpi=160); plt.close(fig)
    print(pd.DataFrame(rows).to_string(index=False))
if __name__=='__main__': main()
