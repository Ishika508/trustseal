# TrustSeal 🛡️

**AI-powered grocery product verification app** — scan barcodes, extract ingredients via OCR, detect expiry dates, verify FSSAI codes, and get personalized health scores based on your profile.

---

## Features

- 📷 **Camera Barcode Scanning** (no barcode needed — camera + OCR)
- 🔍 **OCR Ingredient Extraction** (EasyOCR + Tesseract)
- 🏥 **Personalized Health Scores** based on diabetes, BP, allergies, etc.
- 🍎 **Fruit/Vegetable Freshness Detection** (OpenCV)
- 📊 **Trust Score /100** with fake/suspicious product detection
- 🗂️ **Scan History** with analytics
- 🌙 **Light/Dark Mode**
- 📱 **Mobile-First PWA**

---

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- Tesseract OCR installed on system

**Install Tesseract:**
```bash
# Ubuntu/Debian
sudo apt-get install tesseract-ocr

# macOS
brew install tesseract

# Windows: Download installer from https://github.com/UB-Mannheim/tesseract/wiki
```

---

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
cp ../.env.example .env
# Edit .env with your values
python main.py
```

Backend runs at: `http://localhost:8000`

API Docs: `http://localhost:8000/docs`

---

### 2. Frontend Setup

```bash
cd frontend
npm install
cp ../.env.example .env.local
# Edit .env.local with your values
npm run dev
```

Frontend runs at: `http://localhost:3000`

---

## Environment Variables

See `.env.example` for all required variables.

Key variables:
- `NEXT_PUBLIC_API_URL` — Backend API URL
- `DATABASE_URL` — SQLite/PostgreSQL connection string
- `SECRET_KEY` — JWT secret for auth
- `OPEN_FOOD_FACTS_URL` — Product database API

---

## Project Structure

```
trustseal/
├── frontend/                 # Next.js 14 App Router
│   ├── src/
│   │   ├── app/              # Pages
│   │   │   ├── onboarding/   # Health profile setup
│   │   │   ├── scan/         # Camera scanner
│   │   │   ├── dashboard/    # Product results
│   │   │   ├── history/      # Scan history
│   │   │   └── product/[id]/ # Product detail
│   │   ├── components/       # Reusable components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── lib/              # Utilities, API client
│   │   └── types/            # TypeScript types
│   └── public/               # Static assets
│
├── backend/                  # FastAPI
│   ├── main.py               # Entry point
│   ├── database.py           # DB setup
│   ├── models/               # SQLAlchemy models
│   ├── routers/              # API routes
│   ├── services/             # Business logic
│   ├── ocr/                  # OCR pipeline
│   └── utils/                # Helpers
│
├── .env.example
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/scan/barcode` | Scan barcode from image |
| POST | `/api/scan/ocr` | Extract text from product image |
| POST | `/api/scan/full` | Full product analysis |
| GET | `/api/products/{id}` | Get product details |
| POST | `/api/health-profile` | Save user health profile |
| GET | `/api/history` | Get scan history |
| POST | `/api/freshness` | Fruit/vegetable analysis |

---

## Deployment

### Docker (Recommended)

```bash
docker-compose up --build
```

### Manual

**Frontend (Vercel):**
```bash
cd frontend
npm run build
npx vercel deploy
```

**Backend (Railway/Render):**
```bash
cd backend
# Set environment variables in platform dashboard
# Deploy as Python web service with: python main.py
```

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 14, React 18, Tailwind CSS, Framer Motion |
| Backend | FastAPI, SQLAlchemy, Pydantic |
| OCR | EasyOCR, Tesseract, OpenCV |
| Barcode | pyzbar, python-barcode |
| Database | SQLite (dev), PostgreSQL (prod) |
| Auth | JWT tokens |

---

## Contributing

PRs welcome! Please open an issue first.

## License

MIT
