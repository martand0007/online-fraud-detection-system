from pathlib import Path
import joblib
from collections import defaultdict

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"

production = joblib.load(MODELS / "text_model.joblib")
candidate = joblib.load(MODELS / "text_model_candidate_v2.joblib")

tests = [
    # LEGITIMATE
    ("Legitimate", "Your account statement is ready. Log in through the official bank app to view it."),
    ("Legitimate", "Your OTP for login is 482913. Never share this code with anyone."),
    ("Legitimate", "Your order has been confirmed. Thank you for shopping with us."),
    ("Legitimate", "Your monthly electricity bill is available in your customer account."),
    ("Legitimate", "Your salary has been credited to your bank account."),
    ("Legitimate", "Your password was successfully changed. Contact support if this wasn't you."),
    ("Legitimate", "Your parcel is out for delivery today. Thank you for choosing our service."),
    ("Legitimate", "Black Friday sale is live. Enjoy discounts on selected products."),

    # SUSPICIOUS — REVIEW REQUIRED
    ("Suspicious", "Your account requires verification. Please review your account details."),
    ("Suspicious", "Your package delivery failed. Update your delivery information."),
    ("Suspicious", "Your payment is pending. Click the link to check the status."),
    ("Suspicious", "We detected unusual activity. Please review your recent account activity."),
    ("Suspicious", "Your KYC details may need updating. Please check your account."),
    ("Suspicious", "A transaction needs your attention. Open the link to view the details."),
    ("Suspicious", "Your subscription is about to expire. Review the renewal details."),
    ("Suspicious", "Your bank account access needs confirmation. Please review the instructions."),

    # FRAUD — STRONG INDICATORS
    ("Fraud", "Your bank account is blocked. Share your OTP immediately to reactivate it."),
    ("Fraud", "Your KYC has expired. Enter your banking password and OTP using this link."),
    ("Fraud", "Congratulations! You won a prize. Pay a processing fee to claim your reward."),
    ("Fraud", "Your UPI account will be suspended. Send your UPI PIN to avoid blocking."),
    ("Fraud", "I am from bank support. Tell me the OTP you just received to reverse the transaction."),
    ("Fraud", "Install this remote access application and share its access code to receive your refund."),
    ("Fraud", "Pay the refundable verification fee immediately to unlock your account."),
    ("Fraud", "Your account will be permanently closed. Send your card number, CVV and OTP now."),
]

def predict(model, message):
    probabilities = model.predict_proba([message])[0]
    fraud_index = list(model.classes_).index(1)
    return float(probabilities[fraud_index] * 100)

def classify(score):
    if score <= 30:
        return "Legitimate"
    if score <= 70:
        return "Suspicious"
    return "Fraud"

results = defaultdict(list)

print("\nTHREE-LEVEL CHALLENGE EVALUATION")
print("=" * 100)

for expected, message in tests:
    old = predict(production, message)
    new = predict(candidate, message)

    old_class = classify(old)
    new_class = classify(new)

    results["production"].append((expected, old_class))
    results["candidate"].append((expected, new_class))

    print(f"\nExpected:   {expected}")
    print(f"Message:    {message}")
    print(f"Production: {old:6.2f}% | {old_class}")
    print(f"Candidate:  {new:6.2f}% | {new_class}")

print("\n\nSUMMARY")
print("=" * 70)

for model_name in ("production", "candidate"):
    correct = sum(
        expected == predicted
        for expected, predicted in results[model_name]
    )
    print(f"\n{model_name.upper()}: {correct}/{len(tests)} exact category matches")

    for expected in ("Legitimate", "Suspicious", "Fraud"):
        group = [
            predicted for actual, predicted in results[model_name]
            if actual == expected
        ]
        matches = sum(x == expected for x in group)
        print(f"  {expected}: {matches}/{len(group)}")

print("\nEvaluation complete. No model files were modified.")
