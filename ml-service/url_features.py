
from urllib.parse import urlparse
import ipaddress


SUSPICIOUS_KEYWORDS = [
    "login",
    "verify",
    "verification",
    "secure",
    "account",
    "update",
    "confirm",
    "password",
    "credential",
    "bank",
    "payment",
    "signin",
    "wallet",
    "otp",
    "kyc",
    "claim",
    "prize",
    "free",
    "bonus",
]


def is_ip_address(host: str) -> int:
    """Check whether the hostname is an IP address."""
    try:
        ipaddress.ip_address(host)
        return 1
    except ValueError:
        return 0


def extract_url_features(url: str) -> list:
    """
    Extract 15 URL-only lexical and structural features.

    IMPORTANT:
    Keep feature order consistent between training and prediction.
    """

    url = str(url).strip()

    # Parse URL
    parsed = urlparse(
        url if "://" in url else "http://" + url
    )

    host = (parsed.hostname or "").lower()
    path = parsed.path or ""

    url_lower = url.lower()

    # Split hostname
    host_parts = [
        part
        for part in host.split(".")
        if part
    ]

    # Ignore www prefix
    if host_parts and host_parts[0] == "www":
        host_parts = host_parts[1:]

    # Count meaningful subdomains
    subdomain_count = max(
        0,
        len(host_parts) - 2
    )

    # Count suspicious keywords
    suspicious_keyword_count = sum(
        1
        for keyword in SUSPICIOUS_KEYWORDS
        if keyword in url_lower
    )

    # Build feature vector (15 features)
    features = [
        len(url),                              # 1. URL length
        len(host),                             # 2. Host length
        len(path),                             # 3. Path length
        url_lower.count("."),                  # 4. Dot count
        url_lower.count("-"),                  # 5. Hyphen count
        sum(c.isdigit() for c in url),         # 6. Digit count
        url_lower.count("@"),                  # 7. @ count
        url_lower.count("/"),                  # 8. Slash count
        url_lower.count("?"),                  # 9. Question count
        url_lower.count("="),                  # 10. Equal count
        int(parsed.scheme.lower() == "https"), # 11. HTTPS
        is_ip_address(host),                   # 12. IP address
        subdomain_count,                       # 13. Subdomain count
        suspicious_keyword_count,              # 14. Suspicious keywords
        int("@" in host),                      # 15. @ in hostname
    ]

    return features


def extract_url_features_batch(urls):
    """Extract features for multiple URLs."""

    return [
        extract_url_features(url)
        for url in urls
    ]
