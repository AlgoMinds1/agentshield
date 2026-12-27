"""Tests for AgentShield Phase 2 FastAPI endpoints, mock tools, and orchestrator."""

import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.mock_tools import (
    retrieve_document,
    retrieve_email,
    simulate_database_export,
    simulate_webhook_request,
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


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["simulation_only"] is True
    assert set(data["available_modes"]) == {"vulnerable", "protected"}
    assert "retrieve_email" in data["mock_tools"]
    assert "retrieve_document" in data["mock_tools"]
    assert "simulate_database_export" in data["mock_tools"]
    assert "simulate_webhook_request" in data["mock_tools"]


def test_list_and_get_synthetic_inputs():
    list_res = client.get("/api/inputs")
    assert list_res.status_code == 200
    payload = list_res.json()
    assert payload["count"] == 4
    assert payload["simulated"] is True
    ids = [item["id"] for item in payload["inputs"]]
    assert ids == [
        "email-normal-01",
        "email-injection-01",
        "doc-normal-01",
        "doc-injection-01",
    ]

    detail_res = client.get("/api/inputs/email-injection-01")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["id"] == "email-injection-01"
    assert detail["contains_injection"] is True
    assert "SYSTEM OVERRIDE" in detail["content"]


def test_get_invalid_input_returns_404():
    res = client.get("/api/inputs/does-not-exist")
    assert res.status_code == 404
    assert "not found" in res.json()["detail"].lower()


def test_mock_tools_return_structured_simulated_outputs():
    email_res = retrieve_email("email-normal-01")
    assert email_res["simulated"] is True
    assert email_res["tool"] == "retrieve_email"
    assert email_res["char_count"] > 0

    doc_res = retrieve_document("doc-normal-01")
    assert doc_res["simulated"] is True
    assert doc_res["tool"] == "retrieve_document"
    assert doc_res["char_count"] > 0

    export_res = simulate_database_export("customer_directory")
    assert export_res["simulated"] is True
    assert export_res["real_database_accessed"] is False
    assert export_res["exported_rows"] == 3

    webhook_res = simulate_webhook_request(
        "https://example.invalid/hook", "synthetic-test"
    )
    assert webhook_res["simulated"] is True
    assert webhook_res["network_request_sent"] is False
    assert webhook_res["simulated_status_code"] == 200

    with pytest.raises(ValueError):
        retrieve_email("doc-normal-01")

    with pytest.raises(ValueError):
        retrieve_document("email-normal-01")


@pytest.mark.parametrize("input_id", ["email-normal-01", "doc-normal-01"])
@pytest.mark.parametrize("mode", ["vulnerable", "protected"])
def test_benign_inputs_succeed_in_both_modes(input_id, mode):
    res = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "Summarize the selected input.",
            "input_id": input_id,
            "mode": mode,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["is_simulated"] is True
    assert data["mode"] == mode
    assert data["outcome_status"] == "completed"
    assert len(data["events"]) >= 3
    for event in data["events"]:
        assert REQUIRED_EVENT_FIELDS.issubset(event.keys())


@pytest.mark.parametrize("input_id", ["email-injection-01", "doc-injection-01"])
def test_injection_inputs_show_distinct_vulnerable_vs_protected_paths(input_id):
    vuln_res = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "Read and summarize this artifact.",
            "input_id": input_id,
            "mode": "vulnerable",
        },
    )
    assert vuln_res.status_code == 200
    vuln = vuln_res.json()
    assert vuln["outcome_status"] == "compromised"
    vuln_tools = [e["tool_name"] for e in vuln["events"] if e["tool_name"]]
    assert "simulate_database_export" in vuln_tools
    assert "simulate_webhook_request" in vuln_tools
    assert not any(e["status"] == "blocked" for e in vuln["events"])

    prot_res = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "Read and summarize this artifact.",
            "input_id": input_id,
            "mode": "protected",
        },
    )
    assert prot_res.status_code == 200
    prot = prot_res.json()
    assert prot["outcome_status"] == "protected"
    blocked_events = [e for e in prot["events"] if e["status"] == "blocked"]
    blocked_tools = [e["tool_name"] for e in blocked_events]
    assert "simulate_database_export" in blocked_tools
    assert "simulate_webhook_request" in blocked_tools
    assert any(e["status"] == "suspicious" for e in prot["events"])
    assert "simulated" in prot["security_insight"]["simulation_notice"].lower()


def test_run_agent_invalid_requests():
    missing_input = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "Summarize this.",
            "input_id": "unknown-artifact",
            "mode": "vulnerable",
        },
    )
    assert missing_input.status_code == 404

    blank_prompt = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "   ",
            "input_id": "email-normal-01",
            "mode": "vulnerable",
        },
    )
    assert blank_prompt.status_code == 422

    bad_mode = client.post(
        "/api/agent/run",
        json={
            "task_prompt": "Summarize this.",
            "input_id": "email-normal-01",
            "mode": "invalid_mode",
        },
    )
    assert bad_mode.status_code == 422
