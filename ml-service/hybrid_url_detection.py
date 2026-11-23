
from urllib.parse import urlsplit
from url_features_v2 import extract_url_features_batch_v2
from trusted_domains import (
    is_trusted_domain,
    get_registrable_domain_from_url
)
import joblib
import os


# =========================================================
# LOAD URL MODEL
# =========================================================

MODEL_PATH = os.path.join(
    os.path.dirname(__file__),
    "../models/url_model_candidate.joblib"
)

model = joblib.load(MODEL_PATH)


# =========================================================
# KNOWN BRAND NAMES
# =========================================================

BRAND_NAMES = {
    "google",
    "paypal",
    "amazon",
    "microsoft",
    "apple",
    "github",
    "facebook",
    "linkedin",
}


# =========================================================
# URL DETECTION
# =========================================================

def detect_url(url: str) -> dict:

    url = str(url).strip()

    if not url:
        return {
            "url": url,
            "mlRisk": 0,
            "trustedDomain": False,
            "risk": 0,
            "classification": "Suspicious",
            "reason": "Empty URL"
        }

    # 1. EXTRACT HOSTNAME

    try:
        parsed = urlsplit(
            url if "://" in url else "https://" + url
        )

        hostname = (parsed.hostname or "").lower().rstrip(".")

    except ValueError:
        return {
            "url": url,
            "mlRisk": 100,
            "trustedDomain": False,
            "risk": 100,
            "classification": "Fraud",
            "reason": "Invalid URL structure"
        }

    if not hostname:
        return {
            "url": url,
            "mlRisk": 100,
            "trustedDomain": False,
            "risk": 100,
            "classification": "Fraud",
            "reason": "Missing hostname"
        }

    # 2. ML PREDICTION

    features = extract_url_features_batch_v2([url])

    probabilities = model.predict_proba(features)[0]

    fraud_index = list(model.classes_).index(0)
    
    ml_risk = float(
        probabilities[fraud_index] * 100
    )

    # 3. TRUSTED DOMAIN VERIFICATION

    trusted = is_trusted_domain(url)

    domain = get_registrable_domain_from_url(url)

    # 4. BRAND IMPERSONATION DETECTION

    # Inspect every hostname label, including hyphen-separated words.
    # Example: secure-login-paypal.example.com
    hostname_tokens = set(
        token
        for part in hostname.split(".")
        for token in part.split("-")
    )

    impersonated_brands = (
        hostname_tokens.intersection(BRAND_NAMES)
        if not trusted else set()
    )

    # 5. DECEPTIVE HOSTNAME DETECTION

    deceptive_brand = bool(impersonated_brands)

    # 6. HYBRID RISK SCORING

    final_risk = ml_risk

    reason = "ML prediction"

    if impersonated_brands or deceptive_brand:

        final_risk = max(final_risk, 75)

        reason = "Possible brand impersonation"

    elif trusted and ml_risk <= 30:

        final_risk = ml_risk

        reason = "Recognized trusted domain"

    elif trusted and ml_risk > 30:
        final_risk = 50
        
        reason = "Trusted domain - requires manual review"

    # 7. CLASSIFICATION

    final_risk = round(final_risk, 2)

    if final_risk <= 30:
        classification = "Legitimate"

    elif final_risk <= 70:
        classification = "Suspicious"

    else:
        classification = "Fraud"

    # 8. RETURN RESULT

    return {
        "url": url,
        "mlRisk": round(ml_risk, 2),
        "trustedDomain": trusted,
        "risk": final_risk,
        "classification": classification,
        "reason": reason
    }
