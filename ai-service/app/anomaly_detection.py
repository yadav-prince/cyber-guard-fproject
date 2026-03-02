"""
CyberGuard AI — Anomaly Detection Module
Uses Isolation Forest to detect unusual transaction behavior
"""
import os
import pickle
import numpy as np

BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, 'models')


class AnomalyDetector:
    """Detects anomalous transactions using Isolation Forest."""

    def __init__(self):
        self.iso_forest = None
        self.scaler = None
        self.loaded = False
        self._load_model()

    def _load_model(self):
        try:
            with open(os.path.join(MODEL_DIR, 'isolation_forest.pkl'), 'rb') as f:
                self.iso_forest = pickle.load(f)
            with open(os.path.join(MODEL_DIR, 'scaler.pkl'), 'rb') as f:
                self.scaler = pickle.load(f)
            self.loaded = True
            print("✅ Anomaly detection model loaded")
        except FileNotFoundError:
            print("⚠️ Isolation Forest not found — using rule-based detection")
            self.loaded = False

    def detect(self, amount, hour=12, tx_freq=1, amount_dev=0.5,
               is_new_device=0, is_new_location=0, distance=10.0,
               location='', device_info=''):
        """
        Detect if a transaction is anomalous.
        Returns: dict with is_anomaly, anomaly_score, anomaly_types
        """
        anomaly_types = []

        # Rule-based behavioral analysis
        if amount > 10000:
            anomaly_types.append('high_value_transaction')
        if is_new_device:
            anomaly_types.append('new_device_detected')
        if is_new_location:
            anomaly_types.append('new_location_detected')
        if distance > 5000:
            anomaly_types.append('sudden_location_change')
        if tx_freq > 10:
            anomaly_types.append('abnormal_transaction_frequency')
        if hour < 5 or hour > 23:
            anomaly_types.append('unusual_time_transaction')
        if amount_dev > 3.0:
            anomaly_types.append('amount_deviation_from_pattern')
        if location and location.lower() in ('vpn', 'tor network', 'unknown'):
            anomaly_types.append('suspicious_location')

        # ML-based anomaly detection
        anomaly_score = 0.0
        if self.loaded:
            features = np.array([[amount, 0, 0, 0, hour, 3, tx_freq,
                                  amount_dev, is_new_device, is_new_location, distance]])
            features_scaled = self.scaler.transform(features)
            # Isolation Forest: -1 = anomaly, 1 = normal
            prediction = self.iso_forest.predict(features_scaled)[0]
            score = self.iso_forest.decision_function(features_scaled)[0]
            anomaly_score = max(0, min(1, 0.5 - score))
            if prediction == -1:
                anomaly_types.append('isolation_forest_anomaly')
        else:
            anomaly_score = min(1.0, len(anomaly_types) * 0.2)

        is_anomaly = len(anomaly_types) > 0

        return {
            'is_anomaly': is_anomaly,
            'anomaly_score': round(anomaly_score, 4),
            'anomaly_types': anomaly_types,
            'total_flags': len(anomaly_types),
            'risk_level': 'high' if len(anomaly_types) >= 3 else ('medium' if len(anomaly_types) >= 1 else 'low'),
        }


# Singleton
anomaly_detector = AnomalyDetector()
