"""Optional Python implementation for ML coursework. Browser uses equivalent JS models.
This independently fits scikit-learn models to the bundled demo or JSONL log file.
Labels are for evaluation only, not used during fitting.
"""
import sys, json, re
from collections import Counter
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.cluster import DBSCAN
from sklearn.ensemble import IsolationForest
from sklearn.metrics import precision_score, recall_score, confusion_matrix

path=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/"public/samples/production-demo.jsonl"
rows=[json.loads(line) for line in path.read_text(encoding="utf8").splitlines() if line.strip()][:2500]
def normalize(msg):
    msg=re.sub(r'\b(?:\d{1,3}\.){3}\d{1,3}\b',' ip ',str(msg).lower())
    msg=re.sub(r'\b\d+(?:\.\d+)?\b',' num ',msg)
    return re.sub(r'[^a-z0-9_/-]+',' ',msg).strip() or 'empty'
messages=[normalize(row.get("message","")) for row in rows]
matrix=TfidfVectorizer(ngram_range=(1,2)).fit_transform(messages)
groups=DBSCAN(eps=.5,min_samples=3,metric="cosine").fit_predict(matrix)
freq=Counter(messages)
service_count=Counter(row.get("service","unknown") for row in rows)
severity={"TRACE":0,"DEBUG":0,"INFO":1,"WARN":2,"ERROR":3,"FATAL":4}
x=np.array([[np.log1p(freq[msg]),np.log1p(len(row.get("message",""))),np.log1p(max(0,float(row.get("latency_ms",0)))),severity.get(row.get("level","INFO"),1),np.log1p(service_count[row.get("service","unknown")]),len(set(msg.split()))] for row,msg in zip(rows,messages)])
model=IsolationForest(n_estimators=100,max_samples=min(128,len(x)),contamination=.05,random_state=42)
pred=model.fit_predict(x)==-1
report={"entries":len(rows),"clusters":len(set(groups)-{-1}),"unclustered":int((groups==-1).sum()),"flags":int(pred.sum()),"note":"Independent Python coursework reference; browser implementation has additional features."}
if all("expected_anomaly" in row for row in rows):
    truth=np.array([bool(row["expected_anomaly"]) for row in rows])
    report.update(precision=precision_score(truth,pred,zero_division=0),recall=recall_score(truth,pred,zero_division=0),confusion_matrix=confusion_matrix(truth,pred,labels=[False,True]).tolist(),evaluation_note="In-dataset synthetic evaluation, not real-world accuracy")
print(json.dumps(report,indent=2))
