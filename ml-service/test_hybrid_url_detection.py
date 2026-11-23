
from hybrid_url_detection import detect_url


# =========================================================
# HYBRID URL DETECTION TEST CASES
# =========================================================

TEST_CASES = [
    # Legitimate domains
    ("https://google.com", "Legitimate"),
    ("https://www.google.com", "Legitimate"),
    ("https://paypal.com", "Legitimate"),

    # Trusted login URLs: manual review
    ("https://accounts.google.com/signin", "Suspicious"),
    ("https://github.com/login", "Suspicious"),
    ("https://paypal.com/signin", "Suspicious"),

    # Brand impersonation
    ("https://fake-google.com", "Fraud"),
    ("https://secure-paypal-login.com", "Fraud"),
    ("https://amazon-security-update.com", "Fraud"),

    # Deceptive hostnames
    ("https://google.com.evil.com", "Fraud"),
    ("https://github.com.evil.com", "Fraud"),
    ("https://paypal.com.attacker.example/login", "Fraud"),

    # URL parsing attacks
    ("https://google.com@evil.example/login", "Fraud"),
    ("https://paypal.com@evil.com/login", "Fraud"),

    # Suspicious IP addresses
    ("http://192.168.1.1/login", "Fraud"),
    ("http://127.0.0.1/signin", "Fraud"),
]


# =========================================================
# RUN TESTS
# =========================================================

passed = 0
failed = 0

print("\n========================================")
print("       HYBRID URL DETECTION TEST")
print("========================================")

for url, expected in TEST_CASES:

    result = detect_url(url)

    actual = result["classification"]

    if actual == expected:
        status = "PASS"
        passed += 1
    else:
        status = "FAIL"
        failed += 1

    print("\nURL:", url)
    print("Expected:", expected)
    print("Actual:", actual)
    print("Risk:", result["risk"])
    print("Reason:", result["reason"])
    print("Status:", status)


# =========================================================
# FINAL SUMMARY
# =========================================================

total = passed + failed

print("\n========================================")
print("             TEST SUMMARY")
print("========================================")

print("Total tests :", total)
print("Passed      :", passed)
print("Failed      :", failed)

if total:
    print("Pass rate   :", round(passed / total * 100, 2), "%")

print("========================================")

