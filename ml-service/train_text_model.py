from pathlib import Path
import shutil

import joblib
import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
    roc_auc_score
)

ROOT = Path(__file__).resolve().parents[1]

DATA_PATH = ROOT / "data" / "financial_scams.csv"
MODEL_DIR = ROOT / "models"
MODEL_DIR.mkdir(exist_ok=True)

CANDIDATE_PATH = MODEL_DIR / "text_model_candidate.joblib"

print("Loading financial scam dataset...")

df = pd.read_csv(DATA_PATH, encoding="utf-8-sig")

# Normalize column names (handles BOM and whitespace)
df.columns = df.columns.str.strip().str.lower()

if not {"label", "message"}.issubset(df.columns):
    raise ValueError(f"Unexpected columns: {df.columns.tolist()}")

df = df[["label", "message"]].dropna()

df["label"] = df["label"].astype(str).str.strip().str.lower()
df["message"] = df["message"].astype(str).str.strip()

df = df[df["label"].isin(["scam", "ham"])]
df = df[df["message"] != ""]

# Application convention:
# 0 = Legitimate
# 1 = Fraud
df["target"] = df["label"].map({
    "ham": 0,
    "scam": 1
})

df = df.drop_duplicates(subset=["message"])

X = df["message"]
y = df["target"]

print("\nDataset distribution:")
print("Legitimate:", (y == 0).sum())
print("Scam      :", (y == 1).sum())
print("Total     :", len(df))

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.25,
    random_state=42,
    stratify=y
)

model = Pipeline([
    (
        "tfidf",
        TfidfVectorizer(
            lowercase=True,
            strip_accents="unicode",
            ngram_range=(1, 2),
            min_df=1,
            sublinear_tf=True
        )
    ),
    (
        "classifier",
        LogisticRegression(
            max_iter=1000,
            random_state=42
        )
    )
])

print("\nTraining text classification model...")
model.fit(X_train, y_train)

predictions = model.predict(X_test)
probabilities = model.predict_proba(X_test)[:, 1]

print("\n========== TEXT MODEL EVALUATION ==========")
print(f"Accuracy : {accuracy_score(y_test, predictions):.4f}")
print(f"Precision: {precision_score(y_test, predictions, zero_division=0):.4f}")
print(f"Recall   : {recall_score(y_test, predictions, zero_division=0):.4f}")
print(f"F1 Score : {f1_score(y_test, predictions, zero_division=0):.4f}")
print(f"ROC-AUC  : {roc_auc_score(y_test, probabilities):.4f}")

print("\nClassification report:")
print(classification_report(
    y_test,
    predictions,
    labels=[0, 1],
    target_names=["Legitimate", "Fraud"],
    zero_division=0
))

cm = confusion_matrix(y_test, predictions, labels=[0, 1])

print("Confusion matrix:")
print(cm)

print("\nFalse positives (legitimate messages flagged as fraud):", cm[0][1])
print("False negatives (fraud messages missed):", cm[1][0])

# Save as a candidate. Do not replace the live model yet.
joblib.dump(model, CANDIDATE_PATH)

print("\nCandidate model saved:")
print(CANDIDATE_PATH)
print("\nExisting text_model.joblib has NOT been changed.")
