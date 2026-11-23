
from urllib.parse import urlparse
import tldextract

# Include private suffixes to avoid trusting hosted subdomains
# belonging to unrelated customers.
extractor = tldextract.TLDExtract(
    include_psl_private_domains=True
)

TRUSTED_DOMAINS = {
    "google.com",
    "github.com",
    "paypal.com",
    "amazon.in",
    "amazon.com",
    "microsoft.com",
    "apple.com",
    "wikipedia.org",
    "facebook.com",
    "linkedin.com",
}


def get_hostname(url: str) -> str:
    url = str(url).strip()

    parsed = urlparse(
        url if "://" in url else "http://" + url
    )

    return (parsed.hostname or "").lower().rstrip(".")


def get_registrable_domain_from_url(url: str) -> str:
    host = get_hostname(url)

    if not host:
        return ""

    result = extractor(host)

    if result.domain and result.suffix:
        return result.domain + "." + result.suffix

    return host


def is_trusted_domain(url: str) -> bool:
    domain = get_registrable_domain_from_url(url)

    return domain in TRUSTED_DOMAINS

