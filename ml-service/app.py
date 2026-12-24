from pathlib import Path
import re
import joblib
import tempfile
import os

from fastapi import FastAPI, Request, UploadFile, File, HTTPException
from pydantic import BaseModel
from faster_whisper import WhisperModel

from hybrid_url_detection import detect_url
from risk_engine import assess_text_risk


ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "models"

app = FastAPI(title="Fraud Detection ML Service", version="2.1.0")

text_model = None
whisper_model = None


class TextRequest(BaseModel):
    text: str


class MessageRequest(BaseModel):
    text: str


class UrlRequest(BaseModel):
    url: str


def load_models():
    global text_model

    text_path = MODELS / "text_model.joblib"

    if text_path.exists():
        text_model = joblib.load(text_path)


load_models()


def extract_urls(text: str):
    # Supports normal HTTP/HTTPS links and malformed single-slash links.
    pattern = r"https?:/{1,2}[^\s<>\"']+"
    matches = re.findall(pattern, text or "", flags=re.IGNORECASE)

    # Remove common punctuation attached to URLs in sentences.
    return [
        url.rstrip(".,;:!?)\u005d}")
        for url in matches
    ]


def classify_risk(risk: float):
    if risk <= 30:
        return "Legitimate"
    elif risk <= 70:
        return "Suspicious"
    return "Fraud"


def predict_text_risk(text: str):
    if text_model is None:
        raise RuntimeError("Text model missing. Check models/text_model.joblib")

    probabilities = text_model.predict_proba([text])[0]
    fraud_index = list(text_model.classes_).index(1)

    model_probability = float(probabilities[fraud_index])
    model_risk = model_probability * 100

    assessment = assess_text_risk(text, model_risk)

    return {
        "fraudProbability": round(model_probability, 4),
        "modelRisk": round(model_risk, 2),
        "risk": assessment["risk"],
        "classification": assessment["classification"],
        "riskSignals": assessment["signals"]
    }




def get_whisper_model():
    global whisper_model

    if whisper_model is None:
        print("[Whisper] Loading multilingual base model...")
        whisper_model = WhisperModel(
            "base",
            device="cpu",
            compute_type="int8"
        )
        print("[Whisper] Model loaded successfully.")

    return whisper_model


@app.post("/transcribe")
async def transcribe_audio(audio: UploadFile = File(...)):
    audio_bytes = await audio.read()

    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio file")

    suffix = Path(audio.filename or "audio.webm").suffix.lower()

    if suffix not in {".webm", ".wav", ".mp3", ".m4a", ".ogg", ".mp4"}:
        suffix = ".webm"

    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False
        ) as temp_file:
            temp_file.write(audio_bytes)
            temp_path = temp_file.name

        model = get_whisper_model()

        segments, info = model.transcribe(
            temp_path,
            beam_size=1,
            vad_filter=True
        )

        transcript = " ".join(
            segment.text.strip()
            for segment in segments
        ).strip()

        return {
            "transcript": transcript,
            "language": info.language,
            "languageProbability": round(info.language_probability, 3),
            "duration": round(info.duration, 2)
        }

    except Exception as exc:
        print("[Whisper] Transcription error:", str(exc))
        raise HTTPException(
            status_code=500,
            detail="Audio transcription failed"
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "textModel": text_model is not None,
        "urlModel": True,
        "urlDetector": "hybrid_v2",
        "riskEngine": "hybrid_rules_v1"
    }


@app.post("/predict/text")
def predict_text(req: TextRequest):
    return predict_text_risk(req.text)


@app.post("/predict/url")
def predict_url(req: UrlRequest):
    return detect_url(req.url)


@app.post("/debug/request")
async def debug_request(request: Request):
    body = await request.body()

    return {
        "content_type": request.headers.get("content-type"),
        "content_length": request.headers.get("content-length"),
        "transfer_encoding": request.headers.get("transfer-encoding"),
        "body_length": len(body),
        "body": body.decode("utf-8", errors="replace")
    }


@app.post("/predict/message")
def predict_message(req: MessageRequest):
    original_text = req.text or ""

    urls = extract_urls(original_text)

    clean_text = original_text
    for url in urls:
        clean_text = clean_text.replace(url, " ")

    clean_text = clean_text.strip()

    if not clean_text:
        clean_text = original_text

    text_result = predict_text_risk(clean_text)

    message_risk = text_result["risk"]
    url_results = []
    url_risk = None
    final_risk = message_risk

    if urls:
        url_results = [detect_url(url) for url in urls]

        highest_url = max(
            url_results,
            key=lambda result: float(result.get("risk", 0))
        )

        url_risk = float(highest_url.get("risk", 0))

        # Combine adjusted text risk and highest URL risk.
        final_risk = (
            0.6 * message_risk
            + 0.4 * url_risk
        )

        # A URL independently classified as Fraud must not be
        # hidden by legitimate-looking message text.
        if any(
            result.get("classification") == "Fraud"
            for result in url_results
        ):
            final_risk = max(final_risk, 71)

    final_risk = round(final_risk, 2)

    return {
        "message": original_text,
        "detectedUrls": urls,
        "fraudProbability": text_result["fraudProbability"],
        "modelRisk": text_result["modelRisk"],
        "messageRisk": message_risk,
        "riskSignals": text_result["riskSignals"],
        "urlRisk": round(url_risk, 2) if url_risk is not None else None,
        "urlResults": url_results,
        "finalRisk": final_risk,
        "classification": classify_risk(final_risk)
    }


@app.post("/reload")
def reload_models():
    load_models()

    return {
        "status": "reloaded",
        "textModel": text_model is not None,
        "urlModel": True,
        "urlDetector": "hybrid_v2",
        "riskEngine": "hybrid_rules_v1"
    }

