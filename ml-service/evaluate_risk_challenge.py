import joblib
import pandas as pd
from pathlib import Path
from sklearn.metrics import classification_report, confusion_matrix

from risk_engine import assess_text_risk

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"
df = pd.read_csv(ROOT / "data" / "risk_challenge.csv")

models = {
    "Production": joblib.load(MODELS / "text_model.joblib"),
    "Candidate V2": joblib.load(MODELS / "text_model_candidate_v2.joblib")
}

CLASS_NAMES = {
    0: "Legitimate",
    1: "Suspicious",
    2: "Fraud"
}


def classify(score):
    if score <= 30:
        return 0
    if score <= 70:
        return 1
    return 2


def evaluate(actual, predictions, title):
    print("\n" + "-" * 75)
    print(title)
    print("-" * 75)

    print(classification_report(
        actual,
        predictions,
        labels=[0, 1, 2],
        target_names=["Legitimate", "Suspicious", "Fraud"],
        zero_division=0
    ))

    print("CONFUSION MATRIX:")
    print(confusion_matrix(actual, predictions, labels=[0, 1, 2]))


for name, model in models.items():
    probabilities = model.predict_proba(df["message"].tolist())
    fraud_index = list(model.classes_).index(1)
    raw_scores = probabilities[:, fraud_index] * 100

    raw_predictions = [classify(score) for score in raw_scores]

    hybrid_results = [
        assess_text_risk(message, score)
        for message, score in zip(df["message"], raw_scores)
    ]

    hybrid_scores = [result["risk"] for result in hybrid_results]
    hybrid_predictions = [classify(score) for score in hybrid_scores]

    print("\n" + "=" * 75)
    print(name.upper())
    print("=" * 75)

    output = df.copy()
    output["raw_ml_risk"] = raw_scores.round(2)
    output["raw_ml_class"] = [CLASS_NAMES[p] for p in raw_predictions]
    output["hybrid_risk"] = hybrid_scores
    output["hybrid_class"] = [CLASS_NAMES[p] for p in hybrid_predictions]
    output["hybrid_signals"] = [
        ", ".join(result["signals"]) for result in hybrid_results
    ]

    print(output[
        [
            "expected_class_name",
            "raw_ml_risk",
            "raw_ml_class",
            "hybrid_risk",
            "hybrid_class",
            "hybrid_signals",
            "message"
        ]
    ].to_string(index=False))

    evaluate(
        df["expected_class"],
        raw_predictions,
        "RAW ML MODEL — " + name
    )

    evaluate(
        df["expected_class"],
        hybrid_predictions,
        "HYBRID RULE ENGINE + ML — " + name
    )

print("\nEvaluation complete. No model files were modified.")
