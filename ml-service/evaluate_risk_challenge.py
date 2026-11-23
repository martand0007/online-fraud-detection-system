import joblib
import pandas as pd
from pathlib import Path
from sklearn.metrics import classification_report, confusion_matrix

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"
df = pd.read_csv(ROOT / "data" / "risk_challenge.csv")

models = {
    "Production": joblib.load(MODELS / "text_model.joblib"),
    "Candidate V2": joblib.load(MODELS / "text_model_candidate_v2.joblib")
}

def classify(score):
    if score <= 30:
        return 0
    if score <= 70:
        return 1
    return 2

for name, model in models.items():
    probabilities = model.predict_proba(df["message"].tolist())
    fraud_index = list(model.classes_).index(1)
    scores = probabilities[:, fraud_index] * 100
    predictions = [classify(score) for score in scores]

    print("\n" + "=" * 75)
    print(name.upper())
    print("=" * 75)

    output = df.copy()
    output["risk_score"] = scores.round(2)
    output["predicted_class"] = pd.Series(predictions).map({
        0: "Legitimate", 1: "Suspicious", 2: "Fraud"
    })

    print(output[
        ["expected_class_name", "risk_score", "predicted_class", "message"]
    ].to_string(index=False))

    print("\nCLASSIFICATION REPORT:")
    print(classification_report(
        df["expected_class"],
        predictions,
        labels=[0, 1, 2],
        target_names=["Legitimate", "Suspicious", "Fraud"],
        zero_division=0
    ))

    print("CONFUSION MATRIX:")
    print(confusion_matrix(
        df["expected_class"], predictions, labels=[0, 1, 2]
    ))

print("\nEvaluation complete. No model files were modified.")
