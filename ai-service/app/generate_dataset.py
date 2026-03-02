"""
CyberGuard AI — Sample Fraud Transaction Dataset Generator
Generates synthetic transaction data for ML model training
"""
import csv
import random
import os

def generate_dataset(filename='sample_fraud_dataset.csv', n_samples=10000):
    """Generate a synthetic fraud dataset for training."""
    random.seed(42)

    locations = ['New York', 'London', 'Tokyo', 'Mumbai', 'Sydney', 'Berlin',
                 'Unknown', 'VPN', 'Tor Network', 'São Paulo', 'Dubai', 'Singapore']
    devices = ['iPhone 15', 'Samsung S24', 'Chrome Browser', 'Firefox', 'Unknown Device',
               'iPad Pro', 'MacBook', 'Windows PC', 'Android Phone', 'Linux Server']
    tx_types = ['purchase', 'transfer', 'withdrawal', 'deposit', 'payment']

    rows = []
    for i in range(n_samples):
        # ~15% fraud rate
        is_fraud = random.random() < 0.15

        if is_fraud:
            amount = random.uniform(1000, 50000)
            tx_type = random.choice(['withdrawal', 'transfer', 'purchase'])
            location = random.choice(['Unknown', 'VPN', 'Tor Network', locations[random.randint(0, 5)]])
            device = random.choice(['Unknown Device', devices[random.randint(0, 4)]])
            hour = random.choice([0, 1, 2, 3, 4, 23, 22, random.randint(0, 23)])
            tx_frequency = random.randint(5, 50)  # high frequency
            amount_deviation = random.uniform(2.0, 10.0)  # high deviation from normal
        else:
            amount = random.uniform(5, 5000)
            tx_type = random.choice(tx_types)
            location = random.choice(locations[:6])
            device = random.choice(devices[:4])
            hour = random.randint(6, 22)
            tx_frequency = random.randint(1, 5)
            amount_deviation = random.uniform(0.1, 1.5)

        rows.append({
            'amount': round(amount, 2),
            'transaction_type': tx_type,
            'location': location,
            'device_info': device,
            'hour_of_day': hour,
            'day_of_week': random.randint(0, 6),
            'tx_frequency': tx_frequency,
            'amount_deviation': round(amount_deviation, 3),
            'is_new_device': 1 if (is_fraud and random.random() < 0.6) else (1 if random.random() < 0.1 else 0),
            'is_new_location': 1 if (is_fraud and random.random() < 0.5) else (1 if random.random() < 0.08 else 0),
            'distance_from_last': round(random.uniform(500, 10000) if is_fraud else random.uniform(0, 100), 1),
            'is_fraud': 1 if is_fraud else 0,
        })

    # Write CSV
    filepath = os.path.join(os.path.dirname(__file__), 'data', filename)
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

    print(f"✅ Generated {n_samples} samples → {filepath}")
    print(f"   Fraud: {sum(1 for r in rows if r['is_fraud'])} ({sum(1 for r in rows if r['is_fraud'])/n_samples*100:.1f}%)")
    return filepath

if __name__ == '__main__':
    generate_dataset()
