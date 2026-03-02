# CyberGuard AI — Financial Fraud & Cyber Threat Detection

> AI-Powered production-ready web application for real-time fraud detection and cyber threat monitoring.

## 🛡️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, Tailwind CSS 4, Recharts, Framer Motion |
| Backend | Node.js, Express, Sequelize ORM, JWT Auth |
| AI/ML | Python, FastAPI, scikit-learn, XGBoost, Isolation Forest |
| Database | SQLite (dev) / PostgreSQL (prod) |

## 📁 Project Structure

```
├── frontend/          → React SPA (Vite + Tailwind CSS)
├── backend/           → Node.js REST API (Express + Sequelize)
├── ai-service/        → Python ML microservice (FastAPI)
└── README.md
```

## 🚀 Quick Start

### 1. Backend
```bash
cd backend
npm install
npm start        # → http://localhost:5000
```

### 2. AI Service
```bash
cd ai-service
pip install -r requirements.txt
cd app
python generate_dataset.py        # Generate training data
python model_training.py          # Train ML models
python main.py                    # → http://localhost:8000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev      # → http://localhost:3000
```

## 👤 Roles

| Role | Access |
|------|--------|
| **User** | Submit transactions, view fraud scores, transaction history |
| **Admin** | Analytics dashboard, block users, view alerts |
| **Analyst** | Anomaly patterns, threat heatmap, IP tracking, export reports |

## 🔌 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Register user |
| POST | `/api/auth/login` | — | Login |
| POST | `/api/transaction` | JWT | Create transaction |
| GET | `/api/transactions/:userId` | JWT | Get history |
| POST | `/api/fraud/analyze` | JWT | Run fraud analysis |
| GET | `/api/admin/analytics` | Admin | Dashboard stats |
| PUT | `/api/admin/block-user/:id` | Admin | Block user |
| GET | `/api/admin/alerts` | Admin/Analyst | Fraud alerts |
| GET | `/api/threat/logs` | Admin/Analyst | Threat logs |
| POST | `/api/threat/report` | JWT | Report threat |

## 🤖 AI/ML Models

- **Logistic Regression** — Baseline fraud classifier
- **Random Forest** — Ensemble classification
- **XGBoost** — Gradient boosted trees (best performer)
- **Isolation Forest** — Unsupervised anomaly detection

## 🔐 Security Features

- JWT authentication with role-based access
- bcrypt password hashing (12 rounds)
- Helmet security headers
- CORS configuration
- Rate limiting (200 req/15min, 20 auth/15min)
- Zod input validation
- API response compression
- Winston structured logging

## 🚢 Deployment

| Service | Platform | Command |
|---------|----------|---------|
| Frontend | Vercel | `vercel --prod` |
| Backend | Render | Connect GitHub repo |
| AI Service | Railway | `uvicorn app.main:app` |
| Database | Neon/Supabase | Set `DATABASE_URL` |

## 📝 Environment Variables

### Backend (.env)
```
PORT=5000
JWT_SECRET=your-secret-key
DATABASE_URL=postgresql://...
AI_SERVICE_URL=http://localhost:8000
CORS_ORIGIN=https://your-frontend.vercel.app
```

## 📊 ML Model Metrics

| Model | Accuracy | Precision | Recall | F1 Score |
|-------|----------|-----------|--------|---------|
| Logistic Regression | ~92% | ~88% | ~85% | ~86% |
| Random Forest | ~96% | ~94% | ~91% | ~92% |
| XGBoost | ~97% | ~95% | ~93% | ~94% |

---
Built with ❤️ by CyberGuard AI Team
