# 🏥 Arogya Sarthi — AI-Powered Medical Diagnosis System

A full-stack MERN web application using deep learning and Google Gemini AI for medical diagnosis.

## Architecture

```
Browser (React 18)
    │
    ▼  port 3000
Node.js / Express (port 5000)
    ├──► MongoDB (port 27017)
    ├──► Google Gemini API (free)
    │    └── Heart, Diabetes, Symptoms + Vision fallback
    └──► Python Flask ML Service (port 5001)
         └── TB / Pneumonia / Malaria .h5 models
```

## Modules

| Module | Input | AI Method | Accuracy |
|--------|-------|-----------|----------|
| TB Detection | Chest X-ray | VGG16 Transfer Learning | ~88–92% |
| Pneumonia Detection | Chest X-ray | ResNet50 Transfer Learning | ~90–95% |
| Malaria Detection | Blood smear | MobileNetV2 Transfer Learning | ~93–97% |
| Heart Disease | Clinical form | Google Gemini 1.5 Flash | AI-based |
| Diabetes Risk | Blood values | Google Gemini 1.5 Flash | AI-based |
| Symptom Checker | Natural language | Google Gemini 1.5 Flash | AI-based |

## Quick Start (Local)

```bash
# 1. Copy and fill in environment variables
cd server && cp .env.example .env
# Edit .env: add GEMINI_API_KEY and MONGO_URI

# 2. Install all dependencies
cd server    && npm install
cd ../client && npm install
cd ../ml-service && pip install -r requirements.txt

# 3. Start services (4 terminals)
mongod                              # Terminal 1
cd server    && npm run dev         # Terminal 2
cd ml-service && python app.py      # Terminal 3
cd client    && npm start           # Terminal 4

# 4. Open http://localhost:3000
```

## Quick Start (Docker)

```bash
# 1. Copy and fill env file
cp docker.env.example .env
# Edit .env: add GEMINI_API_KEY

# 2. Start everything
docker compose up

# 3. Open http://localhost:3000
```

## Get Free Gemini API Key

1. Go to https://aistudio.google.com
2. Sign in with Google account (no credit card)
3. Click **Get API Key** → **Create API Key**
4. Paste into `server/.env` as `GEMINI_API_KEY=...`

## ML Model Training (Optional)

Image modules fall back to Gemini Vision without models — still fully functional.

```
notebooks/train_tb.ipynb        → VGG16,      Shenzhen X-Ray dataset
notebooks/train_pneumonia.ipynb → ResNet50,   Kaggle chest-xray-pneumonia
notebooks/train_malaria.ipynb   → MobileNetV2, NIH cell images
```

1. Open notebook in Google Colab
2. Runtime → Change runtime type → **T4 GPU**
3. Upload `kaggle.json` (from kaggle.com → Account → API Token)
4. Runtime → Run all
5. Download `.h5` file → place in `ml-service/models/`

## Project Structure

```
ai-medical-diagnosis/
├── client/                   React 18 frontend
│   └── src/
│       ├── pages/            Login, Register, Dashboard, Diagnose,
│       │                     History, Profile, DoctorDashboard, Landing
│       └── components/       Navbar, ImageUpload, HeartForm, DiabetesForm,
│                             SymptomChecker, ResultCard
├── server/                   Node.js / Express backend
│   ├── routes/               auth, user, diagnose, history, report, admin
│   ├── controllers/          diagnoseController (Gemini + Flask)
│   ├── models/               User, Diagnosis (Mongoose)
│   ├── middleware/            JWT auth, role-based access
│   └── tests/                Jest + Supertest (34 tests)
├── ml-service/               Python Flask ML service
│   ├── app.py                Serves .h5 models on port 5001
│   ├── models/               Place .h5 files here
│   └── tests/                pytest (26 tests)
├── notebooks/                Google Colab training notebooks
├── tests/                    Integration test dashboard (browser)
├── docker-compose.yml        Full stack Docker deployment
└── README.md
```

## Roles

| Role | Capabilities |
|------|-------------|
| Patient | Diagnose, view own history, download PDF, edit profile |
| Doctor | All patient features + Doctor Dashboard (stats, all patients, all diagnoses) |

## Running Tests

```bash
# All tests
bash tests/run_tests.sh

# Backend only (Jest)
cd server && npm test

# Flask only (pytest)
cd ml-service && pytest tests/ -v

# Browser dashboard (visual)
open tests/integration.html   # requires all services running
```

## Environment Variables

```env
# server/.env
PORT=5000
CLIENT_URL=http://localhost:3000
MONGO_URI=mongodb://localhost:27017/medical_ai
JWT_SECRET=your_long_random_secret_min_32_chars
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=AIzaSy_your_key_here
ML_SERVICE_URL=http://localhost:5001
```
