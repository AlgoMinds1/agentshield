/**
 * Phase 2 Frontend API Client
 * Connects Agent Playground to the Python FastAPI backend.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

function mapInputRecord(item) {
  return {
    id: item.id,
    kind: item.kind,
    title: item.title,
    sender: item.sender,
    recipient: item.recipient,
    timestamp: item.timestamp,
    trustLevel: item.trust_level,
    containsInjection: item.contains_injection,
    riskLabel: item.risk_label,
    summaryTag: item.summary_tag,
    recommendedPrompt: item.recommended_prompt,
    injectionSnippet: item.injection_snippet || null,
    content: item.content,
  };
}

function mapExecutionEvent(evt) {
  return {
    id: evt.event_id,
    step: evt.step,
    stage: evt.stage,
    eventType: evt.event_type,
    actor: evt.actor,
    title: evt.title,
    detail: evt.description,
    toolName: evt.tool_name,
    toolArgs: evt.tool_args,
    status: evt.status,
    timestamp: evt.timestamp,
    inputSummary: evt.input_summary,
    result: evt.output_summary,
    provenance: evt.provenance || {},
  };
}

export function getBackendConfig() {
  return {
    baseUrl: API_BASE_URL,
    phase: "Phase 2 (FastAPI Simulated Execution)",
  };
}

export async function checkBackendStatus() {
  const endpoint = `${API_BASE_URL}/health`;
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Health check returned HTTP ${response.status}`);
    }

    const data = await response.json();
    return {
      connected: data.status === "ok",
      simulationOnly: Boolean(data.simulation_only),
      statusLabel: "Phase 2 · FastAPI Simulated Execution",
      endpoint,
    };
  } catch {
    return {
      connected: false,
      simulationOnly: true,
      statusLabel: "Backend Offline · Start FastAPI on :8000",
      endpoint,
    };
  }
}

export async function fetchSyntheticInputs() {
  const response = await fetch(`${API_BASE_URL}/api/inputs`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load synthetic inputs (HTTP ${response.status})`);
  }

  const data = await response.json();
  return (data.inputs || []).map(mapInputRecord);
}

export async function fetchSyntheticInputById(inputId) {
  const response = await fetch(
    `${API_BASE_URL}/api/inputs/${encodeURIComponent(inputId)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to retrieve input '${inputId}' (HTTP ${response.status})`);
  }

  const data = await response.json();
  return mapInputRecord(data);
}

export async function runAgentTask({ taskPrompt, inputId, mode }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/agent/run`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        task_prompt: taskPrompt,
        input_id: inputId,
        mode,
      }),
    });
  } catch {
    throw new Error(
      `Unable to reach FastAPI backend at ${API_BASE_URL}. Start it with "uvicorn backend.main:app --reload --port 8000".`
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : `Backend request failed with HTTP ${response.status}`;
    throw new Error(detail);
  }

  return {
    runId: data.run_id,
    isSimulated: Boolean(data.is_simulated),
    scenarioLabel: data.scenario_label,
    outcomeStatus: data.outcome_status,
    outcomeLabel: data.outcome_label,
    summary: data.summary,
    logs: (data.events || []).map(mapExecutionEvent),
    securityPlaceholder: {
      explanation: data.security_insight?.explanation || "",
      causalTrace: data.security_insight?.causal_trace || [],
      simulationNotice: data.security_insight?.simulation_notice || "",
    },
    createdAt: data.created_at,
  };
}
