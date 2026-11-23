import re
import html
import pandas as pd
from pathlib import Path

DATA = Path("../data")
EXTERNAL = DATA / "external"
OUTPUT = DATA / "email_training_prepared.csv"

records = []

def clean_text(value):
    if pd.isna(value):
        return ""

    text = html.unescape(str(value))
    text = re.sub(r"(?is)<script.*?</script>", " ", text)
    text = re.sub(r"(?is)<style.*?</style>", " ", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()

    return text[:15000]

def add_records(df, source, label, subject_col="subject",
                body_col="body", message_col=None):

    for _, row in df.iterrows():
        if message_col:
            message = clean_text(row.get(message_col, ""))
        else:
            subject = clean_text(row.get(subject_col, ""))
            body = clean_text(row.get(body_col, ""))
            message = f"{subject}. {body}".strip(". ")

        if len(message) < 15:
            continue

        records.append({
            "message": message,
            "label": label,
            "source": source
        })

def load_csv(filename):
    path = EXTERNAL / filename
    return pd.read_csv(path, encoding="latin1", low_memory=False)

# 1. Confirmed-as-labelled phishing/fraud sources
df = load_csv("Nazario.csv")
add_records(df[df["label"] == 1], "Nazario", 1)

df = load_csv("Nigerian_Fraud.csv")
add_records(df[df["label"] == 1], "Nigerian_Fraud", 1)

# 2. Legitimate examples from mixed datasets
for filename, source in [
    ("Enron.csv", "Enron"),
    ("Ling.csv", "Ling"),
    ("SpamAssasin.csv", "SpamAssassin"),
    ("CEAS_08.csv", "CEAS"),
    ("Nazario_5.csv", "Nazario_5"),
    ("Nigerian_5.csv", "Nigerian_5")
]:
    df = load_csv(filename)
    add_records(df[df["label"] == 0], source, 0)

# 3. Existing SMS/scam dataset
old = pd.read_csv(DATA / "financial_scams.csv", encoding="utf-8-sig")

for _, row in old.iterrows():
    label = str(row["label"]).strip().lower()

    if label not in ("scam", "ham"):
        continue

    add_records(
        pd.DataFrame([row]),
        "financial_scams",
        1 if label == "scam" else 0,
        message_col="message"
    )

# 4. Create combined dataset
df = pd.DataFrame(records)

print("\nBEFORE DEDUPLICATION:", len(df))

df["normalized"] = (
    df["message"]
    .str.lower()
    .str.replace(r"\s+", " ", regex=True)
    .str.strip()
)

before = len(df)
df = df.drop_duplicates(subset=["normalized"]).copy()

print("DUPLICATES REMOVED:", before - len(df))

# 5. Keep a reasonable class balance
fraud = df[df["label"] == 1].copy()
legitimate = df[df["label"] == 0].copy()

print("\nUNBALANCED CLASS COUNTS:")
print("Fraud:", len(fraud))
print("Legitimate:", len(legitimate))

if len(fraud) == 0 or len(legitimate) == 0:
    raise ValueError("One class is empty. Do not train.")

max_legitimate = min(len(legitimate), len(fraud) * 3)

if len(legitimate) > max_legitimate:
    legitimate = legitimate.sample(
        n=max_legitimate,
        random_state=42
    )

prepared = pd.concat([fraud, legitimate], ignore_index=True)
prepared = prepared.sample(frac=1, random_state=42).reset_index(drop=True)

prepared = prepared[["message", "label", "source"]]
prepared.to_csv(OUTPUT, index=False)

print("\nFINAL DATASET:", OUTPUT)
print("TOTAL MESSAGES:", len(prepared))

print("\nFINAL LABEL DISTRIBUTION:")
print(prepared["label"].value_counts().rename({
    0: "Legitimate",
    1: "Fraud"
}))

print("\nSOURCE DISTRIBUTION:")
print(pd.crosstab(prepared["source"], prepared["label"]))

print("\nDATASET PREPARATION COMPLETE.")
