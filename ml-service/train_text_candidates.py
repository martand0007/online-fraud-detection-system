import json
import joblib
import numpy as np
import pandas as pd

from pathlib import Path
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix,
    classification_report, precision_recall_curve
)

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "email_training_prepared.csv"
MODEL_DIR = ROOT / "models"
MODEL_DIR.mkdir(exist_ok=True)

CANDIDATE_PATH = MODEL_DIR / "text_model_candidate_v2.joblib"
REPORT_PATH = MODEL_DIR / "text_model_candidate_v2_metrics.json"

SEED = 42
TARGET_PRECISION = 0.90

# --------------------------------------------------
# 1. LOAD DATA
# --------------------------------------------------

df = pd.read_csv(DATA_PATH)
df = df.dropna(subset=["message", "label"])

df["message"] = df["message"].astype(str).str.strip()
df["label"] = df["label"].astype(int)

df = df[df["label"].isin([0, 1])]
df = df[df["message"].str.len() >= 15]
df = df.drop_duplicates(subset=["message"]).reset_index(drop=True)

X = df["message"]
y = df["label"]
sources = df["source"]

print("\nDATASET SUMMARY")
print("Total messages:", len(df))
print("Legitimate:", int((y == 0).sum()))
print("Fraud:", int((y == 1).sum()))

# --------------------------------------------------
# 2. TRAIN / VALIDATION / TEST SPLIT
# --------------------------------------------------

X_trainval, X_test, y_trainval, y_test, src_trainval, src_test = (
    train_test_split(
        X, y, sources,
        test_size=0.15,
        random_state=SEED,
        stratify=y
    )
)

X_train, X_val, y_train, y_val = train_test_split(
    X_trainval,
    y_trainval,
    test_size=0.17647,
    random_state=SEED,
    stratify=y_trainval
)

print("\nDATA SPLIT")
print("Training:", len(X_train))
print("Validation:", len(X_val))
print("Testing:", len(X_test))

# --------------------------------------------------
# 3. WORD + CHARACTER FEATURES
# --------------------------------------------------

def build_features():
    return FeatureUnion([
        (
            "word_tfidf",
            TfidfVectorizer(
                lowercase=True,
                strip_accents="unicode",
                ngram_range=(1, 2),
                min_df=2,
                max_features=120000,
                sublinear_tf=True,
                dtype=np.float32
            )
        ),
        (
            "char_tfidf",
            TfidfVectorizer(
                analyzer="char_wb",
                ngram_range=(3, 5),
                min_df=2,
                max_features=150000,
                sublinear_tf=True,
                dtype=np.float32
            )
        )
    ])

# --------------------------------------------------
# 4. METRICS AND THRESHOLD SELECTION
# --------------------------------------------------

def calculate_metrics(y_true, probabilities, threshold):
    predictions = (probabilities >= threshold).astype(int)

    return {
        "threshold": round(float(threshold), 4),
        "accuracy": round(float(accuracy_score(y_true, predictions)), 4),
        "precision": round(float(precision_score(
            y_true, predictions, zero_division=0
        )), 4),
        "recall": round(float(recall_score(
            y_true, predictions, zero_division=0
        )), 4),
        "f1": round(float(f1_score(
            y_true, predictions, zero_division=0
        )), 4),
        "roc_auc": round(float(roc_auc_score(
            y_true, probabilities
        )), 4),
        "confusion_matrix": confusion_matrix(
            y_true, predictions
        ).tolist()
    }

def choose_threshold(y_true, probabilities):
    precision, recall, thresholds = precision_recall_curve(
        y_true, probabilities
    )

    eligible = np.where(precision[:-1] >= TARGET_PRECISION)[0]

    if len(eligible):
        # Highest recall while maintaining target precision
        best = eligible[np.argmax(recall[eligible])]
    else:
        # Fallback: maximize validation F1
        f1_values = (
            2 * precision[:-1] * recall[:-1] /
            (precision[:-1] + recall[:-1] + 1e-12)
        )
        best = int(np.argmax(f1_values))

    return float(thresholds[best])

# --------------------------------------------------
# 5. BUILD MODELS
# --------------------------------------------------

models = {
    "Logistic Regression": Pipeline([
        ("features", build_features()),
        ("classifier", LogisticRegression(
            C=2.0,
            max_iter=1000,
            random_state=SEED
        ))
    ]),

    "Calibrated Linear SVM": Pipeline([
        ("features", build_features()),
        ("classifier", CalibratedClassifierCV(
            estimator=LinearSVC(
                C=1.0,
                random_state=SEED
            ),
            method="sigmoid",
            cv=3,
            n_jobs=-1
        ))
    ])
}

results = {}
thresholds = {}

# --------------------------------------------------
# 6. TRAIN AND VALIDATE
# --------------------------------------------------

for name, model in models.items():
    print("\n" + "=" * 65)
    print("TRAINING:", name)

    model.fit(X_train, y_train)

    probabilities = model.predict_proba(X_val)[:, 1]

    threshold = choose_threshold(y_val, probabilities)

    metrics = calculate_metrics(
        y_val, probabilities, threshold
    )

    results[name] = metrics
    thresholds[name] = threshold

    print("VALIDATION RESULTS:")
    print(json.dumps(metrics, indent=2))

# Select by validation F1, with precision as a tie-breaker
best_name = max(
    results,
    key=lambda name: (
        results[name]["f1"],
        results[name]["precision"],
        results[name]["recall"]
    )
)

print("\nSELECTED MODEL:", best_name)

# --------------------------------------------------
# 7. REFIT ON TRAIN + VALIDATION
# --------------------------------------------------

best_model = models[best_name]

X_final_train = pd.concat([X_train, X_val])
y_final_train = pd.concat([y_train, y_val])

print("\nREFITTING SELECTED MODEL...")
best_model.fit(X_final_train, y_final_train)

# --------------------------------------------------
# 8. FINAL HELD-OUT TEST
# --------------------------------------------------

test_probabilities = best_model.predict_proba(X_test)[:, 1]

selected_threshold = thresholds[best_name]

test_metrics = calculate_metrics(
    y_test,
    test_probabilities,
    selected_threshold
)

test_predictions = (
    test_probabilities >= selected_threshold
).astype(int)

print("\n" + "=" * 65)
print("FINAL HELD-OUT TEST RESULTS")
print("MODEL:", best_name)
print(json.dumps(test_metrics, indent=2))

print("\nCLASSIFICATION REPORT:")
print(classification_report(
    y_test,
    test_predictions,
    target_names=["Legitimate", "Fraud"],
    zero_division=0
))

print("\nTEST RESULTS BY SOURCE:")
test_report = pd.DataFrame({
    "source": src_test.values,
    "actual": y_test.values,
    "predicted": test_predictions
})

for source, group in test_report.groupby("source"):
    print(
        source,
        "| Samples:", len(group),
        "| Accuracy:",
        round(accuracy_score(
            group["actual"], group["predicted"]
        ), 3)
    )

# --------------------------------------------------
# 9. SAVE CANDIDATE AND REPORT
# --------------------------------------------------

joblib.dump(best_model, CANDIDATE_PATH)

report = {
    "selected_model": best_name,
    "selected_threshold": selected_threshold,
    "target_validation_precision": TARGET_PRECISION,
    "validation_results": results,
    "held_out_test_results": test_metrics,
    "training_rows": len(X_final_train),
    "test_rows": len(X_test),
    "dataset_warning": (
        "Random stratified split contains examples from the same "
        "source datasets in training and testing. Results may be "
        "optimistic due to source-specific patterns. Independent "
        "external validation is required."
    )
}

with open(REPORT_PATH, "w") as f:
    json.dump(report, f, indent=2)

print("\nCANDIDATE SAVED:", CANDIDATE_PATH)
print("REPORT SAVED:", REPORT_PATH)
print("\nPRODUCTION MODEL WAS NOT MODIFIED.")
print("\nTRAINING COMPLETE.")
