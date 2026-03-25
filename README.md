# AntiGravity — Missing Person Finder
> "Finding the Lost, Defying the Impossible"

AI-powered missing person identification system with real-time CCTV scanning, GPS alerts, and Google Maps integration.

---

## 🚀 Quick Setup

### Step 1 — Backend
```bash
cd backend
python -m venv .venv

# Windows
.\.venv\Scripts\activate

# Mac/Linux
source .venv/bin/activate

pip install -r requirements.txt
```

### Step 2 — Configure .env
```
# backend/.env
EMAIL_SENDER=your@gmail.com
EMAIL_PASSWORD=your_gmail_app_password
POLICE_EMAIL=police@gmail.com
```
> Gmail App Password: Google Account → Security → 2FA → App Passwords

### Step 3 — Frontend
```bash
cd frontend
npm install
```

### Step 4 — Google Maps API Key
```
# frontend/.env
VITE_API_URL=http://localhost:8000
VITE_GOOGLE_MAPS_KEY=your_google_maps_api_key
```
> Get key: console.cloud.google.com → Enable Maps JavaScript API

### Step 5 — Run
```bash
# Terminal 1 — Backend
cd backend
uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm run dev
# Opens: http://localhost:3000
```

---

## 📋 Features
- ✅ Report Missing Person (photo + details)
- ✅ AI Face Scan (DeepFace Facenet512)
- ✅ Multi-face Detection (OpenCV)
- ✅ CCTV Auto Scan (every 5 seconds)
- ✅ GPS Location Detection
- ✅ Google Maps with person pins
- ✅ Email Alerts (Police + Family)
- ✅ PDF Report Generation

## 🛠 Tech Stack
- **Frontend:** React 18 + Vite
- **Backend:** FastAPI + Python
- **AI:** DeepFace + Facenet512 + OpenCV
- **Database:** SQLite + SQLAlchemy
- **Maps:** Google Maps JavaScript API
- **Email:** Gmail SMTP
- **PDF:** ReportLab