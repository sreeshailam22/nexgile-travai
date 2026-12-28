# Nexgile-TravAI — AI Travel & Hospitality Management Portal

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/sreeshailam22/nexgile-travai)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/sreeshailam22/nexgile-travai&root-directory=frontend&env=VITE_API_URL&envDescription=Live%20FastAPI%20backend%20URL%20(e.g.%20https://nexgile-travai-api.onrender.com))

A complete, locally hosted, **zero-API-key** enterprise SaaS platform covering every module in the **Nexgile-TravAI Functional Requirements** specification. Built with **React 18 + Vite + Tailwind CSS + Recharts** on the frontend and **Python FastAPI + SQLAlchemy + SQLite (34 relational tables)** on the backend.

> **1-Click Cloud Deploy:** Click **Deploy to Render** above to spin up both the FastAPI backend (`/docs`) and React frontend automatically from [`render.yaml`](./render.yaml). Or click **Deploy with Vercel** for the frontend (`frontend/`) and set `VITE_API_URL` to your deployed backend URL.

---

## Quick Start (Runs on Windows, macOS & Linux)

### Option A — One-Click Launcher
- **Windows:** Double-click `start.bat` (auto-creates venv, installs dependencies, initializes SQLite, starts both servers & opens browser)
- **macOS / Linux:**
  ```bash
  chmod +x start.sh
  ./start.sh
  ```

### Option B — Manual (VS Code / Any Terminal)
```bash
# Terminal 1 — Backend (http://localhost:8000)
cd backend
python3 -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

### Live URLs
- **Frontend Portal:** http://localhost:5173
- **Backend REST API:** http://localhost:8000
- **Interactive Swagger Docs:** http://localhost:8000/docs

---

## Demo Login Credentials (Password for all roles: `demo123`)

On the Login screen you can either type credentials or click any of the **9 Role Cards** for instant one-click access. Each role automatically adapts the sidebar navigation and workspace permissions.

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@nexgile.com` | `demo123` |
| Front Desk | `frontdesk@nexgile.com` | `demo123` |
| Reservations Manager | `reservations@nexgile.com` | `demo123` |
| Revenue Manager | `revenue@nexgile.com` | `demo123` |
| Housekeeping | `housekeeping@nexgile.com` | `demo123` |
| Travel Agent | `agent@nexgile.com` | `demo123` |
| Corporate Travel Manager | `corporate@nexgile.com` | `demo123` |
| Finance Manager | `finance@nexgile.com` | `demo123` |
| Guest / Traveler | `guest@nexgile.com` | `demo123` |

---

## Requirements Coverage Matrix (What Makes This Different)

| Requirement Area | Key Implemented Capabilities (All Persisted to SQLite) |
|---|---|
| **A) Cloud PMS** | Properties CRUD, Rooms & Live Status Board, Digital Keys, Guests CRM (auto-loyalty enrollment), Reservations, 1-click Check-In/Check-Out, Housekeeping auto-dispatch, Maintenance Out-of-Order control, Invoices & Multi-Method Payments/Refunds |
| **B) Revenue Management & Pricing** | Live Occupancy %, ADR, RevPAR, 14-day AI Demand Forecast chart, Dynamic Pricing with min/max guardrails, Competitor Rate comparison, Explainable AI rationale & 1-click `Apply AI` |
| **C) Distribution & Channel Management** | OTA/GDS/Metasearch channel directory (Booking.com, Expedia, Amadeus, Sabre, Google Hotel Ads), allotments, commission tracking, Stop-Sell toggle, Rate Parity alerts & Sync retry |
| **D) Booking & Travel Marketplace** | Searchable packages, flights, car rentals, restaurants, tours, activities & transfers; unified Booking Cart; checkout generating PNR + Voucher + 2% wallet cashback; cancellation with 90% refund |
| **E) AI Guest Experience & Concierge** | Multilingual rule-based AI chatbot (zero paid API keys!), channel selector (Web/WhatsApp/SMS/Email), intent & confidence score logging, automatic staff escalation to Service Requests, Guest Feedback & Sentiment Reviews |
| **F) Mobile Super App & Loyalty** | Digital membership card, points Earn & Redeem into Digital Wallet, tier auto-upgrade (Bronze→Diamond), rewards catalog, referral codes, document vault, saved places & trip itinerary |
| **Enterprise Travel, Analytics & Governance** | Corporate travel accounts & policy caps, expense claims with automated policy compliance & VAT recovery, approval workflow, guest segmentation, LTV, churn risk, proactive AI insights, 5 CSV exports, 60+ language selector, multi-currency live conversion, timezone switcher, 9-role RBAC & timestamped Audit History |

### Why This Stands Out From Generic Mockups
1. **Cross-Module Real Side Effects (True Relational Integrity):**
   - Checking out a guest → marks room `Cleaning`, auto-creates a Housekeeping task, increments guest `total_stays`/`lifetime_value`, and credits loyalty points.
   - Completing a housekeeping task or resolving a maintenance ticket → automatically returns the room to `Available`.
   - Adding a new guest → auto-provisions a Loyalty Account with 250 bonus points.
   - Recording a payment → recalculates invoice `paid_amount`, `balance_due`, and status (`Partial` / `Paid`).
   - Escalating an urgent message in AI Concierge → automatically creates a high-priority Service Request & Notification.
   - Applying an AI dynamic rate → enforces min/max guardrails and writes a timestamped Audit Log entry.
2. **34 Normalized SQLite Tables:** Covers every core data object in the specification (`users`, `roles`, `properties`, `rooms`, `guests`, `reservations`, `payments`, `invoices`, `housekeeping_tasks`, `maintenance_requests`, `room_rates`, `channels`, `bookings`, `travel_packages`, `loyalty_accounts`, `loyalty_transactions`, `expenses`, `corporate_accounts`, `notifications`, `reviews`, `concierge_messages`, `availability`, `inventory`, `suppliers`, `products`, `commissions`, `contracts`, `tasks`, `service_requests`, `offers`, `itineraries`, `messages`, `audit_logs`, `saved_reports`).
3. **Zero Fragile Dependencies:** Pure Python stdlib PBKDF2 password hashing + HMAC-SHA256 tokens (no broken native C builds on newer Python versions), automatic SQLite table creation & seeding on startup, and zero external API keys needed.

---

## Project Structure
```text
nexgile-travai/
├── backend/
│   ├── main.py               # FastAPI app, CORS, auto DB init & seed
│   ├── database.py           # Portable SQLite engine + WAL & FK pragmas
│   ├── models.py             # 34 SQLAlchemy ORM models
│   ├── schemas.py            # Pydantic validation schemas
│   ├── crud.py               # Shared helpers, audit logger & rule-based AI engine
│   ├── security.py           # PBKDF2 hashing & HMAC token auth
│   ├── seed.py               # Realistic demo data seeder
│   ├── requirements.txt
│   └── routers/
│       ├── auth_users.py
│       ├── pms.py
│       ├── analytics.py
│       ├── distribution.py
│       ├── marketplace_loyalty.py
│       └── enterprise_concierge.py
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── .env.example
│   └── src/
│       ├── App.jsx
│       ├── layouts/AppLayout.jsx
│       ├── context/AuthContext.jsx
│       ├── services/api.js
│       ├── utils/localization.js
│       ├── components/UI.jsx
│       └── pages/ (16 complete modules)
├── start.bat                 # Windows 1-click launcher
├── start.sh                  # macOS/Linux 1-click launcher
└── README.md
```

## Troubleshooting
- **Port already in use:** Stop existing processes on `8000` or `5173`, or run `uvicorn main:app --port 8001` and set `VITE_API_URL=http://localhost:8001`.
- **Reset demo data:** Stop backend, delete `backend/nexgile_travai.db`, and restart backend — all 34 tables re-initialize with fresh demo data automatically.
