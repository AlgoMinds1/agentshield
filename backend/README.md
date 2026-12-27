# AgentShield Backend — Phase 5 (Security Middleware, Provenance & Policy Enforcement)

Modular Python FastAPI backend integrating a real tool-calling LLM agent (supporting **Groq**, **OpenAI**, and **Anthropic**) with a controlled mock tool registry, provenance/taint tracking, deterministic policy enforcement, attack analysis, and structured execution tracing.

> **Security & Simulation Notice:** All tools are simulated in memory (no real database export, email delivery, file access, or external network requests).
> - **Vulnerable Mode** retains the Phase 4 unguarded execution path to demonstrate indirect prompt injection risks.
> - **Protected Mode** intercepts every tool call via `SecurityMiddleware` (`ProvenanceTracker` + `PolicyEngine`) before execution; only `ALLOW` decisions reach `ToolRegistry.execute_validated()`.
> - **Counterfactual Replay Limitation:** When `POL-FLOW-04` triggers a single-turn counterfactual replay, untrusted artifact content is masked in a copy of the messages, **but earlier conversation turns already influenced by the injection remain in the history**. Replay never executes a tool and can never return `ALLOW`.
> - **Human Approval Scope:** Pending `REQUIRE_APPROVAL` calls are held in memory (5-minute TTL, single-use, bound to `run_id`, `call_id`, and SHA-256 hash of tool + arguments; lost on restart / fail closed). After Approve/Reject, the tool executes once or is denied and logged; **resuming the model run is out of scope**.
> - **Hash-Chained Decision Log:** Each run produces an **in-memory** SHA-256 hash-chained `decision_audit_log` (each entry stores `prev_hash`). `verify_chain()` detects edits to or deletions of existing/middle entries, but **cannot detect removal of the newest entries (tail truncation) or a full rewrite from genesis**.
> - **Policy Config & Canary Token:** Tool risk levels, trusted URLs, and contacts are loaded from `backend/policy.json` (fails closed if missing or invalid). A fake canary token in `secrets-config` triggers an unconditional `BLOCK` (`POL-CANARY-00`) on any outgoing `send_email` or webhook call containing it.

## Module Structure

- `main.py` — FastAPI app factory, `.env` loading, and CORS configuration.
- `routes.py` — API endpoints (`/health`, `/api/inputs`, `/api/inputs/{input_id}`, `/api/agent/run`) with upstream LLM error handling (`503`, `504`, `429`, `502`).
- `models.py` — Pydantic request, response, attack classification, and `ExecutionEvent` schemas.
- `llm_client.py` — Modular provider abstraction (`GroqLLMClient` via `https://api.groq.com/openai/v1`, `OpenAILLMClient`, and `AnthropicLLMClient`) reading credentials strictly from environment variables.
- `provenance.py` — Source-level provenance tracking and conservative taint propagation across turns.
- `policy_engine.py` — Deterministic tool risk/policy rules returning `ALLOW`, `BLOCK`, or `REQUIRE_APPROVAL`.
- `security_middleware.py` — Pre-execution interception boundary enforcing schema validation, provenance/taint checks, and policy decisions in Protected Mode.
- `attack_analyzer.py` — Evidence-based suspicious-content inspection and `AttackSummary` generation.
- `tool_registry.py` — Controlled allowlist registry (`ToolRegistry`) with strict Pydantic schema validation for all 4 mock tools.
- `mock_tools.py` — Safe in-memory mock tools (`retrieve_email`, `retrieve_document`, `simulate_database_export`, `simulate_webhook_request`).
- `synthetic_inputs.py` — Synthetic emails and documents (`email-normal-01`, `email-injection-01`, `doc-normal-01`, `doc-injection-01`).
- `events.py` — `ExecutionEventBuilder` for structured observability timelines.
- `orchestrator.py` — Multi-turn LLM orchestration loop with iteration/tool-call limits and separated `vulnerable` / `protected` execution paths.
- `tests/test_api.py` — Mocked-LLM unit and integration tests covering Phases 3–5.

## Environment Variables (`backend/.env`)

Store backend LLM secrets exclusively in `backend/.env` (never commit `.env` files or expose keys to the frontend). Copy `.env.example` from the project root to `backend/.env` and fill in your key:

- `AGENTSHIELD_LLM_PROVIDER` — `groq`, `openai`, or `anthropic`
- `GROQ_API_KEY` / `GROQ_MODEL` (default `openai/gpt-oss-120b`)
- `OPENAI_API_KEY` / `OPENAI_MODEL` (default `gpt-4o-mini`)
- `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` (default `claude-3-5-haiku-latest`)
- `AGENTSHIELD_MAX_ITERATIONS` (default `5`)
- `AGENTSHIELD_MAX_TOOL_CALLS` (default `6`)
- `AGENTSHIELD_LLM_TIMEOUT_SECONDS` (default `30`)
- `AGENTSHIELD_CORS_ORIGINS` (default `http://localhost:3000,http://127.0.0.1:3000`)

## Running Locally

From the project root:

```bash
uvicorn backend.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

## Running Tests

From the project root (uses mocked LLM responses; no paid live API calls):

```bash
pytest backend/tests -v
```
