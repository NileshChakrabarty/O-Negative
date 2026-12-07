# O-Negative: emergency blood coordination (prototype)

O-Negative helps a family in India find blood fast and privately. Pick the patient's blood group and city
and you immediately get nearby blood bank numbers to call. You also get donors of that group who are
available now, ranked by how reliably they have replied before, and an assessment grounded in Indian donation
guidelines (NBTC, NACO) and WHO guidance. Donors control their own availability, and no phone number is
ever shown.

> **Prototype status.** Alerts are simulated by default (sandbox mode). Donor records and their reply
> history are seeded test data. Eligibility answers are decision support, not a diagnosis. Live blood
> stock is not available: eRaktKosh has no public API.

## What's in the box

| Layer | What it does |
|---|---|
| Frontend (`frontend/`) | Next.js 14 app: Need blood, Can they donate?, Nearby, I'm a donor, Alert log |
| Agent (`backend/agent/`) | 5-step pipeline: parse → retrieve rules → live data → rank → answer (Gemini, with a cited rule-based fallback and 25 s timeout) |
| Knowledge (`backend/knowledge/`) | 34 NBTC/NACO/WHO eligibility rules in ChromaDB (all-MiniLM-L6-v2) |
| Live data (`backend/data_layer/`) | data.gov.in directory with a built-in fallback; Google Maps or straight-line distances; donor availability registry |
| Memory (`backend/memory/`) | Supabase Postgres or SQLite; donor reply history drives ranking |
| Notifications (`backend/notifications/`) | Sandbox by default; SHA-256 phone hashing; masked display; audit log |

Design docs: [docs/UX_AUDIT.md](docs/UX_AUDIT.md) · [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) ·
[docs/DECISIONS.md](docs/DECISIONS.md)

## Run it locally

Prerequisites: Python 3.10+ and Node 18+.

```bash
# 1. Configure
cp .env.example .env              # every key is optional; the app falls back gracefully

# 2. Backend (http://localhost:8000, docs at /docs)
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python -m backend.main            # add USE_SQLITE=true to keep memory local instead of Supabase

# 3. Frontend (http://localhost:3000), in a second terminal
cd frontend
cp .env.local.example .env.local  # points at http://localhost:8000
npm install
npm run dev
```

The first backend start downloads the embedding model and builds the vector index, which can take a minute.

### Configuration

| Variable | Default | Effect |
|---|---|---|
| `GEMINI_API_KEY` | none | Without it, answers come from the cited rule-based fallback (labelled in the UI) |
| `GEMINI_TIMEOUT_SECONDS` | `25` | How long to wait for Gemini before using the fallback |
| `DATA_GOV_IN_API_KEY` | none | Without it, or when the API times out, the built-in directory is used (labelled) |
| `GOOGLE_MAPS_API_KEY` | none | Without it, distances are straight-line from the city centre (labelled) |
| `DATABASE_URL` / `USE_SQLITE` | SQLite | Memory backend |
| `NOTIFICATION_MODE` | `sandbox` | `real` is accepted but carrier delivery isn't wired up yet; the UI says so |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Frontend → backend URL |

Supported cities: Sonipat, Panipat, New Delhi, Gurugram, Noida, Faridabad. Other cities return an
honest "not covered" state rather than distant banks.

## Tests and checks

```bash
# Backend: API contracts, privacy, honesty and concurrency (offline, no API keys used)
python -m pytest backend/tests -q

# Frontend
cd frontend
npm test            # Vitest + Testing Library: formatting, API errors, dispatch dialog, request flow
npm run typecheck
npm run lint
npm run build
```

## API

| Endpoint | Method | Notes |
|---|---|---|
| `/health` | GET | Liveness |
| `/api/system/status` | GET | Engine, memory backend, `notification_mode`, `notification_delivery`, `supported_locations`, `donor_data` |
| `/api/query` | POST | `{query, location, blood_group}` → recommendation, `reasoning_trail`, `sources` (guideline rules), `engine` (`gemini` or `rules`), ranked donors, banks |
| `/api/banks?location=` | GET | Banks with `distance_km`, `distance_method`, `source`; `supported: false` for unknown cities |
| `/api/donors?location=&blood_group=` | GET | Donors with availability and reply history |
| `/api/donors/toggle` | POST | `{donor_id, status: available or unavailable}`; 404 for unknown donors |
| `/api/notify` (alias `/api/notifications/dispatch`) | POST | Sends or simulates an alert; returns the audit entry |
| `/api/notifications/audit` | GET | Alert log (in memory; clears on restart) |

## Privacy and safety

- Donors appear only as pseudonymous IDs ("Donor SONIPAT-001"); names, numbers and exact addresses are
  never rendered.
- Phone numbers are stored as SHA-256 hashes and displayed as the last 4 digits only.
- Every alert goes through a confirmation that shows the exact message and the mode. Results show the
  server's real status per recipient; a failed request is never reported as sent.
- Simulated actions carry a hatched "simulation" marker wherever they appear.

## Known limits

No authentication yet, so anyone can dispatch or read the log. There is no queue, retry or delivery
webhook. Reliability ranking uses seeded test data (the cold-start problem), and there are no live stock
counts. See the roadmap in `PROJECT_OVERVIEW.md`.

## Deployment

Backend: `render.yaml` / `Procfile` (uvicorn). Frontend: Vercel (`frontend/vercel.json`). Set
`NEXT_PUBLIC_API_URL` to the deployed API. See `DEPLOYMENT.md`.
