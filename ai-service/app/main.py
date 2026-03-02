"""
CyberGuard AI — FastAPI Main Application
AI/ML microservice for fraud detection, anomaly detection, and threat monitoring
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import time

from fraud_detection import detector
from anomaly_detection import anomaly_detector
from threat_monitor import threat_monitor

# ===== FastAPI App =====
app = FastAPI(
    title="CyberGuard AI Service",
    description="AI-powered fraud detection and cyber threat monitoring",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ===== Request Models =====
class TransactionRequest(BaseModel):
    amount: float
    transaction_type: str = "purchase"
    location: str = "Unknown"
    device_info: str = "Unknown"
    hour: Optional[int] = 12
    day: Optional[int] = 3
    tx_frequency: Optional[int] = 1
    amount_deviation: Optional[float] = 0.5
    is_new_device: Optional[int] = 0
    is_new_location: Optional[int] = 0
    distance_from_last: Optional[float] = 10.0

class ThreatRequest(BaseModel):
    ip_address: str
    request_type: str = "api"
    endpoint: str = ""


# ===== Endpoints =====

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "service": "CyberGuard AI Service",
        "models_loaded": detector.loaded,
        "anomaly_model_loaded": anomaly_detector.loaded,
        "uptime": time.time(),
    }


@app.post("/analyze")
def analyze_transaction(req: TransactionRequest):
    """
    Analyze a transaction for fraud using ML models.
    Returns fraud_score, risk_level, anomaly_type, recommendation.
    """
    try:
        result = detector.predict(
            amount=req.amount,
            transaction_type=req.transaction_type,
            location=req.location,
            device_info=req.device_info,
            hour=req.hour,
            day=req.day,
            tx_freq=req.tx_frequency,
            amount_dev=req.amount_deviation,
            is_new_device=req.is_new_device,
            is_new_location=req.is_new_location,
            distance=req.distance_from_last,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/anomaly")
def detect_anomaly(req: TransactionRequest):
    """
    Detect anomalies in transaction behavior using Isolation Forest + rules.
    """
    try:
        result = anomaly_detector.detect(
            amount=req.amount,
            hour=req.hour,
            tx_freq=req.tx_frequency,
            amount_dev=req.amount_deviation,
            is_new_device=req.is_new_device,
            is_new_location=req.is_new_location,
            distance=req.distance_from_last,
            location=req.location,
            device_info=req.device_info,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/threat")
def analyze_threat(req: ThreatRequest):
    """
    Analyze a request for cyber threats (brute force, DDoS, etc.).
    """
    try:
        result = threat_monitor.analyze_request(
            ip_address=req.ip_address,
            request_type=req.request_type,
            endpoint=req.endpoint,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/threat/summary")
def threat_summary():
    """Get current threat monitoring summary."""
    return threat_monitor.get_threat_summary()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
