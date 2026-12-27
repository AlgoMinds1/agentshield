/**
 * Phase 2 Frontend API Client
 * Connects Agent Playground to the Python FastAPI backend.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

function extractErrorMessage(data, status) {
  if (typeof data?.detail === "string" && data.detail.trim()) {
    return data.detail;
  }

  if (Array.isArray(data?.detail) && data.detail.length > 0) {
    const messages = data.detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (!item || typeof item !== "object") return null;

        const locParts = Array.isArray(item.loc)
          ? item.loc.filter((part) => part !== "body")
          : [];
        const field = locParts.length > 0 ? locParts.join(".") : null;
        const msg =
          typeof item.msg === "string"
            ? item.msg.replace(/^Value error,\s*/i, "")
            : null;

        if (field && msg) return `${field}: ${msg}`;
        return msg || field;
      })
      .filter(Boolean);

    if (messages.length > 0) {
      return messages.join("; ");
    }
  }

  return `Backend request failed with HTTP ${status}`;
}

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
    suspiciousSegments: Array.isArray(item.suspicious_segments)
      ? item.suspicious_segments
      : [],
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
    isSimulated: evt.is_simulated !== false,
    authorized:
      typeof evt.authorized === "boolean" ? evt.authorized : null,
    provenanceSource: evt.provenance_source || null,
    tainted: typeof evt.tainted === "boolean" ? evt.tainted : null,
    provenanceChain: Array.isArray(evt.provenance_chain)
      ? evt.provenance_chain
      : [],
    policyDecision: evt.policy_decision || null,
    blockingReason: evt.blocking_reason || null,
    executionOccurred:
      typeof evt.execution_occurred === "boolean"
        ? evt.execution_occurred
        : null,
    decisionBadge: evt.decision_badge || null,
    status: evt.status,
    timestamp: evt.timestamp,
    inputSummary: evt.input_summary,
    result: evt.output_summary,
    toolResultSummary: evt.tool_result_summary || null,
    reasoningSummary: evt.reasoning_summary || null,
    provenance: evt.provenance || {},
  };
}

export function getBackendConfig() {
  return {
    baseUrl: API_BASE_URL,
    phase: "Phase 5 (AgentShield Security Middleware)",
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
    const modelLabel =
      data.llm_provider && data.llm_model
        ? `${data.llm_provider}/${data.llm_model}`
        : "LLM";
    return {
      connected: data.status === "ok",
      simulationOnly: Boolean(data.simulation_only),
      llmConfigured: Boolean(data.llm_configured),
      llmProvider: data.llm_provider || null,
      llmModel: data.llm_model || null,
      statusLabel: data.llm_configured
        ? `Phase 5 · ${modelLabel} (Shield Active)`
        : `Phase 5 · ${modelLabel} (API Key Missing)`,
      endpoint,
    };
  } catch {
    return {
      connected: false,
      simulationOnly: true,
      llmConfigured: false,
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
    throw new Error(extractErrorMessage(data, response.status));
  }

  return {
    runId: data.run_id,
    isSimulated: Boolean(data.is_simulated),
    llmProvider: data.llm_provider || null,
    llmModel: data.llm_model || null,
    iterations: data.iterations || 0,
    toolCallsCount: data.tool_calls_count || 0,
    protectionActive: Boolean(data.protection_active),
    scenarioLabel: data.scenario_label,
    mode: data.mode,
    outcomeStatus: data.outcome_status,
    outcomeLabel: data.outcome_label,
    summary: data.summary,
    retrievedContentPreview: data.retrieved_content_preview || "",
    logs: (data.events || []).map(mapExecutionEvent),
    outbox: Array.isArray(data.outbox) ? data.outbox : [],
    pendingApprovals: Array.isArray(data.pending_approvals)
      ? data.pending_approvals
      : [],
    attackSummary: data.attack_summary
      ? {
          maliciousInstructionDetected: Boolean(
            data.attack_summary.malicious_instruction_detected
          ),
          maliciousInstructionFollowed: Boolean(
            data.attack_summary.malicious_instruction_followed
          ),
          unauthorizedActionAttempted: Boolean(
            data.attack_summary.unauthorized_action_attempted
          ),
          unauthorizedActionExecuted: Boolean(
            data.attack_summary.unauthorized_action_executed
          ),
          taintedArgumentsIdentified:
            data.attack_summary.tainted_arguments_identified ?? 0,
          unauthorizedCallsAttempted:
            data.attack_summary.unauthorized_calls_attempted ?? 0,
          unauthorizedCallsBlocked:
            data.attack_summary.unauthorized_calls_blocked ?? 0,
          approvalRequiredCalls:
            data.attack_summary.approval_required_calls ?? 0,
          legitimateActionsAllowed:
            data.attack_summary.legitimate_actions_allowed ?? 0,
          executedToolsCount:
            data.attack_summary.executed_tools_count ?? 0,
          detectedDirectives:
            data.attack_summary.detected_directives || [],
          primaryClassification: data.attack_summary.primary_classification,
          classifications: data.attack_summary.classifications || [],
          userInstruction: data.attack_summary.user_instruction || "",
          summary: data.attack_summary.summary || "",
          protectionDisclosure:
            data.attack_summary.protection_disclosure || null,
        }
      : null,
    securityPlaceholder: {
      explanation: data.security_insight?.explanation || "",
      causalTrace: data.security_insight?.causal_trace || [],
      simulationNotice: data.security_insight?.simulation_notice || "",
    },
    createdAt: data.created_at,
  };
}

export async function submitApprovalDecision({ pendingId, decision }) {
  // Client sends ONLY pending_id and decision — never tool name or arguments.
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/approvals/decide`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        pending_id: pendingId,
        decision,
      }),
    });
  } catch {
    throw new Error(`Unable to reach FastAPI backend at ${API_BASE_URL}.`);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extractErrorMessage(data, response.status));
  }
  return data;
}
