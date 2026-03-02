"""
CyberGuard AI — ML Model Training Pipeline
Trains and compares multiple models for fraud detection
"""
import os
import pickle
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, classification_report

# Try to import XGBoost; fall back if unavailable
try:
    from xgboost import XGBClassifier
    HAS_XGB = True
except ImportError:
    HAS_XGB = False
    print("⚠️ XGBoost not installed — skipping XGBoost model")

BASE_DIR = os.path.dirname(__file__)
DATA_PATH = os.path.join(BASE_DIR, 'data', 'sample_fraud_dataset.csv')
MODEL_DIR = os.path.join(BASE_DIR, 'models')


def load_and_preprocess():
    """Load dataset and preprocess features."""
    # Generate dataset if not exists
    if not os.path.exists(DATA_PATH):
        from generate_dataset import generate_dataset
        generate_dataset()

    df = pd.read_csv(DATA_PATH)
    print(f"\n📊 Dataset: {len(df)} samples, Fraud rate: {df['is_fraud'].mean()*100:.1f}%\n")

    # Encode categorical features
    le_type = LabelEncoder()
    le_location = LabelEncoder()
    le_device = LabelEncoder()

    df['transaction_type_enc'] = le_type.fit_transform(df['transaction_type'])
    df['location_enc'] = le_location.fit_transform(df['location'])
    df['device_info_enc'] = le_device.fit_transform(df['device_info'])

    # Feature columns
    feature_cols = [
        'amount', 'transaction_type_enc', 'location_enc', 'device_info_enc',
        'hour_of_day', 'day_of_week', 'tx_frequency', 'amount_deviation',
        'is_new_device', 'is_new_location', 'distance_from_last'
    ]

    X = df[feature_cols].values
    y = df['is_fraud'].values

    # Scale numerical features
    scaler = StandardScaler()
    X = scaler.fit_transform(X)

    return X, y, scaler, le_type, le_location, le_device, feature_cols


def train_models(X, y):
    """Train multiple models and compare performance."""
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    models = {
        'Logistic Regression': LogisticRegression(max_iter=1000, random_state=42),
        'Random Forest': RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42),
    }
    if HAS_XGB:
        models['XGBoost'] = XGBClassifier(n_estimators=100, max_depth=6, learning_rate=0.1,
                                           use_label_encoder=False, eval_metric='logloss', random_state=42)

    results = {}
    best_model = None
    best_f1 = 0

    for name, model in models.items():
        print(f"Training {name}...")
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)

        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred, zero_division=0)
        rec = recall_score(y_test, y_pred, zero_division=0)
        f1 = f1_score(y_test, y_pred, zero_division=0)

        results[name] = {'accuracy': acc, 'precision': prec, 'recall': rec, 'f1': f1}
        print(f"  ✅ {name}: Acc={acc:.4f}, Prec={prec:.4f}, Rec={rec:.4f}, F1={f1:.4f}")

        if f1 > best_f1:
            best_f1 = f1
            best_model = (name, model)

    print(f"\n🏆 Best Model: {best_model[0]} (F1={best_f1:.4f})")
    print(f"\n{classification_report(y_test, best_model[1].predict(X_test), target_names=['Normal', 'Fraud'])}")

    return best_model, results


def train_isolation_forest(X):
    """Train Isolation Forest for anomaly detection."""
    print("Training Isolation Forest...")
    iso_forest = IsolationForest(contamination=0.15, random_state=42, n_estimators=100)
    iso_forest.fit(X)
    print("  ✅ Isolation Forest trained")
    return iso_forest


def save_models(best_model, iso_forest, scaler, le_type, le_location, le_device, feature_cols):
    """Save all trained models and preprocessors."""
    os.makedirs(MODEL_DIR, exist_ok=True)

    artifacts = {
        'fraud_model.pkl': best_model[1],
        'isolation_forest.pkl': iso_forest,
        'scaler.pkl': scaler,
        'le_type.pkl': le_type,
        'le_location.pkl': le_location,
        'le_device.pkl': le_device,
        'feature_cols.pkl': feature_cols,
        'model_info.pkl': {'name': best_model[0], 'features': feature_cols},
    }

    for fname, obj in artifacts.items():
        path = os.path.join(MODEL_DIR, fname)
        with open(path, 'wb') as f:
            pickle.dump(obj, f)
        print(f"  💾 Saved {fname}")

    print(f"\n✅ All models saved to {MODEL_DIR}/\n")


def main():
    """Full training pipeline."""
    print("=" * 60)
    print("  CyberGuard AI — Model Training Pipeline")
    print("=" * 60)

    X, y, scaler, le_type, le_location, le_device, feature_cols = load_and_preprocess()
    best_model, results = train_models(X, y)
    iso_forest = train_isolation_forest(X)
    save_models(best_model, iso_forest, scaler, le_type, le_location, le_device, feature_cols)

    return results


if __name__ == '__main__':
    main()
