# Nexgile-TravAI — Architecture & Engineering Highlights

## System Overview
```mermaid
flowchart LR
    UI["React 18 + Vite + Tailwind + Recharts\n(16 Modules, 9 Role Dashboards, 60+ Langs)"] -->|Axios REST + Bearer Token| API["FastAPI REST API\n(6 Modular Routers, Pydantic Validation)"]
    API --> ORM["SQLAlchemy 2.x ORM\n(34 Normalized Relational Tables)"]
    ORM --> DB["SQLite Local DB\n(WAL Mode + Foreign Keys + Auto-Seed)"]
    API --> AI["Rule-Based AI Engine\n(Intent NLU, Forecasting, Pricing Guardrails)"]
    API --> EXP["CSV Export & Audit Engine\n(Timestamped Governance Trail)"]
```

## Key Engineering Decisions That Stand Out
1. **True Cross-Module State Machine (Not Isolated CRUD):**
   - **Check-In:** Reservation → `Checked-In`, Room → `Occupied`, mobile Digital Key generated, notification fired, audit log written.
   - **Check-Out:** Reservation → `Checked-Out`, Room → `Cleaning`, Housekeeping turnover task auto-created, Guest `total_stays` & `lifetime_value` incremented, Loyalty points auto-credited & tier recalculated.
   - **Housekeeping / Maintenance Resolution:** Completing a task or resolving an Out-of-Order ticket automatically returns the linked room to `Available`.
   - **AI Escalation:** Urgent complaints detected in AI Concierge automatically spawn a high-priority Service Request and staff alert.
   - **Dynamic Pricing Guardrails:** Overrides validate against `min_rate` / `max_rate` bounds and persist `override_by` + timestamped audit logs.
2. **Zero Fragile External Dependencies:**
   - Pure Python standard-library **PBKDF2-HMAC-SHA256** password hashing and **HMAC-SHA256** signed bearer tokens (compatible across Python 3.10–3.14 on Windows, macOS, and Linux without C-compiler issues).
   - Zero paid LLM keys required — deterministic NLU Concierge and heuristic forecasting engine run offline with explainable confidence scores and rationale.
3. **Enterprise-Ready Data Model (34 Tables):**
   - Core PMS, Financial Ledger, Distribution & OTA, Marketplace & PNR, Guest Experience & AI, Super App & Loyalty, Corporate Travel & VAT, and Governance/Audit logs — all with proper foreign keys, timestamps, and automatic startup seeding.
4. **Production Scaling Path:**
   - Swap `DATABASE_URL` in `backend/database.py` from SQLite to PostgreSQL with zero ORM changes.
   - Plug live Amadeus/Sabre/Booking.com adapters behind the existing `/api/channels` and `/api/marketplace` router contracts.
   - Swap the `concierge_ai_reply()` function in `backend/crud.py` with any LLM provider (Gemini/OpenAI) while keeping the exact same escalation, logging, and confidence governance pipeline.
