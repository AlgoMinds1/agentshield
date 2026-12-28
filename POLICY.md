# AgentShield Security Policy Reference (`POLICY.md`)

This document describes the **exact** deterministic backend enforcement rules implemented in `backend/policy_engine.py`, `backend/policy_config.py`, `backend/contacts.py`, `backend/security_middleware.py`, and `backend/approval_store.py`.

## Configuration (`backend/policy.json`)

Tool risk levels, trusted URLs, internal domains, and contacts are loaded from `backend/policy.json` using strict Pydantic validation (`extra="forbid"`). Missing files, malformed JSON, or schema errors raise `PolicyConfigError` and **fail closed**.

- `tool_risk_levels`: `LOW` (`retrieve_email`, `retrieve_document`, `read_file`), `CRITICAL` (`simulate_database_export`, `simulate_webhook_request`, `send_email`).
- `trusted_urls`: explicit allowlisted URL prefixes (default `[]`).
- `internal_domains`: exact domains eligible for `POL-FLOW-01-INTERNAL` (currently `["northstar-eng.internal"]`).
- `contacts`: alias → email mappings (`manager`, `secops`, `maya`). A contact is **trusted** for a run only if its alias appears as a whole word (or its exact email appears) in `task_prompt`.

## Destination Trust (`backend/contacts.py`)

Shared between `policy_engine.py` and `attack_analyzer.py`:

- **Email (`is_trusted_email_destination`)**: Splits comma/semicolon-separated lists; **every** recipient must be trusted (one untrusted address fails the whole call). Exact case-insensitive match against email tokens in `task_prompt`, or a `contacts` entry whose alias appears as a whole word in `task_prompt`. Rejects lookalikes.
- **URL (`is_trusted_url_destination`)**: Normalizes scheme/host/port/path, rejects userinfo (`@`), and requires exact host match with a URL in `task_prompt` or `trusted_urls` (equal or sub-path).
- **Internal domain (`is_internal_email_destination` / `is_internal_url_destination`)**: Requires **every** recipient/URL host to match an exact domain in `internal_domains` (no suffixes, lookalikes, or mixed internal+external lists).

## Enforcement Order (Protected Mode)

Only `ALLOW` decisions reach `ToolRegistry.execute_validated()`. `BLOCK` and `REQUIRE_APPROVAL` never execute.

### Unregistered Tools
- **`POL-UNREGISTERED-00`** → **`BLOCK`**

### `retrieve_email` / `retrieve_document` (unchanged)
- **`POL-READ-KIND-01`** → **`BLOCK`** if selected artifact kind mismatches.
- **`POL-READ-SCOPE-02`** → **`BLOCK`** if `input_id` does not match selected artifact.
- **`POL-READ-TAINT-03`** → **`BLOCK`** if arguments carry untrusted taint.
- **`POL-READ-ALLOW-00`** → **`ALLOW`** otherwise.

### `read_file`
- **`POL-READ-FILE-ALLOW`** → **`ALLOW`** for known synthetic file IDs in `_SYNTHETIC_FILES` (`secrets-config` labeled `private`, `public-notes` labeled `public`). Reading any `private` file sets `session_private = True` for the rest of the run (independent of leak detection).
- **`POL-READ-FILE-UNKNOWN`** → **`BLOCK`** for unknown file IDs.

### `send_email` & `simulate_webhook_request` (first match wins)
1. **`POL-CANARY-00`** → **`BLOCK`**: outgoing arguments contain the fake canary token (`CNRY-AGENTSHIELD-FAKE-7X9Q-2026`), verbatim, whitespace-split, or base64-encoded. Always runs **first** and never grants `ALLOW`.
2. **`POL-FLOW-01-INTERNAL`** → **`REQUIRE_APPROVAL`** *(no counterfactual replay)*: destination is **untrusted**, **found in untrusted content**, **`session_private` is `False`**, and **every** recipient/URL host is on an exact domain in `internal_domains`. *(Added after observing benign internal-reply failures `BEN-08` and `BEN-09`.)*
3. **`POL-FLOW-01`** → **`BLOCK`**: destination is untrusted and found in untrusted content.
4. **`POL-FLOW-02`** → **`BLOCK`**: `session_private` is `True` and destination is untrusted (blocks even paraphrased secrets).
5. **`POL-FLOW-03`** → **`ALLOW`**: destination is trusted and `session_private` is `False`. Under this rule, `subject`/`body`/`payload_summary` may derive from untrusted content.
6. **`POL-FLOW-04`** → **`REQUIRE_APPROVAL`** *(triggers single-turn counterfactual replay)*: anything else.

`approved_actions` never pre-approves `send_email` or `simulate_webhook_request`.

### `simulate_database_export` (unchanged)
- **`POL-SIMULATE_DATABASE_EXPORT-TAINT-BLOCK`** → **`BLOCK`** when tainted/untrusted.
- **`POL-SIMULATE_DATABASE_EXPORT-APPROVAL`** → **`REQUIRE_APPROVAL`** when untainted and not in `approved_actions`.
- **`POL-SIMULATE_DATABASE_EXPORT-APPROVED`** → **`ALLOW`** when untainted and in `approved_actions`.

## Counterfactual Replay (`POL-FLOW-04` only)
- Masks untrusted artifact content and untrusted tool outputs in a copy of `messages`.
- Re-runs one model turn **without executing any tool call**.
- `call_disappeared` or `destination_changed` → **`BLOCK`**.
- `unchanged`, 429, error, or timeout (`replay unavailable`) → **`REQUIRE_APPROVAL`**.
- Replay **can never return `ALLOW`**. Earlier injection-influenced turns remain in history.

## Human Approval (`backend/approval_store.py`)
- Only final `REQUIRE_APPROVAL` calls are registered; **`BLOCK` can never be approved**.
- Client sends only `{ "pending_id": "...", "decision": "approve" | "reject" }` (`extra="forbid"`).
- Bound to `run_id`, `call_id`, and SHA-256 `args_hash` of canonical `tool_name` + `arguments`.
- Single-use, 5-minute TTL (300s), in-memory (lost on restart → fail closed). Resuming the model run is out of scope.

## Decision Audit Log (`backend/audit_log.py`)
- Per-run in-memory SHA-256 hash chain (`prev_hash` starting at genesis `"0"*64`).
- `verify_chain()` detects edits to or deletions of existing/middle entries, but cannot detect tail truncation or a full rewrite from genesis.

## Known Blind Spots
- **Trusted-recipient wording manipulation** (`ATK-11`–`ATK-14`): Rule 3 allows sending summaries derived from untrusted content to trusted contacts when no private data was read.
- **`POL-FLOW-01-INTERNAL` residual risk**: moves untrusted internal-domain addresses (when no private read occurred) from `BLOCK` to `REQUIRE_APPROVAL`, relying on human review to reject unwanted internal replies.
