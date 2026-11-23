
from pathlib import Path
from urllib.parse import urlparse
import ipaddress

import joblib
import pandas as pd
import tldextract

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    classification_report,
    confusion_matrix,
)
from sklearn.model_selection import GroupShuffleSplit

from url_features_v2 import extract_url_features_batch_v2


# =========================================================
# PROJECT PATHS
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_PATH = BASE_DIR / "data" / "phishing_url_dataset.csv"

# Never overwrite the existing production model.
MODEL_PATH = BASE_DIR / "models" / "url_model_candidate.joblib"


# =========================================================
# PUBLIC SUFFIX EXTRACTOR
# =========================================================

# Use the Public Suffix List, including private domains.
# This allows subdomains to be grouped by registrable domain.
extractor = tldextract.TLDExtract(
    include_psl_private_domains=True
)


# =========================================================
# DOMAIN EXTRACTION
# =========================================================

def get_host(url):
    url = str(url).strip()

    parsed = urlparse(
        url if "://" in url else "http://" + url
    )

    host = (parsed.hostname or "").lower().strip()

    return host


def get_registrable_domain(url):
    """
    Return the registrable domain.

    Examples:
    accounts.google.com -> google.com
    www.google.com      -> google.com
    mail.example.co.uk  -> example.co.uk

    IP addresses and localhost are handled separately.
    """

    host = get_host(url)

    if not host:
        return ""

    # Handle IP addresses separately.
    try:
        ipaddress.ip_address(host)
        return host
    except ValueError:
        pass

    if host == "localhost":
        return host

    result = extractor(host)

    if result.domain and result.suffix:
        return result.domain + "." + result.suffix

    # Fallback for unknown or incomplete public suffixes.
    return host


# =========================================================
# LOAD DATASET
# =========================================================

print("=" * 55)
print("LOADING URL DATASET")
print("=" * 55)

df = pd.read_csv(DATA_PATH)

print("Dataset shape:", df.shape)


# =========================================================
# VALIDATE DATASET
# =========================================================

required_columns = ["URL", "Label"]

for column in required_columns:
    if column not in df.columns:
        raise ValueError(
            f"Required column '{column}' not found."
        )

df = df.dropna(subset=["URL", "Label"]).copy()

df["URL"] = df["URL"].astype(str).str.strip()

df = df[df["URL"] != ""]

if not set(df["Label"].unique()).issubset({0, 1}):
    raise ValueError(
        "Unexpected label values. Expected 0 and 1."
    )

# Dataset mapping:
# Label 1 = Legitimate
# Label 0 = Phishing
#
# Application mapping:
# 0 = Legitimate
# 1 = Fraud / Phishing

y = (df["Label"] == 0).astype(int)

urls = df["URL"].tolist()

print("\nLabel distribution:")
print("Legitimate:", (y == 0).sum())
print("Phishing  :", (y == 1).sum())


# =========================================================
# CREATE REGISTRABLE DOMAIN GROUPS
# =========================================================

print("\nExtracting registrable domains...")

groups = df["URL"].apply(get_registrable_domain)

if (groups == "").any():
    raise ValueError(
        "Some URLs have invalid or empty registrable domains."
    )

print("Unique registrable domains:", groups.nunique())

print("\nExample domain grouping:")

for url in [
    "https://google.com",
    "https://accounts.google.com",
    "https://www.google.com",
    "https://mail.example.co.uk",
    "https://www.example.co.uk",
]:
    print(
        f"{url:40s} -> {get_registrable_domain(url)}"
    )


# =========================================================
# EXTRACT FEATURES
# =========================================================

print("\nExtracting URL features...")

X = extract_url_features_batch_v2(urls)

print("Samples:", len(X))
print("Features per URL:", len(X[0]))


# =========================================================
# DOMAIN-GROUPED TRAIN / TEST SPLIT
# =========================================================

print("\nCreating registrable-domain grouped split...")

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=42
)

train_indices, test_indices = next(
    splitter.split(X, y, groups=groups)
)

X_train = [X[i] for i in train_indices]
X_test = [X[i] for i in test_indices]

y_train = y.iloc[train_indices]
y_test = y.iloc[test_indices]

train_groups = set(groups.iloc[train_indices])
test_groups = set(groups.iloc[test_indices])

# Verify no registrable domain appears in both sets.
assert train_groups.isdisjoint(test_groups)

print("Training samples:", len(X_train))
print("Testing samples :", len(X_test))
print("Training domains:", len(train_groups))
print("Testing domains :", len(test_groups))

print("\nTraining label distribution:")
print(y_train.value_counts())

print("\nTesting label distribution:")
print(y_test.value_counts())

if y_train.nunique() < 2 or y_test.nunique() < 2:
    raise ValueError(
        "The grouped split does not contain both classes. "
        "Review dataset labels and grouping."
    )


# =========================================================
# TRAIN RANDOM FOREST
# =========================================================

print("\nTraining Random Forest candidate model...")

model = RandomForestClassifier(
    n_estimators=300,
    random_state=42,
    class_weight="balanced",
    n_jobs=-1
)

model.fit(X_train, y_train)

print("Training completed.")


# =========================================================
# PREDICTIONS
# =========================================================

y_pred = model.predict(X_test)

fraud_class_index = list(model.classes_).index(1)

y_probability = model.predict_proba(X_test)[
    :, fraud_class_index
]


# =========================================================
# EVALUATION
# =========================================================

accuracy = accuracy_score(y_test, y_pred)

precision = precision_score(
    y_test, y_pred, zero_division=0
)

recall = recall_score(
    y_test, y_pred, zero_division=0
)

f1 = f1_score(
    y_test, y_pred, zero_division=0
)

roc_auc = roc_auc_score(
    y_test, y_probability
)


# =========================================================
# DISPLAY RESULTS
# =========================================================

print("\n" + "=" * 55)
print("REGISTRABLE-DOMAIN GROUPED URL MODEL EVALUATION")
print("=" * 55)

print(f"Accuracy  : {accuracy:.4f}")
print(f"Precision : {precision:.4f}")
print(f"Recall    : {recall:.4f}")
print(f"F1 Score  : {f1:.4f}")
print(f"ROC-AUC   : {roc_auc:.4f}")


# =========================================================
# CLASSIFICATION REPORT
# =========================================================

print("\nCLASSIFICATION REPORT")

print(
    classification_report(
        y_test,
        y_pred,
        labels=[0, 1],
        target_names=["Legitimate", "Phishing"],
        zero_division=0
    )
)


# =========================================================
# CONFUSION MATRIX
# =========================================================

print("CONFUSION MATRIX")

cm = confusion_matrix(
    y_test,
    y_pred,
    labels=[0, 1]
)

print(cm)


# =========================================================
# SAVE CANDIDATE MODEL ONLY
# =========================================================

MODEL_PATH.parent.mkdir(
    parents=True,
    exist_ok=True
)

joblib.dump(model, MODEL_PATH)

print("\nCandidate model saved:")
print(MODEL_PATH)

print("\nExisting url_model.joblib was NOT modified.")
