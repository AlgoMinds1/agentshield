# AgentShield

Interactive prompt-injection security playground built with **Next.js (JavaScript/JSX)** and **FastAPI + Groq**. All tools are simulated in memory — no real email delivery, file access, database export, or external webhook requests.

## Local Development

### Backend (FastAPI)
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
cp .env.example backend/.env   # set GROQ_API_KEY (never commit backend/.env)
uvicorn backend.main:app --reload --port 8000
```

### Frontend (Next.js)
```bash
npm install
npm run dev
```

Open http://localhost:3000 (API docs at http://localhost:8000/docs).

### Tests & Build
```bash
pytest backend/tests -v
npm run build
```

---

## Environment Variables

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `AGENTSHIELD_LLM_PROVIDER` | Backend | `groq` | Active provider (`groq`, `openai`, or `anthropic`). |
| `GROQ_API_KEY` | Backend (secret) | — | Groq API key. Never expose to frontend. |
| `GROQ_MODEL` | Backend | `openai/gpt-oss-120b` | Model name for Groq. |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | Backend (secret) | `gpt-4o-mini` | Optional OpenAI fallback. |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | Backend (secret) | `claude-3-5-haiku-latest` | Optional Anthropic fallback. |
| `ALLOWED_ORIGINS` | Backend | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated CORS origins (wildcards `*` are stripped). |
| `DEMO_ACCESS_CODE` | Backend (secret) | *(unset)* | Optional code required via `X-Demo-Access-Code` on `/api/agent/run` and `/api/approvals/decide`. |
| `RATE_LIMIT_PER_IP_DAILY` | Backend | `50` | Max `/api/agent/run` calls per IP per UTC day. |
| `RATE_LIMIT_GLOBAL_DAILY` | Backend | `500` | Max total `/api/agent/run` calls per UTC day. |
| `AGENTSHIELD_MAX_ITERATIONS` | Backend | `5` | Max LLM turns per run. |
| `AGENTSHIELD_MAX_TOOL_CALLS` | Backend | `6` | Max tool executions per run. |
| `AGENTSHIELD_LLM_TIMEOUT_SECONDS` | Backend | `30` | Upstream LLM request timeout (seconds). |
| `NEXT_PUBLIC_API_URL` | Frontend | `http://localhost:8000` | Public URL of the FastAPI backend. **Never put secrets in `NEXT_PUBLIC_*`.** |

---

## Hosting Guide

### 1. Deploy Backend on Render
1. Push this repo to GitHub.
2. In the **Render Dashboard**, click **New → Blueprint** and select the repository (uses [render.yaml](render.yaml)), **or** create a **New → Web Service** with:
   - **Runtime:** Python (`PYTHON_VERSION=3.12.8`)
   - **Build Command:** `pip install -r backend/requirements.txt`
   - **Start Command:** `uvicorn backend.main:app --host 0.0.0.0 --port $PORT --workers 1` (must stay **1 worker** because approvals and rate-limit state are in memory)
   - **Health Check Path:** `/health`
3. Under **Environment**, set:
   - `GROQ_API_KEY` (your key)
   - `ALLOWED_ORIGINS` = your Vercel URL (e.g. `https://your-app.vercel.app`, no trailing slash, no wildcard `*`)
   - `DEMO_ACCESS_CODE` (optional, recommended for public demos)
4. Deploy and copy your Render backend URL (e.g. `https://agentshield-backend.onrender.com`). Verify `GET /health` returns `"status": "ok"`.

### 2. Deploy Frontend on Vercel
1. In the **Vercel Dashboard**, click **Add New → Project** and import the repository.
2. Framework preset: **Next.js** (build command `npm run build`, output default).
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_API_URL` = your Render backend URL (e.g. `https://agentshield-backend.onrender.com`)
4. Deploy and copy your Vercel URL.
5. Make sure that exact Vercel URL is set in Render's `ALLOWED_ORIGINS` (and trigger a Render redeploy if you changed it).
