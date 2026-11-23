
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
    try:
        ipaddress.ip_address(host)
        return 1
    except ValueError:
        return 0


def extract_url_features_v2(url: str) -> list:
    """
    Version 2 URL feature extractor.

    Leading www is normalized to prevent the model
    from learning a misleading www-based shortcut.

    Feature order must remain identical during
    training and prediction.
    """

    url = str(url).strip()

    parsed = urlparse(
        url if "://" in url else "http://" + url
    )

    original_host = (parsed.hostname or "").lower()
    path = parsed.path or ""
    query = parsed.query or ""

    # Normalize leading www.
    host = original_host

    if host.startswith("www."):
        host = host[4:]

    # Normalize URL for length calculation.
    normalized_url = url

    if original_host.startswith("www."):
        normalized_url = url.replace(
            original_host,
            host,
            1
        )

    normalized_url_lower = normalized_url.lower()
    host_parts = [part for part in host.split(".") if part]

    subdomain_count = max(0, len(host_parts) - 2)

    suspicious_keyword_count = sum(
        1
        for keyword in SUSPICIOUS_KEYWORDS
        if keyword in (host + path + "?" + query).lower()
    )

    features = [
        len(normalized_url),                    # 1. Normalized URL length
        len(host),                              # 2. Normalized host length
        len(path),                              # 3. Path length
        host.count(".") + path.count("."),      # 4. Dot count
        normalized_url_lower.count("-"),        # 5. Hyphen count
        sum(c.isdigit() for c in normalized_url), # 6. Digit count
        normalized_url_lower.count("@"),        # 7. @ count
        normalized_url_lower.count("/"),        # 8. Slash count
        normalized_url_lower.count("?"),        # 9. Question count
        normalized_url_lower.count("="),        # 10. Equal count
        int(parsed.scheme.lower() == "https"),  # 11. HTTPS
        is_ip_address(host),                    # 12. IP address
        subdomain_count,                        # 13. Subdomain count
        suspicious_keyword_count,               # 14. Suspicious keywords
        int("@" in host),                       # 15. @ in hostname
    ]

    return features


def extract_url_features_batch_v2(urls):
    return [
        extract_url_features_v2(url)
        for url in urls
    ]

