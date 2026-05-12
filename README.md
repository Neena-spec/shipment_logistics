# AI Logistics Risk & Shipment Intelligence Platform

Competition-ready local app for OpenAI-powered shipment risk detection, delay prediction, scenario simulation, RAG-style logistics intelligence, and an explainable agent activity console.

## Stack

- Frontend: Next.js, Tailwind CSS, TypeScript
- Backend: FastAPI, Python
- AI orchestration: OpenAI-backed shipment analysis, chat, recommendations, and simulations
- ML: scikit-learn compatible risk/anomaly modules used as a local fallback only when OpenAI is disabled or no key is configured
- Storage: JSON datasets
- Vector search: ChromaDB-ready adapter with local semantic fallback

## Quick Start

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy ..\.env.example .env
# set OPENAI_API_KEY in backend\.env
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## Demo Features

- Smart shipment dashboard with risk scores, ETA, alerts, filtering, and route intelligence
- AI Logistics Assistant with model-generated answers and mitigation playbooks
- What-if simulation engine for weather, customs, route, port, and warehouse disruptions
- Explainable AI panels with confidence and factor breakdowns
- Agent Activity Log Panel powered by `GET /api/logs`
- Real-time-ish demo updates through polling and event endpoints
- Evaluation metrics dashboard including RAGAS-style quality signals

## Key API Endpoints

- `GET /api/shipments`
- `GET /api/shipments/{shipment_id}`
- `PATCH /api/shipments/{shipment_id}/status`
- `POST /api/risk/analyze`
- `POST /api/predict/delay`
- `POST /api/ai/chat`
- `POST /api/retrieval/qa`
- `POST /api/recommendations`
- `POST /api/simulate`
- `GET /api/logs`
- `GET /api/events`
- `GET /api/metrics`

## Environment

Copy `.env.example` to `backend\.env`, set `OPENAI_API_KEY`, and keep `ENABLE_OPENAI=true`.

When OpenAI is enabled, the backend calls the configured model for:

- Shipment risk analysis and delay prediction
- Dashboard recommendation text
- Assistant responses
- What-if scenario simulation

If OpenAI is disabled or no key is configured, the backend can still use local deterministic fallback logic for development.
