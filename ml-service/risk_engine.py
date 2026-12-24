import re


CREDENTIAL_REQUEST_PATTERNS = [
    r"\b(?:share|send|tell|provide|reveal|disclose|forward)\b.{0,55}\b(?:otp|one[- ]time password|upi pin|pin|cvv|cvc|password|passcode)\b",
    r"\b(?:otp|one[- ]time password|upi pin|pin|cvv|cvc|password|passcode)\b.{0,55}\b(?:share|send|tell|provide|reveal|disclose)\b",
    r"\b(?:bank|banking|customer) support\b.{0,80}\b(?:otp|upi pin|cvv|password)\b",
]

REMOTE_ACCESS_PATTERNS = [
    r"\b(?:install|download)\b.{0,70}\b(?:anydesk|teamviewer|remote access|screen sharing|remote control)\b",
    r"\b(?:remote access|screen sharing)\b.{0,70}\b(?:code|access code|install|download)\b",
]

ADVANCE_FEE_PATTERNS = [
    r"\b(?:pay|transfer|deposit)\b.{0,60}\b(?:processing fee|verification fee|unlock fee|release fee|refundable fee)\b",
    r"\b(?:processing fee|verification fee|unlock fee|release fee)\b.{0,60}\b(?:claim|unlock|release|receive|refund|prize)\b",
]

CREDENTIAL_ENTRY_PATTERN = (
    r"\b(?:enter|type|submit|provide)\b.{0,60}"
    r"\b(?:otp|one[- ]time password|upi pin|pin|cvv|cvc|password|passcode)\b"
)

LINK_CONTEXT_PATTERN = (
    r"\b(?:links?|urls?|websites?|webpages?|forms?|portals?)\b"
)

NEGATIVE_CREDENTIAL_ENTRY_PATTERN = (
    r"\b(?:never|do not|don't|dont|avoid)\s+"
    r"(?:ever\s+)?(?:enter|type|submit|provide)\b"
)

SUSPICIOUS_PATTERNS = [
    r"\baccount\b.{0,35}\b(?:blocked|suspended|restricted|verification|required|locked)\b",
    r"\b(?:verify|verification|update)\b.{0,45}\b(?:account|kyc|bank|payment|details)\b",
    r"\b(?:payment|transaction|delivery|package)\b.{0,35}\b(?:pending|failed|problem|issue)\b",
    r"\bunusual activity\b",
    r"\bconfirm your account\b",
    r"\baccount access\b.{0,35}\bconfirmation\b",
    r"\bclick\b.{0,30}\b(?:link|here)\b",
    r"\b(?:urgent|immediately|expires today|act now)\b",
]

LEGITIMATE_PATTERNS = [
    # SAFE_CREDENTIAL_WARNING
    r"\b(?:never|do not|don\'t|dont|avoid)\s+(?:ever\s+)?(?:enter|type|submit|provide)\b.{0,100}\b(?:otp|one[- ]time password|upi pin|pin|cvv|cvc|password|passcode)\b.{0,100}\b(?:links?|urls?|messages?|sms)\b",
    r"\bvisit our\b.{0,50}\brepository\b",
    r"\bsalary\b.{0,45}\bcredited\b",
    r"\b(?:bank )?statement\b.{0,45}\b(?:ready|available)\b",
    r"\botp\b.{0,65}\bnever share\b",
    r"\bnever share\b.{0,65}\botp\b",
    r"\border\b.{0,45}\bconfirmed\b",
    r"\bpayment\b.{0,45}\b(?:successful|received|completed)\b",
    r"\b(?:electricity|water|mobile|internet) bill\b.{0,45}\bavailable\b",
    r"\bparcel\b.{0,35}\bout for delivery\b",
    r"\bpassword\b.{0,45}\bsuccessfully changed\b",
    r"\brefund\b.{0,45}\bprocessed successfully\b",
    r"\bnewsletter\b",
    r"\bunsubscribe\b",
    r"\bblack friday\b",
    r"\b(?:sale|discount|offer)\b",
    r"\border confirmation\b",
]


def matches_any(text, patterns):
    return any(
        re.search(pattern, text, re.IGNORECASE)
        for pattern in patterns
    )


def has_credential_entry_through_link(text):
    sentences = re.split(r"[.!?;\n]+", text)

    for sentence in sentences:
        has_entry = bool(
            re.search(CREDENTIAL_ENTRY_PATTERN, sentence, re.IGNORECASE)
        )
        has_link = bool(
            re.search(LINK_CONTEXT_PATTERN, sentence, re.IGNORECASE)
        )
        is_warning = bool(
            re.search(
                NEGATIVE_CREDENTIAL_ENTRY_PATTERN,
                sentence,
                re.IGNORECASE
            )
        )

        if has_entry and has_link and not is_warning:
            return True

    return False


def assess_text_risk(message, model_risk):
    text = str(message or "").lower()
    risk = float(model_risk)
    signals = []

    safe_otp_warning = (
        bool(re.search(r"\botp\b", text, re.IGNORECASE))
        and bool(re.search(
            r"\b(?:never|do not|don't|dont)\s+(?:ever\s+)?share\b",
            text,
            re.IGNORECASE
        ))
    )

    credential_request = (
        matches_any(text, CREDENTIAL_REQUEST_PATTERNS)
        and not safe_otp_warning
    )

    credential_entry_through_link = has_credential_entry_through_link(text)
    remote_access = matches_any(text, REMOTE_ACCESS_PATTERNS)
    advance_fee = matches_any(text, ADVANCE_FEE_PATTERNS)

    if credential_request:
        risk = max(risk, 88)
        signals.append("Request to disclose sensitive credentials")

    if credential_entry_through_link:
        risk = max(risk, 88)
        signals.append("Credential entry requested through a link")

    if remote_access:
        risk = max(risk, 90)
        signals.append("Possible remote-access scam")

    if advance_fee:
        risk = max(risk, 85)
        signals.append("Possible advance-fee scam")

    strong_fraud = (
        credential_request
        or credential_entry_through_link
        or remote_access
        or advance_fee
    )

    if not strong_fraud:
        if matches_any(text, LEGITIMATE_PATTERNS):
            risk = min(risk, 25)
            signals.append(
                "Recognized ordinary notification or marketing wording"
            )
        elif matches_any(text, SUSPICIOUS_PATTERNS):
            risk = min(max(risk, 40), 65)
            signals.append("Requires manual review")

    risk = round(max(0, min(100, risk)), 2)

    if risk <= 30:
        classification = "Legitimate"
    elif risk <= 70:
        classification = "Suspicious"
    else:
        classification = "Fraud"

    if not signals:
        signals.append("Text ML model assessment")

    return {
        "risk": risk,
        "classification": classification,
        "signals": signals
    }
