# Online Fraud Detection System — Email / SMS / Calls

Architecture:
React + Vite -> Spring Boot -> FastAPI ML service -> scikit-learn models

Detection:
- Email: subject + body -> TF-IDF + Logistic Regression; URLs -> URL model
- SMS: message -> TF-IDF + Logistic Regression; URLs -> URL model
- Calls: transcript -> same text model + optional call metadata
- Final result: risk score 0–100 and Legitimate / Suspicious / Fraud

Important:
- The supplied project guide supports TF-IDF + Logistic Regression for text and Random Forest/XGBoost for URL features.
- Your Financial scams dataset has label/message and can train the text model.
- Your supplied PhishingEmailData.csv has no verified target label, so it is not used as supervised training data until labels are added.
- A properly labelled URL dataset and labelled call-transcript dataset are required for production-quality URL/call-specific models.
- The URL training script below includes a tiny development seed dataset only so the complete pipeline can run. Replace it with a real labelled URL dataset before reporting model performance.

## Folder structure

online-fraud-detection-system/
  backend/       Spring Boot API
  ml-service/    FastAPI + ML
  frontend/      React/Vite
  data/          datasets
  models/        generated .joblib models

## Prerequisites

- Java 17+
- Maven 3.9+
- Python 3.10+
- Node.js 20+
- npm

## 1. Train ML models

cd ml-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

Put your Financial scams CSV in data/financial_scams.csv with columns:
label,message

Then:
python train_text_model.py
python train_url_model.py

If no Financial scams CSV is present, train_text_model.py creates a small development model. Do not use that model for final evaluation.

## 2. Start ML service

cd ml-service
source .venv/bin/activate
uvicorn app:app --reload --port 8000

Test:
http://localhost:8000/health

## 3. Start Spring Boot

cd backend
mvn spring-boot:run

API:
http://localhost:8080

## 4. Start React

cd frontend
npm install
npm run dev

Frontend:
http://localhost:5173

## API examples

POST /api/fraud/sms
{
  "message": "Your bank account is blocked. Verify now at http://example.xyz"
}

POST /api/fraud/email
{
  "subject": "Urgent account verification",
  "body": "Your account is blocked. Verify now at http://example.xyz",
  "senderEmail": "support@example.xyz"
}

POST /api/fraud/call
{
  "transcript": "Your bank account will be blocked. Tell me your OTP.",
  "phoneNumber": "+919876543210",
  "durationSeconds": 180,
  "direction": "INCOMING"
}

Risk:
- With URL: initial 60% text + 40% URL.
- Without URL: text risk alone.
- Thresholds: 0–30 Legitimate, 31–70 Suspicious, 71–100 Fraud.
Tune these on validation data before claiming final performance.
