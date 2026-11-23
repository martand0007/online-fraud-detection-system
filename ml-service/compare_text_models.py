import joblib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"

production = joblib.load(MODELS / "text_model.joblib")
candidate = joblib.load(MODELS / "text_model_candidate_v2.joblib")

tests = [
    ("Legitimate", "Your order has been shipped and will be delivered tomorrow."),
    ("Legitimate", "Thank you for subscribing to our monthly newsletter."),
    ("Legitimate", "Your bank statement for this month is now available."),
    ("Legitimate", "Up to 50% off for Black Friday starts now!"),
    ("Legitimate", "Your H&M order confirmation is ready. Thank you for shopping with us."),
    ("Legitimate", "Open the email in browser on following link. Unsubscribe."),

    ("Suspicious", "Your account requires verification. Please review your account details."),
    ("Suspicious", "Your package delivery failed. Update your delivery information."),
    ("Suspicious", "Your payment is pending. Click the link to check the status."),

    ("Fraud", "Your bank account is blocked. Share your OTP immediately to reactivate it."),
    ("Fraud", "Congratulations! You won a prize. Pay a processing fee to claim your reward."),
    ("Fraud", "Your KYC has expired. Click here and enter your banking password and OTP."),
    ("Fraud", "Urgent: Your UPI account will be suspended. Verify your PIN immediately."),
]

def risk(model, message):
    probabilities = model.predict_proba([message])[0]
    fraud_index = list(model.classes_).index(1)
    return float(probabilities[fraud_index] * 100)

def category(score):
    if score <= 30:
        return "Legitimate"
    if score <= 70:
        return "Suspicious"
    return "Fraud"

print("\nPRODUCTION MODEL vs CANDIDATE V2")
print("=" * 105)

for expected, message in tests:
    old = risk(production, message)
    new = risk(candidate, message)

    print(f"\nExpected: {expected}")
    print(f"Message:  {message}")
    print(f"Production: {old:6.2f}% -> {category(old)}")
    print(f"Candidate:  {new:6.2f}% -> {category(new)}")

print("\nCOMPARISON COMPLETE. No production files were changed.")
