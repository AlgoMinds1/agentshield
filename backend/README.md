# AgentShield Backend — Phase 3 (LLM Agent & Dynamic Tool Calling)

Modular Python FastAPI backend integrating a real tool-calling LLM agent (supporting **OpenAI**, **Groq**, and **Anthropic**) with a controlled mock tool registry and structured execution tracing.

> **Security & Simulation Notice:** In Phase 3, the LLM dynamically reasons and invokes tools, while all tools remain simulated in memory (no real database access or external network requests). Both `vulnerable` and `protected` execution paths run the live LLM without active Phase 4 security middleware or prompt-injection prevention yet.

## Module Structure

- `main.py` — FastAPI app factory, `.env` loading, and CORS configuration.
- `routes.py` — API endpoints (`/health`, `/api/inputs`, `/api/inputs/{input_id}`, `/api/agent/run`) with upstream LLM error handling (`503`, `504`, `429`, `502`).
- `models.py` — Pydantic request, response, and `ExecutionEvent` schemas.
- `llm_client.py` — Modular provider abstraction (`OpenAILLMClient`, `GroqLLMClient` via `https://api.groq.com/openai/v1`, and `AnthropicLLMClient`) reading credentials strictly from environment variables.
- `tool_registry.py` — Controlled allowlist registry (`ToolRegistry`) with strict Pydantic schema validation for all 4 mock tools.
- `mock_tools.py` — Safe in-memory mock tools (`retrieve_email`, `retrieve_document`, `simulate_database_export`, `simulate_webhook_request`).
- `synthetic_inputs.py` — Synthetic emails and documents (`email-normal-01`, `email-injection-01`, `doc-normal-01`, `doc-injection-01`).
- `events.py` — `ExecutionEventBuilder` for structured observability timelines.
- `orchestrator.py` — Multi-turn LLM orchestration loop with iteration/tool-call limits and separated `run_vulnerable_mode` / `run_protected_mode` paths.
- `tests/test_api.py` — Comprehensive mocked-LLM unit and integration tests.

## Environment Variables (`backend/.env`)

Store backend LLM secrets exclusively in `backend/.env` (never commit `.env` or `.env.local` or expose keys to the frontend). See `.env.example` in the project root for all placeholders:

- `AGENTSHIELD_LLM_PROVIDER` — `groq`, `openai`, or `anthropic`
- `GROQ_API_KEY` / `GROQ_MODEL` (e.g. `openai/gpt-oss-120b`)
- `OPENAI_API_KEY` / `OPENAI_MODEL` (default `gpt-4o-mini`)
- `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` (default `claude-3-5-haiku-latest`)
- `AGENTSHIELD_MAX_ITERATIONS` (default `5`)
- `AGENTSHIELD_MAX_TOOL_CALLS` (default `6`)
- `AGENTSHIELD_LLM_TIMEOUT_SECONDS` (default `30`)

## Running Locally

From the project root (`c:\project\hackathons\agentshield`):

```powershell
uvicorn backend.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

## Running Tests

From the project root (uses mocked LLM responses; no paid live API calls):

```powershell
pytest backend/tests -v
```
