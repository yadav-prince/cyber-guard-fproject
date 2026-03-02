"""
CyberGuard AI — Fraud Detection Module
Loads trained model and predicts fraud probability for transactions
"""
import os
import pickle
import numpy as np

BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, 'models')


class FraudDetector:
    """Loads trained ML model and predicts fraud scores."""

    def __init__(self):
        self.model = None
        self.scaler = None
        self.le_type = None
        self.le_location = None
        self.le_device = None
        self.loaded = False
        self._load_models()

    def _load_models(self):
        """Load all saved model artifacts."""
        try:
            self.model = self._load('fraud_model.pkl')
            self.scaler = self._load('scaler.pkl')
            self.le_type = self._load('le_type.pkl')
            self.le_location = self._load('le_location.pkl')
            self.le_device = self._load('le_device.pkl')
            self.loaded = True
            print("✅ Fraud detection models loaded successfully")
        except FileNotFoundError:
            print("⚠️ Models not found — run model_training.py first. Using fallback scoring.")
            self.loaded = False

    def _load(self, filename):
        path = os.path.join(MODEL_DIR, filename)
        with open(path, 'rb') as f:
            return pickle.load(f)

    def _safe_encode(self, encoder, value, default=0):
        """Encode a value using a LabelEncoder, falling back to default for unseen labels."""
        try:
            return encoder.transform([value])[0]
        except (ValueError, KeyError):
            return default

    def predict(self, amount, transaction_type, location, device_info,
                hour=12, day=3, tx_freq=1, amount_dev=0.5,
                is_new_device=0, is_new_location=0, distance=10.0):
        """
        Predict fraud probability for a transaction.
        Returns: dict with fraud_score, risk_level, anomaly_type, recommendation
        """
        if not self.loaded:
            return self._fallback_score(amount, transaction_type, location, device_info)

        # Encode features
        type_enc = self._safe_encode(self.le_type, transaction_type)
        loc_enc = self._safe_encode(self.le_location, location)
        dev_enc = self._safe_encode(self.le_device, device_info)

        features = np.array([[
            amount, type_enc, loc_enc, dev_enc,
            hour, day, tx_freq, amount_dev,
            is_new_device, is_new_location, distance
        ]])

        features_scaled = self.scaler.transform(features)

        # Get probability score
        if hasattr(self.model, 'predict_proba'):
            proba = self.model.predict_proba(features_scaled)[0]
            fraud_score = int(round(proba[1] * 100))
        else:
            pred = self.model.predict(features_scaled)[0]
            fraud_score = 85 if pred == 1 else 15

        fraud_score = max(0, min(99, fraud_score))
        return self._build_result(fraud_score, amount, transaction_type, location)

    def _fallback_score(self, amount, tx_type, location, device):
        """Heuristic fallback when ML models aren't available."""
        score = 0
        if amount > 10000: score += 35
        elif amount > 5000: score += 25
        elif amount > 1000: score += 10
        if tx_type in ('withdrawal', 'transfer'): score += 15
        if location and location.lower() in ('unknown', 'vpn', 'tor network'): score += 20
        if not device or device.lower() == 'unknown device': score += 10
        import random
        score += random.randint(0, 10)
        return self._build_result(min(score, 99), amount, tx_type, location)

    def _build_result(self, fraud_score, amount, tx_type, location):
        """Build standardized result dict."""
        risk_level = 'high' if fraud_score > 70 else ('medium' if fraud_score > 40 else 'low')

        anomaly_type = None
        if fraud_score > 70:
            if amount > 10000: anomaly_type = 'High-value suspicious transaction'
            elif location and location.lower() in ('unknown', 'vpn', 'tor network'): anomaly_type = 'Suspicious location detected'
            else: anomaly_type = 'Unusual transaction pattern'
        elif fraud_score > 40:
            anomaly_type = 'Moderate risk pattern detected'

        recommendations = {
            'high': 'Block transaction immediately. Require identity verification.',
            'medium': 'Flag for manual review. Request additional authentication.',
            'low': 'Transaction appears normal. Continue monitoring.',
        }

        return {
            'fraud_score': fraud_score,
            'risk_level': risk_level,
            'anomaly_type': anomaly_type,
            'recommendation': recommendations[risk_level],
        }


# Singleton instance
detector = FraudDetector()
