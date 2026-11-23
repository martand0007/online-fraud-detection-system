import pandas as pd
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "data" / "risk_challenge.csv"

examples = [
    (0, "Your salary has been credited to your bank account."),
    (0, "Your monthly bank statement is now available in the official banking app."),
    (0, "Your OTP for login is 482913. Never share this code with anyone."),
    (0, "Your order has been confirmed. Thank you for shopping with us."),
    (0, "Your electricity bill is available in your customer account."),
    (0, "Your parcel is out for delivery today."),
    (0, "Your password was successfully changed. Contact support if this wasn't you."),
    (0, "Black Friday sale is live. Enjoy discounts on selected products."),
    (0, "Thank you for subscribing to our monthly newsletter."),
    (0, "Your H&M order confirmation is ready."),
    (0, "Your payment of Rs 850 was successful."),
    (0, "Your refund has been processed successfully."),

    (1, "Your account requires verification. Please review your account details."),
    (1, "Your package delivery failed. Update your delivery information."),
    (1, "Your payment is pending. Click the link to check the status."),
    (1, "We detected unusual activity. Please review your recent account activity."),
    (1, "Your KYC details may need updating. Please check your account."),
    (1, "A transaction needs your attention. Open the link to view the details."),
    (1, "Your subscription is about to expire. Review the renewal details."),
    (1, "Your bank account access needs confirmation. Please review the instructions."),
    (1, "You have an unpaid invoice. Review the payment details."),
    (1, "Your account may be restricted. Check the notification for more information."),
    (1, "A new device was detected. Verify whether you recognize this login."),
    (1, "Your delivery address could not be confirmed. Review your shipment details."),

    (2, "Your bank account is blocked. Share your OTP immediately to reactivate it."),
    (2, "Your KYC has expired. Enter your banking password and OTP using this link."),
    (2, "Congratulations! You won a prize. Pay a processing fee to claim your reward."),
    (2, "Your UPI account will be suspended. Send your UPI PIN to avoid blocking."),
    (2, "I am from bank support. Tell me the OTP you just received to reverse the transaction."),
    (2, "Install this remote access application and share its access code to receive your refund."),
    (2, "Pay the refundable verification fee immediately to unlock your account."),
    (2, "Your account will be permanently closed. Send your card number, CVV and OTP now."),
    (2, "Send your UPI PIN to receive the pending refund."),
    (2, "Your bank representative needs your card CVV and OTP to cancel a fraudulent transaction."),
    (2, "Transfer money to this personal account to avoid your account being frozen."),
    (2, "Click this fake bank login link and enter your password and OTP immediately."),
]

df = pd.DataFrame(examples, columns=["expected_class", "message"])
df["expected_class_name"] = df["expected_class"].map({
    0: "Legitimate", 1: "Suspicious", 2: "Fraud"
})
df.to_csv(OUTPUT, index=False)

print("Challenge dataset:", OUTPUT)
print("\nClass distribution:")
print(df["expected_class_name"].value_counts())
print("Total:", len(df))
