# 🔍 TraceAI – Missing Person AI Finder

A full-stack AI-powered missing person identification platform using **DeepFace** face recognition, **FastAPI** backend, **React** frontend, **PostgreSQL** database, and **Google Maps** integration.

---

## 🏗️ Project Structure

```
traceai/
├── backend/               # FastAPI Python backend
│   ├── main.py            # API routes
│   ├── models.py          # Database models
│   ├── database.py        # SQLAlchemy setup
│   ├── schemas.py         # Pydantic schemas
│   ├── face_matcher.py    # DeepFace AI engine
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/              # React + Vite frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.jsx      # Dashboard
│   │   │   ├── Report.jsx    # Report missing person
│   │   │   ├── Scan.jsx      # AI face scan
│   │   │   ├── Cases.jsx     # All cases list
│   │   │   └── MapView.jsx   # Google Maps view
│   │   ├── components/
│   │   │   └── Layout.jsx    # Sidebar + navigation
│   │   ├── utils/api.js      # Axios API calls
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── vite.config.js
│   └── .env.example
│
├── database/
│   └── schema.sql         # PostgreSQL schema
│
├── docker-compose.yml     # One-command deployment
└── README.md
```

---

## ⚡ Quick Start (Local Development)

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Run server
python main.py
# API available at: http://localhost:8000
# Swagger docs at:  http://localhost:8000/docs
```

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env:
#   VITE_API_URL=http://localhost:8000
#   VITE_GOOGLE_MAPS_KEY=your_key_here

# Run dev server
npm run dev
# App available at: http://localhost:3000
```

---

## 🐳 Docker Deployment (Recommended)

```bash
# 1. Clone project
git clone <your-repo-url>
cd traceai

# 2. Set your Google Maps key
export GOOGLE_MAPS_API_KEY=your_key_here

# 3. Start everything
docker-compose up --build

# App:     http://localhost:3000
# API:     http://localhost:8000
# DB:      localhost:5432
```

---

## ☁️ Deploy to Production

### Option A: Railway (Easiest – Free tier available)
```bash
# Install Railway CLI
npm install -g @railway/cli
railway login

# Deploy backend
cd backend
railway up

# Deploy frontend
cd ../frontend
railway up
```

### Option B: Render.com
1. Push code to GitHub
2. Go to render.com → New Web Service
3. Backend: Connect repo → Root dir: `backend` → Start cmd: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Frontend: Connect repo → Root dir: `frontend` → Build: `npm run build` → Publish: `dist`
5. Add PostgreSQL database from Render dashboard
6. Set `DATABASE_URL` env var in backend service

### Option C: VPS (DigitalOcean / AWS EC2)
```bash
# On your server
sudo apt update && sudo apt install docker.io docker-compose -y
git clone <your-repo>
cd traceai
docker-compose up -d
```

---

## 🔑 API Keys Setup

### Google Maps API
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create project → Enable **Maps JavaScript API** + **Geocoding API**
3. Create API key → Add to `frontend/.env` as `VITE_GOOGLE_MAPS_KEY`

### (Optional) Twilio SMS Alerts
1. Sign up at [twilio.com](https://twilio.com)
2. Get Account SID, Auth Token, Phone Number
3. Add to `backend/.env`

---

## 🧠 How Face Matching Works

```
User uploads photo
        ↓
RetinaFace detector finds face
        ↓
Facenet512 model extracts 512-dim embedding
        ↓
Cosine similarity vs all DB embeddings
        ↓
Results ranked by confidence score
        ↓
Threshold: distance < 0.40 = match
```

**Model:** Facenet512 (best accuracy/speed balance)
**Detector:** RetinaFace
**Metric:** Cosine distance
**Threshold:** 0.40 (adjustable in `face_matcher.py`)

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/`      | Health check |
| POST   | `/api/report` | Report missing person + photo |
| POST   | `/api/scan`   | Scan photo against database |
| GET    | `/api/persons` | All missing persons |
| GET    | `/api/persons/{id}` | Single person |
| PATCH  | `/api/persons/{id}/status` | Update found/missing |
| GET    | `/api/stats` | Dashboard statistics |

Full interactive docs: `http://localhost:8000/docs`

---

## 🗄️ Database

- **Development:** SQLite (auto-created, zero config)
- **Production:** PostgreSQL (set `DATABASE_URL` env var)

```
DATABASE_URL=postgresql://user:password@host:5432/traceai
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| AI/Face Recognition | DeepFace + Facenet512 |
| Backend | FastAPI (Python) |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Frontend | React + Vite |
| Styling | Tailwind CSS + Custom CSS |
| Maps | Google Maps JavaScript API |
| Containerization | Docker + Docker Compose |
| ORM | SQLAlchemy |

---

## ⚠️ Important Notes

- This is a **hackathon prototype** — get legal authorization before deploying facial recognition in production
- Face matching requires **clear frontal photos** for best accuracy
- First scan may be slow as DeepFace downloads model weights (~90MB)
- Add more people to the database to test matching — scan works by comparing against stored records
