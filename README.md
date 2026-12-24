# ScamShield — AI-Powered Online Fraud Detection System


## 🛠️ Technologies & Languages

![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

### Frameworks, Databases & Tools

![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)


**An intelligent fraud detection platform for identifying suspicious SMS messages, emails, malicious URLs, and scam calls using machine learning and hybrid risk analysis.**

ScamShield combines a React frontend, Spring Boot backend, and FastAPI-based machine learning service to analyze potential fraud and provide risk scores with clear classifications.

## 1. System Architecture

```mermaid
flowchart TB
    USER(["User"])

    subgraph FRONTEND["Presentation Layer — React 19 + Vite"]
        UI["ScamShield Dashboard"]
        SMS["SMS / Text Analysis"]
        EMAIL["Email Analysis"]
        URL["URL Analysis"]
        GMAIL_UI["Gmail Security"]
        CALL_UI["Live Call Monitoring"]
        HISTORY_UI["Fraud History"]
    end

    subgraph BACKEND["Application Layer — Spring Boot 3.4.1"]
        API["REST API Controllers"]
        FRAUD["Fraud Analysis"]
        GMAIL["Gmail OAuth & Monitoring"]
        WS["WebSocket Signaling Handler"]
        HISTORY["Fraud History Service"]
        JPA["Spring Data JPA"]
    end

    subgraph ML["AI / ML Layer — FastAPI"]
        MLAPI["Prediction API"]
        TEXT["Text Classification"]
        URLENGINE["Hybrid URL Detection"]
        RISK["Hybrid Risk Engine"]
        WHISPER["Faster-Whisper Transcription"]
    end

    subgraph EXTERNAL["External Services"]
        GAPI["Google Gmail API"]
        RTC["WebRTC Peer Connection"]
    end

    subgraph DATA["Storage Layer"]
        DB[("MySQL — scamshield_db")]
        MODELS[("Trained Model Artifacts")]
    end

    USER --> UI
    UI --> SMS
    UI --> EMAIL
    UI --> URL
    UI --> GMAIL_UI
    UI --> CALL_UI
    UI --> HISTORY_UI

    SMS --> API
    EMAIL --> API
    URL --> API
    HISTORY_UI --> API

    API --> FRAUD
    FRAUD --> MLAPI
    MLAPI --> TEXT
    MLAPI --> URLENGINE
    TEXT --> RISK
    URLENGINE --> RISK
    RISK --> FRAUD
    MODELS -.-> TEXT

    GMAIL_UI --> GMAIL
    GMAIL <--> GAPI
    GMAIL --> FRAUD

    CALL_UI <--> WS
    CALL_UI <--> RTC
    CALL_UI --> WHISPER
    WHISPER --> CALL_UI
    CALL_UI --> API

    FRAUD --> HISTORY
    HISTORY --> JPA
    GMAIL --> JPA
    FRAUD --> JPA
    JPA <--> DB

    API --> UI
```

### Architecture Overview

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation | React 19, Vite | Dashboard and user interaction |
| Backend | Spring Boot 3.4.1 | REST APIs, business logic and integration |
| Machine Learning | FastAPI, scikit-learn | Text prediction and URL risk analysis |
| Speech Processing | Faster-Whisper | Call audio transcription |
| Real-time Communication | WebRTC, WebSocket | Live call communication and signaling |
| Database | MySQL, Spring Data JPA | Fraud history and Gmail records |
| External Integration | Google Gmail API | Read-only email monitoring |

## 2. Key Features

### SMS Fraud Detection
- Analyze suspicious SMS and text messages.
- Detect scam-related language and suspicious requests.
- Identify URLs embedded in messages.
- Generate risk scores and classifications.

### Email Fraud Detection
- Analyze email subjects and message bodies.
- Detect phishing patterns and suspicious URLs.
- Evaluate potentially fraudulent messages.

### URL Threat Detection
- Analyze URLs using hybrid URL detection.
- Identify suspicious URL patterns and indicators.
- Combine URL risk with message risk when applicable.

### Gmail Integration
- Google OAuth 2.0 authentication.
- Read-only Gmail access.
- Manual inbox scanning.
- Automatic monitoring with configurable polling.
- Fraud analysis of scanned emails.

### Live Call Monitoring
- Browser-based live call monitoring.
- WebRTC-based audio communication.
- WebSocket signaling.
- Speech-to-text transcription using Faster-Whisper.
- Analyze call transcripts for potential scam indicators.
- Save completed call analysis to fraud history.

### Fraud History
- Store previous fraud-analysis results.
- View historical records.
- Retrieve individual analysis records.
- Delete saved history.

## 3. Fraud Detection Workflow

1. User submits an SMS, email, URL or call transcript.
2. React sends the request to the Spring Boot backend.
3. Spring Boot communicates with the FastAPI prediction service.
4. Text and URL detection engines evaluate available input.
5. The hybrid risk engine calculates the final risk score.
6. The backend stores the analysis result in MySQL.
7. The frontend displays the risk score and classification.

## 4. Risk Classification

| Risk Score | Classification |
|---|---|
| 0–30 | Legitimate |
| 31–70 | Suspicious |
| 71–100 | Fraud |

**Risk calculation:**
- When a URL is present: initial combined risk uses 60% message risk and 40% URL risk.
- When no URL is present: message risk is used independently.
- Additional hybrid rules may adjust the final assessment.

These thresholds are application-level rules and should be validated against representative labelled datasets before production deployment.

## 5. Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, Vite 6, JavaScript, CSS |
| Backend | Java, Spring Boot 3.4.1, Maven |
| API | REST, WebSocket |
| Machine Learning API | Python, FastAPI, Uvicorn |
| ML Libraries | scikit-learn, XGBoost, NumPy, Pandas |
| Text Processing | TF-IDF, Logistic Regression |
| URL Detection | Hybrid URL detection, feature-based analysis |
| Speech Recognition | Faster-Whisper, PyAV |
| Real-time Calls | WebRTC |
| Database | MySQL, Hibernate, Spring Data JPA |
| External Integration | Google Gmail API, OAuth 2.0 |

## 6. Project Structure

```text
online-fraud-detection-system/
│
├── backend/
│   ├── src/main/java/com/fraud/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── dto/
│   │   ├── entity/
│   │   ├── gmail/
│   │   ├── repository/
│   │   └── service/
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   │   ├── main.jsx
│   │   └── style.css
│   ├── package.json
│   └── vite.config.js
│
├── ml-service/
│   ├── app.py
│   ├── risk_engine.py
│   ├── hybrid_url_detection.py
│   ├── trusted_domains.py
│   ├── url_features.py
│   ├── url_features_v2.py
│   ├── train_text_model.py
│   ├── train_url_model.py
│   ├── train_text_candidates.py
│   ├── evaluate_risk_challenge.py
│   ├── evaluate_three_levels.py
│   ├── compare_text_models.py
│   └── requirements.txt
│
├── data/
├── models/
├── .gitignore
└── README.md
```

## 7. Prerequisites

Install the following before running the project:

- Java 17 or later
- Maven
- Python 3.10 or later
- Node.js 20 or later
- npm
- MySQL Server
- Git

## 8. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/martand0007/online-fraud-detection-system.git

cd online-fraud-detection-system
```

### Step 2: Configure MySQL

Create the database:

```sql
CREATE DATABASE scamshield_db;
```

Configure database credentials using environment variables:

```bash
export DB_USERNAME="your_mysql_username"
export DB_PASSWORD="your_mysql_password"
```

The backend uses Spring Data JPA and Hibernate for database operations.

### Step 3: Configure Gmail OAuth

Create Google OAuth credentials in Google Cloud Console and enable the Gmail API.

Configure these environment variables:

```bash
export GOOGLE_CLIENT_ID="your_google_client_id"
export GOOGLE_CLIENT_SECRET="your_google_client_secret"
```

Configure the following OAuth redirect URI:

```text
http://localhost:8080/api/gmail/oauth2/callback
```

The application requests read-only Gmail access. OAuth credentials and generated token files must remain private.

### Step 4: Set Up the Machine Learning Service

```bash
cd ml-service

python3 -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt
```

The project uses trained model artifacts and training scripts.

If using the Financial Scams dataset, prepare the labelled CSV with the expected `label` and `message` columns and place it at the path expected by the training script.

Train the models using:

```bash
python train_text_model.py

python train_url_model.py
```

**Dataset and model limitations:**
- A small development dataset fallback is available in the text training pipeline; it is not suitable for final model evaluation.
- The supplied `PhishingEmailData.csv` does not have a verified target label and should not be treated as supervised training data without proper labelling.
- The URL training pipeline includes a small development seed dataset. Replace it with a properly labelled dataset before reporting performance metrics.
- The generated model artifacts are local files and are not included in the Git repository. Generate or provide the required artifacts before running model-dependent functionality.

### Step 5: Start the FastAPI Service

From the `ml-service` directory:

```bash
source .venv/bin/activate

uvicorn app:app --reload --port 8000
```

Service URL:

```text
http://localhost:8000
```

Health endpoint:

```text
http://localhost:8000/health
```

### Step 6: Start the Spring Boot Backend

Open a new terminal:

```bash
cd backend

mvn spring-boot:run
```

Backend URL:

```text
http://localhost:8080
```

### Step 7: Start the React Frontend

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

The Vite configuration uses local HTTPS certificates for browser-based call features. Configure the local certificate and key files required by `vite.config.js`; these files should not be committed to Git.

## 9. Service Ports

| Service | Port |
|---|---:|
| React + Vite | 5173 |
| Spring Boot | 8080 |
| FastAPI ML Service | 8000 |
| MySQL | 3306 |

## 10. API Endpoints

### Fraud Analysis APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/fraud/sms` | Analyze SMS messages |
| POST | `/api/fraud/email` | Analyze email content |
| POST | `/api/fraud/call` | Analyze completed call transcripts |
| POST | `/api/fraud/call/live` | Submit live call analysis |
| POST | `/api/fraud/events` | Submit fraud-related events |
| GET | `/api/fraud/health` | Backend health check |

### Fraud History APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/fraud/history` | Retrieve fraud history |
| GET | `/api/fraud/history/{id}` | Retrieve an individual record |
| DELETE | `/api/fraud/history` | Delete fraud history |

### Gmail APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/gmail/connect` | Start Gmail OAuth |
| GET | `/api/gmail/oauth2/callback` | OAuth callback |
| GET | `/api/gmail/status` | Check Gmail connection |
| GET | `/api/gmail/auto-status` | Check automatic monitoring |
| POST | `/api/gmail/scan` | Trigger email scanning |
| POST | `/api/gmail/disconnect` | Disconnect Gmail |

### Machine Learning APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | ML service health |
| POST | `/predict/text` | Text prediction |
| POST | `/predict/message` | Message risk analysis |
| POST | `/predict/url` | URL risk analysis |
| POST | `/transcribe` | Audio transcription |
| POST | `/debug/request` | Request debugging |
| POST | `/reload` | Reload model resources |

## 11. Example API Requests

### SMS Analysis

```json
{
  "message": "Your bank account is blocked. Verify now at http://example.xyz"
}
```

### Email Analysis

```json
{
  "subject": "Urgent account verification",
  "body": "Your account is blocked. Verify now at http://example.xyz",
  "senderEmail": "support@example.xyz"
}
```

### Call Analysis

```json
{
  "transcript": "Your bank account will be blocked. Tell me your OTP.",
  "phoneNumber": "+919876543210",
  "durationSeconds": 180,
  "direction": "INCOMING"
}
```

## 12. Testing and Validation

Frontend production build:

```bash
cd frontend
npm run build
```

Backend tests:

```bash
cd backend
mvn test
```

ML service health check:

```bash
curl http://localhost:8000/health
```

Backend health check:

```bash
curl http://localhost:8080/api/fraud/health
```

Model performance should be reported only after evaluation on an appropriate held-out labelled dataset.

## 13. Security Considerations

- Google OAuth credentials must be stored outside the repository.
- Gmail access uses read-only authorization.
- Database credentials should be configured through environment variables.
- SSL private keys and certificates must not be committed.
- Local model artifacts, datasets and virtual environments should be excluded from Git.
- Fraud scores are indicators and should not be treated as definitive proof of fraud.

## 14. Future Enhancements

- Improve model performance using larger labelled datasets.
- Add explainable AI for fraud predictions.
- Improve multilingual scam detection.
- Extend real-time call analysis.
- Add advanced threat intelligence and URL reputation sources.
- Introduce authentication and role-based access control.

## 15. Author

**Martand Tripathi**

GitHub: [@martand0007](https://github.com/martand0007)

Project: [Online Fraud Detection System — ScamShield](https://github.com/martand0007/online-fraud-detection-system)

---

**ScamShield — Detecting Digital Fraud Through AI and Intelligent Risk Analysis.**