# O-Negative (Rakt Setu) — Master Project Blueprint & Comprehensive Analysis

> **Document Classification**: Master Product, Technical Architecture & Operational Roadmap  
> **System Name**: O-Negative (formerly Rakt Setu)  
> **Mission**: Production-Grade, AI-Driven Emergency Blood Coordination & Clinical Eligibility Infrastructure for India  
> **Core Technologies**: Google Gemini 3.6 Flash, ChromaDB Vector RAG, FastAPI, Next.js 14, Supabase PostgreSQL / SQLite, Twilio  

---

## 1. Executive Summary & Project Identity

### 1.1 What is O-Negative?
**O-Negative** is a clinical-grade, emergency blood coordination platform designed specifically to bridge the fragmented blood banking and voluntary donor ecosystem across India. It combines modern agentic reasoning with strict clinical guardrails to solve the double-sided crisis of emergency blood requests and donor ineligibility.

Unlike static blood bank directories or crowdsourced social media appeals, O-Negative acts as an **autonomous clinical triage coordinator**. When an emergency occurs, it:
1. **Parses complex medical emergencies** and eligibility questions using **Google Gemini 3.6 Flash**.
2. **Retrieves and enforces 34 authoritative clinical guidelines** from the **National Blood Transfusion Council (NBTC)**, **National AIDS Control Organisation (NACO)**, and **WHO** via **ChromaDB Vector RAG**.
3. **Calculates geospatial proximity** to verified government blood banks (via `data.gov.in` and Google Maps Distance Matrix) and registered active donors.
4. **Applies persistent memory heuristics** to rank donors by historical response reliability and response latency rather than naive distance alone.
5. **Dispatches privacy-preserving emergency alerts** with **SHA-256 cryptographic phone hashing** to protect donors from spam and harassment.
6. **Maintains 100% medical explainability** through a transparent 5-step clinical reasoning trail and confidence scoring visible to clinicians and auditors.

### 1.2 The Heritage & Rebranding Context
The project was originally conceived and bootstrapped under the name **Rakt Setu** ("Blood Bridge" in Hindi). As the clinical capabilities evolved into a specialized emergency agent capable of handling rare-group emergencies, load-bearing memory, and clinical triage, the system adopted the project codename **O-Negative** (the universal emergency donor type). In the codebase, both names are present in database fallbacks and configuration variables, coexisting seamlessly.

---

## 2. The Problem Space & The Real-World Crisis in India

```
Current Reality: Panic & Chaos
┌─────────────────────┐      WhatsApp / Twitter       ┌──────────────────────┐
│  Desperate Family   │ ────────────────────────────> │ Unverified Strangers │
│ (Accident / Surgery)│   • Plaintext Phone Exposed   │ • 80% Ineligible     │
└─────────────────────┘   • Prone to Scams & Panic    │ • Unknown Locations  │
                                                      └──────────────────────┘
VS.

O-Negative Reality: Structured, Privacy-Preserving Clinical Coordination
┌─────────────────────┐     FastAPI + Gemini 3.6      ┌──────────────────────┐
│  Caregiver / Doctor │ ────────────────────────────> │ Verified Radar Match │
│ (Natural Language)  │    • NBTC Guideline Enforced  │ • Nearest Banks      │
└─────────────────────┘    • SHA-256 Hashed Contact   │ • Memory-Ranked Donors│
```

### 2.1 The Critical Deficits in Indian Blood Logistics
1. **The eRaktKosh API Void**: While the Indian government maintains eRaktKosh, there is no real-time, low-latency public developer API available for emergency hospital automation and local community coordination.
2. **The "Social Media Panic Post" Epidemic**: When hospitals run dry, families post distress messages on WhatsApp groups, X (Twitter), and Instagram with their personal phone numbers. This leads to:
   - Severe privacy breaches, extortion, and blood black-marketing scams.
   - Flood of calls to donors who are clinically ineligible (e.g., donated 3 weeks ago, took antibiotics yesterday, or got a tattoo 2 months ago).
3. **Inadvertent Transfusion Reaction Risk**: Well-meaning donors often conceal or fail to mention recent medications (such as amoxicillin, ciprofloxacin, or aspirin) or recent infections, endangering immunocompromised or trauma patients.
4. **Donor Fatigue & Ignored Calls**: Voluntary blood donor registries suffer from low response rates because donors are blasted with irrelevant requests outside their geographic area or while they are at work.

---

## 3. End-to-End System Architecture

The system is engineered as a decoupled, multi-layered service architecture:

```mermaid
flowchart TD
    subgraph Client ["Client Layer (Next.js 14 App Router)"]
        UI_Control["Mission Control Header\n(Live Telemetry & Status)"]
        UI_Radar["Operational Radar\n(Bank Distance Cards & Donor Toggles)"]
        UI_Chat["Clinical Reasoning Interface\n(Gemini 3.6 Flash Chat + 5-Step Accordion)"]
        UI_Dispatch["Emergency Dispatcher\n(Sandbox / Live SMS Form)"]
        UI_Audit["Cryptographic Audit Trail\n(SHA-256 Log Table)"]
    end

    subgraph API ["API Gateway Layer (FastAPI :8000)"]
        R_Sys["/api/system/status\n/health"]
        R_Query["/api/query"]
        R_Banks["/api/banks"]
        R_Donors["/api/donors\n/api/donors/toggle"]
        R_Notify["/api/notify\n/api/notifications/audit"]
    end

    subgraph Core ["Clinical Reasoning & Intelligence Engine"]
        Orchestrator["Agent Orchestrator\n(5-Step State Machine)"]
        LLM["Google Gemini 3.6 Flash\n(Clinical Synthesis & Tone)"]
        RAG["ChromaDB Vector Store\n(34 NBTC / NACO Rules)"]
        DataGov["data.gov.in API +\nGoogle Distance Matrix"]
        Memory["Persistent Memory DB\n(Supabase PostgreSQL / SQLite)"]
        Notifier["Privacy-Safe Dispatcher\n(Twilio SMS / SHA-256)"]
    end

    UI_Control --> R_Sys
    UI_Radar --> R_Banks
    UI_Radar --> R_Donors
    UI_Chat --> R_Query
    UI_Dispatch --> R_Notify
    UI_Audit --> R_Notify

    R_Query --> Orchestrator
    Orchestrator --> LLM
    Orchestrator --> RAG
    Orchestrator --> DataGov
    Orchestrator --> Memory
    R_Notify --> Notifier
    Notifier --> Memory
```

### 3.1 The 5-Step Reasoning State Machine
Every clinical interaction through [orchestrator.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/agent/orchestrator.py) executes a deterministic state machine:

| Step | Node Function | Operational Responsibility |
|---|---|---|
| **Step 1** | `parse_request` | Extracts intent (`request_blood` vs `donor_eligibility`), blood group, location, and clinical flags (antibiotics, recent donation, tattoo, pregnancy). |
| **Step 2** | `retrieve_eligibility_rules` | Queries ChromaDB for top-`k` vector-similar guidelines across NBTC, NACO, and WHO protocols. |
| **Step 3** | `query_live_data` | Fetches nearby blood banks via `data.gov.in` and queries active registered donors in the target location. |
| **Step 4** | `rank_candidates` | Re-orders candidate donors using historical response success rate (%) and latency (minutes) stored in memory. |
| **Step 5** | `generate_recommendation` | Prompts **Gemini 3.6 Flash** with structured context and citations, falling back to a deterministic rule engine if offline. |

---

## 4. Current Implementation State ("Where Are We?")

### 4.1 Feature & Component Readiness Audit

| Layer / Component | Implementation Path | Status | Operational Details |
|---|---|---|---|
| **Agent Orchestrator** | [backend/agent/orchestrator.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/agent/orchestrator.py) | **Production-Ready** | 5-step state machine with Gemini 3.6 Flash, graceful offline fallback, and confidence scoring (0.0 to 1.0). |
| **Clinical Knowledge RAG** | [backend/knowledge/rag_engine.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/knowledge/rag_engine.py)<br>[backend/knowledge/eligibility_rules.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/knowledge/eligibility_rules.py) | **Production-Ready** | 34 chunked NBTC/NACO rules embedded via `sentence-transformers` (`all-MiniLM-L6-v2`) or OpenAI embeddings in persistent ChromaDB. |
| **Blood Bank Directory** | [backend/data_layer/blood_banks.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/data_layer/blood_banks.py) | **Production-Ready** | Connects to `data.gov.in` (Resource ID `9ef6b007...`), enriches with Google Maps Distance Matrix, with local NCR fallback. |
| **Donor Availability DB** | [backend/data_layer/donor_registry.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/data_layer/donor_registry.py)<br>[backend/data_layer/seed_data.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/data_layer/seed_data.py) | **Production-Ready** | SQLite operational database tracking donor IDs, blood groups, locations, and live availability toggles (`available`, `recently_donated`, `unavailable`). |
| **Memory Database** | [backend/memory/memory_db.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/memory/memory_db.py)<br>[backend/memory/schema.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/memory/schema.py) | **Production-Ready** | Dual-backend supporting Supabase PostgreSQL and local SQLite. Tracks donor response counts, success rates, latency, and logs requests. |
| **Notification Engine** | [backend/notifications/notification_service.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/notifications/notification_service.py) | **Production-Ready** | Sandbox simulation mode (safe, 0 cost) + live Twilio SMS/WhatsApp dispatcher. SHA-256 phone hashing. |
| **FastAPI REST API** | [backend/main.py](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/main.py)<br>[backend/api/](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/api/) | **Production-Ready** | Modular routes: `/health`, `/api/system/status`, `/api/query`, `/api/donors`, `/api/donors/toggle`, `/api/banks`, `/api/notify`, `/api/notifications/audit`. |
| **Next.js 14 Frontend** | [frontend/components/ChatInterface.tsx](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/frontend/components/ChatInterface.tsx)<br>[frontend/app/page.tsx](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/frontend/app/page.tsx) | **Production-Ready** | Rich 3-column command dashboard, telemetry pills, live radar, 5-step accordion, notification dispatch modal, and audit log table. |
| **Test Suites** | [backend/tests/](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/backend/tests/) | **Passing (3/3)** | Unit and integration suites for data layer, memory DB ranking, and notification service. |
| **Deployment Automation** | [render.yaml](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/render.yaml)<br>[Procfile](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/Procfile)<br>[frontend/vercel.json](file:///Users/nileshchakrabarty/Desktop/Rakt_Setu/frontend/vercel.json) | **Configured** | Render blueprint for FastAPI backend; Vercel preset for Next.js frontend. |

### 4.2 Codebase Structure & File Map

```
Rakt_Setu/
├── .env.example                               # Environment template for all API keys
├── requirements.txt                           # Core Python dependencies
├── Procfile & render.yaml                     # Cloud deployment definitions (Render)
├── README.md                                  # Developer documentation & quick start
├── DEPLOYMENT.md                              # Production deployment runbook
├── PROJECT_OVERVIEW.md                        # Master architectural blueprint (this file)
│
├── backend/
│   ├── main.py                                # Application server entry point & CORS
│   ├── config.py                              # Centralized configuration & environment loader
│   ├── agent/
│   │   └── orchestrator.py                    # 5-step clinical reasoning state machine
│   ├── knowledge/
│   │   ├── eligibility_rules.py               # 34 NBTC / NACO / WHO clinical criteria
│   │   └── rag_engine.py                      # ChromaDB vector retrieval engine
│   ├── data_layer/
│   │   ├── blood_banks.py                     # data.gov.in client + Google Maps distance
│   │   ├── donor_registry.py                  # Local SQLite donor availability queries
│   │   └── seed_data.py                       # Realistic test seed for Delhi-NCR/Sonipat
│   ├── memory/
│   │   ├── memory_db.py                       # Dual PostgreSQL / SQLite memory manager
│   │   └── schema.py                          # PostgreSQL table DDL & indexes
│   ├── notifications/
│   │   └── notification_service.py            # Sandbox dispatcher, Twilio SMS & SHA-256
│   ├── api/
│   │   ├── routes_system.py                   # /health and /api/system/status
│   │   ├── routes_query.py                    # /api/query (AI pipeline)
│   │   ├── routes_donors.py                   # /api/donors and /api/donors/toggle
│   │   ├── routes_banks.py                    # /api/banks
│   │   └── routes_notifications.py            # /api/notify and /api/notifications/audit
│   └── tests/
│       ├── test_data_layer.py                 # Bank & donor query assertions
│       ├── test_memory.py                     # Memory DB & donor ranking tests
│       └── test_notifications.py              # Sandbox notification dispatch tests
│
├── frontend/
│   ├── app/
│   │   ├── layout.tsx                         # Root HTML layout & font definitions
│   │   ├── page.tsx                           # Master dashboard entry point
│   │   └── globals.css                        # Tailwind directives & dark theme rules
│   ├── components/
│   │   └── ChatInterface.tsx                  # Full-featured 911-line Emergency Mission Control
│   ├── package.json                           # Next.js 14, Lucide, Tailwind, Axios
│   ├── tailwind.config.js                     # Palette configuration
│   └── vercel.json                            # Vercel deployment routing rules
│
└── data/                                      # Local persistent runtime storage
    ├── donor_availability.db                  # Operational donor state
    ├── o_negative_memory.db                   # Historical response & reliability memory
    └── .chroma_data/                          # ChromaDB vector indices
```

### 4.3 Technical Strengths
- **Resilient Fallback Design**: If Gemini API is unconfigured or hits rate limits, the agent automatically falls back to deterministic rule synthesis. If `data.gov.in` is slow, it uses local verified bank directories. If Supabase is unreachable, it falls back to local SQLite.
- **Defensible Clinical Decisions**: Rather than free-form hallucination, every recommendation quotes the specific NBTC/NACO guideline clause and waiting duration (e.g., 48 hours for antibiotics, 12 weeks for whole blood).
- **Privacy-First Protocol**: Plaintext phone numbers are never stored in public memory or exposed in the frontend. Only the last 4 digits are shown for confirmation, while SHA-256 hashes are used for deduplication.

### 4.4 Known Gaps & Inconsistencies
1. **Donor Geolocation Matching**: Currently matches by exact city name (e.g. `Sonipat`, `Panipat`) in SQLite rather than true geodetic Haversine coordinates.
2. **Notification Persistence**: `NotificationService` maintains an in-memory audit log list (`self.audit_log`) in addition to printing to console. Restarting the backend server resets this in-memory list if not synchronized with `requests` table.
3. **Dual-Way Donor Response**: The system dispatches alerts, but donor responses ("YES" / "NO") are currently simulated via the UI toggle button rather than incoming Twilio webhook callbacks.

---

## 5. What Do We Want to Achieve? (Strategic Vision & Roadmap)

```
Evolution Roadmap
┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐
│       v1.0 (Current)    │     │       v2.0 (Near-Term)  │     │       v3.0 (Long-Term)  │
│  Clinical Triage & RAG  │ ──> │ Two-Way Bot & PostGIS   │ ──> │ National ABDM Network   │
│  • Gemini 3.6 + RAG     │     │ • WhatsApp 2-Way Bot    │     │ • eRaktKosh Sync        │
│  • Memory Scoring       │     │ • Geodesic Haversine    │     │ • Multi-Lingual Voice   │
│  • Sandbox Alerts       │     │ • Real Twilio Webhooks  │     │ • ABDM / NDHM Certified │
└─────────────────────────┘     └─────────────────────────┘     └─────────────────────────┘
```

### 5.1 The Product Vision
Transform O-Negative from a specialized coordination prototype into **India's Universal Emergency Blood Network**: an intelligent, zero-cost public healthcare bridge that ensures **no patient in India dies waiting for blood while an eligible donor sits a few kilometers away**.

### 5.2 Phased Strategic Roadmap

#### Phase 1: Foundation Hardening & Geodesic Upgrades (Next 30 Days)
- [ ] **True Geodesic Distance for Donors**: Replace string location matching with SQLite Haversine spatial math or PostGIS coordinates.
- [ ] **Database-Backed Audit Logging**: Persist all dispatched alerts into a permanent `audit_logs` table in PostgreSQL / SQLite.
- [ ] **Unified Rebranding**: Standardize database naming and collection identifiers under `o_negative_*`.
- [ ] **Automated CI/CD**: Add GitHub Actions workflow running `pytest backend/tests/` on every pull request.

#### Phase 2: Two-Way Conversational Dispatch & Hospital Portal (Months 2–4)
- [ ] **Interactive WhatsApp Donor Bot**: Build a Twilio webhook handler for inbound SMS/WhatsApp. When an alert is dispatched, donors reply `1` (Available & Heading to Bank), `2` (Cannot Donate Today), or `3` (Defer Me - Sick/Traveled).
- [ ] **Automated Memory Update**: Donor replies automatically increment response count and success rates in `donor_history`.
- [ ] **Hospital ER Resident Portal**: Dedicated view for verified emergency room personnel to track incoming donors on a live map.
- [ ] **Component-Specific Triage**: Support separate rules and requests for **Single Donor Platelets (SDP)**, **Packed Red Blood Cells (PRBC)**, and **Fresh Frozen Plasma (FFP)**.

#### Phase 3: Multi-Lingual Voice & Regional Expansion (Months 5–8)
- [ ] **Vernacular Support**: Enable natural language inquiries in Hindi, Bengali, Tamil, Telugu, and Marathi leveraging Gemini's multilingual tokens.
- [ ] **IVR Voice Agent**: Twilio Voice automated phone call triage for urgent midnight trauma requests.
- [ ] **Expanded Regional Coverage**: Ingest verified blood bank registries across all 28 states and 8 union territories.

#### Phase 4: National Integration & ABDM Compliance (Months 9–12)
- [ ] **Ayushman Bharat Digital Mission (ABDM) Integration**: Connect with ABHA (Ayushman Bharat Health Account) donor registries with voluntary consent.
- [ ] **Predictive Blood Bank Demand**: Machine learning forecasting model predicting regional holiday shortages (e.g., Diwali, Holi) to trigger pre-emptive voluntary blood donation drives.
- [ ] **Official NBTC Accreditation**: Formal submission to National Blood Transfusion Council for digital coordination certification.

---

## 6. Developer & Operator Quick Start

### 6.1 Prerequisites
- **Python**: 3.10 or higher
- **Node.js**: 18.0 or higher
- **API Keys**: Google Gemini API key (optional: data.gov.in, Google Maps, Twilio)

### 6.2 Environment Setup
```bash
# 1. Clone repository and navigate to root
cd /path/to/Rakt_Setu

# 2. Copy environment template
cp .env.example .env

# 3. Add your Gemini API key in .env
# GEMINI_API_KEY="AIzaSy..."
```

### 6.3 Backend Setup & Execution
```bash
# 1. Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Run automated tests to verify setup
python backend/tests/test_data_layer.py
python backend/tests/test_memory.py
python backend/tests/test_notifications.py

# 4. Start FastAPI server
python -m backend.main
# Server runs on: http://localhost:8000
# OpenAPI Docs:   http://localhost:8000/docs
```

### 6.4 Frontend Setup & Execution
```bash
# 1. Navigate to frontend directory
cd frontend

# 2. Install Node dependencies
npm install

# 3. Start Next.js development server
npm run dev
# Dashboard runs on: http://localhost:3000
```

---

## 7. API Reference Summary

| Method | Endpoint | Description | Key Parameters |
|---|---|---|---|
| `GET` | `/health` | Basic service ping | None |
| `GET` | `/api/system/status` | Real-time layer telemetry | None |
| `POST` | `/api/query` | 5-step clinical reasoning query | `query`, `location`, `blood_group`, `user_type` |
| `GET` | `/api/banks` | Nearby verified blood banks | `location`, `radius_km` |
| `GET` | `/api/donors` | Registered donors with memory reliability | `location`, `blood_group` |
| `POST` | `/api/donors/toggle` | Toggle donor availability state | `donor_id`, `status` |
| `POST` | `/api/notify` | Dispatch emergency alert | `recipient_type`, `recipient_id`, `recipient_name`, `phone_last_4`, `blood_group`, `location` |
| `GET` | `/api/notifications/audit`| Full cryptographic dispatch audit log | None |

---

## 8. Clinical Integrity & Security Standards

1. **SHA-256 Hashed Identifiers**: Real donor phone numbers are hashed using SHA-256 (`hashlib.sha256(phone.encode()).hexdigest()`) to prevent leakage in database dumps or API payloads.
2. **Deterministic Fallbacks**: Life-critical systems cannot throw a 500 error when an external cloud API is down. Every agent node has a deterministic clinical rule fallback.
3. **Medical Guideline Citations**: The model never says "You cannot donate" without specifying the NBTC or NACO clause, ensuring clinical trust and auditability.
4. **Sandboxed Notifications**: All alert dispatches run in `sandbox` mode by default, preventing unexpected SMS carrier billing or accidental patient notifications during testing.
