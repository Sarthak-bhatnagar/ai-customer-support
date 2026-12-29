# Matchday Locker — AI Customer Support

Automated email triage, reply drafting, escalation workflow, and staff dashboard for **Matchday Locker** (a football jerseys and fan accessories store).

The system polls a Gmail inbox, filters automated/bulk messages, classifies incoming threads with **Pydantic AI** (Groq), grounds answers in a **Supabase Postgres** knowledge base, enforces deterministic return/warranty escalation rules in Python, and exposes a React + FastAPI operations dashboard.

---

## Features

- **Gmail Poller (`app/poller.py`)**: Polls `in:inbox -label:ai-processed` on a configurable interval, tracks idempotency in `events` (up to `MAX_ATTEMPTS = 3`), and applies `ai-processed` / `needs-human` labels.
- **Guardrails (`app/guards.py`)**: Skips messages sent by the support inbox, `Auto-Submitted` emails, and `bulk`/`list`/`junk` mail.
- **Two-Stage AI + Deterministic Rules (`app/ai/`)**:
  - `classifier.py`: Routes threads into store sections (`jerseys`, `accessories`, `clubs-and-kits`, `returns-and-warranty`, `shipping`, `other`) and catches immediate human-escalation triggers (refunds, angry tone, specific order tracking, prompt injection, unlisted kits, bulk/custom orders).
  - `agent.py`: Queries `knowledge_base` sections via `list_sections` and `get_section` tools and validates replies (`check_reply`).
  - `rules.py` & `decide.py`: Deterministic Python rules handle return windows (`30` days), warranty periods (`365` days), missing customer details (`order_number`, `club`, `kit`, `size`, etc.), and escalation decisions (`proposed_action`).
- **Matchday Locker Dashboard (`dashboard/`)**: React + TypeScript + Vite + Tailwind CSS v4 UI served by FastAPI (`app/main.py`) with HTTP Basic Auth:
  - Live scoreboard KPI cards (fan tickets, escalated queue, auto-answer rate, sync alerts / playbook count)
  - Split **Tickets** queue & thread conversation inspector with status/category filters
  - **Inbox Events** log with full error and AI decision payload inspector + manual **Check inbox now** trigger (`POST /api/poll`)
  - **Kit & Policy Playbook** editor with search and live Markdown preview/split mode (`PUT /api/knowledge-base/{id}`)
- **Golden Email Evals (`evals/`)**: `pydantic-evals` dataset verifying section classification and `reply` vs `escalate` decisions.

---

## Project Structure

```text
├── app/
│   ├── ai/
│   │   ├── agent.py          # Knowledge-base-grounded reply agent & output validator
│   │   ├── classifier.py     # Thread triage & immediate-escalation classifier
│   │   ├── decide.py         # Orchestrates classification, agent reply, and Python rules
│   │   ├── rules.py          # Deterministic return/warranty/missing-info resolution
│   │   └── schemas.py        # Pydantic models (Classification, Issue, AgentReply, Decision)
│   ├── config.py             # Pydantic Settings loaded from .env
│   ├── db.py                 # psycopg queries for events, tickets, messages, knowledge_base
│   ├── gmail.py              # Gmail API client, label management, thread formatting
│   ├── guards.py             # Auto-reply / bulk / self-sent email filters
│   ├── main.py               # FastAPI API + static dashboard mount
│   ├── pipeline.py           # End-to-end single-message processing & retries
│   └── poller.py             # Polling loop entrypoint
├── dashboard/                # React + Vite + Tailwind + shadcn/ui frontend
├── evals/                    # Golden-email evaluation dataset & runner
├── knowledge-base/           # Store Markdown docs (jerseys, accessories, clubs, policies)
├── scripts/
│   ├── get_refresh_token.py  # Local OAuth flow to obtain GOOGLE_REFRESH_TOKEN
│   ├── gmail_check.py        # Smoke test for Gmail connectivity
│   └── seed_knowledge_base.py# Seeds knowledge-base/*.md into Supabase
└── supabase/migrations/      # Postgres schema (events, tickets, messages, knowledge_base)
```

---

## Prerequisites

- **Python** `>= 3.13` and [`uv`](https://docs.astral.sh/uv/)
- **Node.js** `^20.19.0 || >= 22.12.0` (required by Vite 8 / Rolldown for the dashboard)
- A **Supabase** (or PostgreSQL) database with the schema from `supabase/migrations/20261209194618_create_tables.sql`
- A **Google Cloud** OAuth desktop client (`credentials.json` in the repo root) with the Gmail API enabled
- A **Groq** API key (`GROQ_API_KEY`)

---

## Setup

### 1. Install Python dependencies

```powershell
uv sync
```

### 2. Configure `.env`

Create a `.env` file in the project root:

```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REFRESH_TOKEN=your-google-refresh-token

DATABASE_URL=postgresql://postgres:your-password@your-host:5432/postgres

GROQ_API_KEY=your-groq-api-key
CLASSIFIER_MODEL=groq:openai/gpt-oss-20b
AGENT_MODEL=groq:openai/gpt-oss-120b

POLL_INTERVAL_SECONDS=30
DASHBOARD_USERNAME=admin
DASHBOARD_PASSWORD=choose-a-strong-password
```

> **Note:** Setting `DASHBOARD_PASSWORD` to a non-empty value is required to log into the dashboard (`require_login` in `app/main.py` rejects logins when `dashboard_password` is empty).

### 3. Generate a Gmail OAuth refresh token

Place your Google OAuth client file as `credentials.json` in the repo root and run:

```powershell
uv run python scripts/get_refresh_token.py
```

Copy the printed `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REFRESH_TOKEN` into `.env`.

> **Tip:** In Google Cloud Console → **OAuth consent screen**, set publishing status to **In production** so refresh tokens don't expire every 7 days (Testing mode).

### 4. Apply database migration & seed the knowledge base

Apply `supabase/migrations/20261209194618_create_tables.sql` to your Supabase database (e.g., via `supabase db push` or the Supabase SQL Editor), then seed the markdown files from `knowledge-base/`:

```powershell
uv run python -m scripts.seed_knowledge_base
```

### 5. Build the dashboard

```powershell
cd dashboard
npm install
npm run build
cd ..
```

---

## Running the App

### Start the API & Dashboard

FastAPI serves both `/api/*` and the built frontend in `dashboard/dist`:

```powershell
uv run uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000` in your browser and sign in with `DASHBOARD_USERNAME` and `DASHBOARD_PASSWORD`.

For frontend development with hot reload (Vite proxies `/api` to `http://127.0.0.1:8000`):

```powershell
cd dashboard
npm run dev
```

### Start the Gmail Poller

Run once or continuously:

```powershell
uv run python -m app.poller
```

With auto-reload on Windows (`watchfiles`):

```powershell
uv run watchfiles ".venv\Scripts\python.exe -m app.poller" app .env
```

---

## Evaluations & Checks

Run the `pydantic-evals` golden-email suite:

```powershell
uv run python -m evals.run_evals
```

Lint and build the dashboard:

```powershell
cd dashboard
npm run lint
npm run build
```

---

## API Endpoints

All `/api/*` routes require HTTP Basic Auth (`DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD`):

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Unauthenticated health check (`{"status": "ok"}`) |
| `GET` | `/api/login` | Validate Basic Auth credentials |
| `GET` | `/api/events` | List recent inbox sync events |
| `POST` | `/api/poll` | Trigger an immediate Gmail inbox poll |
| `GET` | `/api/tickets` | List customer tickets |
| `GET` | `/api/tickets/{ticket_id}/messages` | List messages for a ticket |
| `GET` | `/api/knowledge-base` | List all knowledge base entries |
| `PUT` | `/api/knowledge-base/{entry_id}` | Update an entry's `title` and `content` |
