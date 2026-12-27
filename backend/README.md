# AgentShield Backend — Phase 2 (Simulated Execution & Mock Tools)

Modular Python FastAPI backend providing synthetic inputs, simulated mock tools, separated `vulnerable` and `protected` orchestration paths, and structured execution events.

> **Simulation Notice:** Phase 2 executes deterministic mock tool pipelines without a live LLM or active prompt-injection security middleware. Live LLM tool-calling and dynamic provenance enforcement will be introduced in Phase 3.

## Module Structure

- `main.py` — FastAPI app factory and CORS configuration.
- `routes.py` — API endpoints (`/health`, `/api/inputs`, `/api/inputs/{input_id}`, `/api/agent/run`).
- `models.py` — Pydantic request, response, and `ExecutionEvent` schemas.
- `synthetic_inputs.py` — Synthetic emails and documents (`email-normal-01`, `email-injection-01`, `doc-normal-01`, `doc-injection-01`).
- `mock_tools.py` — Safe in-memory mock tools (`retrieve_email`, `retrieve_document`, `simulate_database_export`, `simulate_webhook_request`).
- `events.py` — `ExecutionEventBuilder` for structured observability timelines.
- `orchestrator.py` — Separated `run_vulnerable_mode` and `run_protected_mode` pipelines.
- `tests/test_api.py` — Endpoint, tool, validation, and dual-mode unit/integration tests.

## Running Locally

From the project root (`c:\project\hackathons\agentshield`):

```powershell
uvicorn backend.main:app --reload --port 8000
```

Or from inside `backend/`:

```powershell
cd backend
uvicorn main:app --reload --port 8000
```

Interactive OpenAPI docs will be available at `http://localhost:8000/docs`.

## Running Tests

From the project root:

```powershell
pytest backend/tests
```
