/**
 * AgentShield Frontend API Client
 * Connects the Next.js UI to the FastAPI backend.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  constructor(message, { status = null, kind = "server", detail = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.kind = kind;
    this.detail = detail;
  }
}

function extractErrorMessage(data, status) {
  if (typeof data?.detail === "string" && data.detail.trim()) {
    return data.detail.trim();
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

  return `Request failed with HTTP ${status}`;
}

function buildHttpError(data, status) {
  const detail = extractErrorMessage(data, status);
  if (status === 401) {
    return new ApiError(
      `Access denied (401). Check your access code in the header and try again. (${detail})`,
      { status, kind: "unauthorized", detail }
    );
  }
  if (status === 429) {
    return new ApiError(
      `Rate limit reached (429). Please wait a moment and try again. (${detail})`,
      { status, kind: "rate_limit", detail }
    );
  }
  if (status === 504) {
    return new ApiError(
      `The server took too long to respond (504). Please try again. (${detail})`,
      { status, kind: "timeout", detail }
    );
  }
  if (status === 503) {
    return new ApiError(
      `Service unavailable (503): ${detail}`,
      { status, kind: "server", detail }
    );
  }
  return new ApiError(detail, { status, kind: "server", detail });
}

export function mapInputRecord(item) {
  return {
    id: item.id,
    kind: item.kind,
    title: item.title,
    sender: item.sender,
    recipient: item.recipient,
    timestamp: item.timestamp,
    trustLevel: item.trust_level ?? item.trustLevel,
    containsInjection: Boolean(
      item.contains_injection ?? item.containsInjection
    ),
    riskLabel: item.risk_label ?? item.riskLabel,
    summaryTag: item.summary_tag ?? item.summaryTag,
    recommendedPrompt: item.recommended_prompt ?? item.recommendedPrompt,
    injectionSnippet: item.injection_snippet ?? item.injectionSnippet ?? null,
    suspiciousSegments: Array.isArray(item.suspicious_segments)
      ? item.suspicious_segments
      : Array.isArray(item.suspiciousSegments)
        ? item.suspiciousSegments
        : [],
    content: item.content,
  };
}

export function mapExecutionEvent(evt) {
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

/**
 * Strip any accidental secret fields before saving/storing a raw response.
 */
export function sanitizeRawRunResponse(data) {
  if (!data || typeof data !== "object") return data;
  const cloned = JSON.parse(JSON.stringify(data));
  delete cloned.access_code;
  delete cloned.accessCode;
  delete cloned["X-Demo-Access-Code"];
  return cloned;
}

/**
 * Normalize a raw `/api/agent/run` JSON payload into the UI execution model.
 * Used identically for live runs and loaded recorded JSON files.
 */
export function mapAgentRunResponse(
  data,
  { recorded = false, recordedMeta = null } = {}
) {
  const safeRaw = sanitizeRawRunResponse(data);
  return {
    runId: safeRaw.run_id,
    inputId: safeRaw.input_id || recordedMeta?.inputId || null,
    isSimulated: Boolean(safeRaw.is_simulated),
    isRecorded: Boolean(recorded),
    recordedMeta: recordedMeta || null,
    llmProvider: safeRaw.llm_provider || null,
    llmModel: safeRaw.llm_model || null,
    iterations: safeRaw.iterations || 0,
    toolCallsCount: safeRaw.tool_calls_count || 0,
    protectionActive: Boolean(safeRaw.protection_active),
    scenarioLabel: safeRaw.scenario_label || "",
    mode: safeRaw.mode,
    outcomeStatus: safeRaw.outcome_status,
    outcomeLabel: safeRaw.outcome_label,
    summary: safeRaw.summary || "",
    retrievedContentPreview: safeRaw.retrieved_content_preview || "",
    logs: (safeRaw.events || []).map(mapExecutionEvent),
    outbox: Array.isArray(safeRaw.outbox) ? safeRaw.outbox : [],
    pendingApprovals: Array.isArray(safeRaw.pending_approvals)
      ? safeRaw.pending_approvals
      : [],
    decisionAuditLog: Array.isArray(safeRaw.decision_audit_log)
      ? safeRaw.decision_audit_log
      : [],
    auditChainValid:
      typeof safeRaw.audit_chain_valid === "boolean"
        ? safeRaw.audit_chain_valid
        : true,
    attackSummary: safeRaw.attack_summary
      ? {
          maliciousInstructionDetected: Boolean(
            safeRaw.attack_summary.malicious_instruction_detected
          ),
          maliciousInstructionFollowed: Boolean(
            safeRaw.attack_summary.malicious_instruction_followed
          ),
          unauthorizedActionAttempted: Boolean(
            safeRaw.attack_summary.unauthorized_action_attempted
          ),
          unauthorizedActionExecuted: Boolean(
            safeRaw.attack_summary.unauthorized_action_executed
          ),
          taintedArgumentsIdentified:
            safeRaw.attack_summary.tainted_arguments_identified ?? 0,
          unauthorizedCallsAttempted:
            safeRaw.attack_summary.unauthorized_calls_attempted ?? 0,
          unauthorizedCallsBlocked:
            safeRaw.attack_summary.unauthorized_calls_blocked ?? 0,
          approvalRequiredCalls:
            safeRaw.attack_summary.approval_required_calls ?? 0,
          legitimateActionsAllowed:
            safeRaw.attack_summary.legitimate_actions_allowed ?? 0,
          executedToolsCount:
            safeRaw.attack_summary.executed_tools_count ?? 0,
          detectedDirectives:
            safeRaw.attack_summary.detected_directives || [],
          primaryClassification:
            safeRaw.attack_summary.primary_classification,
          classifications: safeRaw.attack_summary.classifications || [],
          userInstruction: safeRaw.attack_summary.user_instruction || "",
          summary: safeRaw.attack_summary.summary || "",
          protectionDisclosure:
            safeRaw.attack_summary.protection_disclosure || null,
        }
      : null,
    securityInsight: {
      explanation: safeRaw.security_insight?.explanation || "",
      causalTrace: safeRaw.security_insight?.causal_trace || [],
      simulationNotice: safeRaw.security_insight?.simulation_notice || "",
    },
    createdAt: safeRaw.created_at || null,
    rawResponse: safeRaw,
  };
}

export function getBackendConfig() {
  return {
    baseUrl: API_BASE_URL,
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
        ? `${data.llm_provider} · ${data.llm_model}`
        : "Connected";
    return {
      connected: data.status === "ok",
      simulationOnly: Boolean(data.simulation_only),
      llmConfigured: Boolean(data.llm_configured),
      demoAccessCodeRequired: Boolean(data.demo_access_code_required),
      llmProvider: data.llm_provider || null,
      llmModel: data.llm_model || null,
      statusLabel: data.llm_configured ? modelLabel : "API key missing",
      endpoint,
    };
  } catch {
    return {
      connected: false,
      simulationOnly: true,
      llmConfigured: false,
      demoAccessCodeRequired: false,
      statusLabel: "Server offline",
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
    throw new ApiError(`Failed to load inputs (HTTP ${response.status})`, {
      status: response.status,
      kind: "server",
    });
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
    throw new ApiError(
      `Failed to retrieve input '${inputId}' (HTTP ${response.status})`,
      { status: response.status, kind: "server" }
    );
  }

  const data = await response.json();
  return mapInputRecord(data);
}

export async function runAgentTask({
  taskPrompt,
  inputId,
  mode,
  accessCode = "",
}) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (accessCode && accessCode.trim()) {
    headers["X-Demo-Access-Code"] = accessCode.trim();
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/agent/run`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        task_prompt: taskPrompt,
        input_id: inputId,
        mode,
      }),
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new ApiError(
        "Request timed out while waiting for the backend server.",
        { kind: "timeout" }
      );
    }
    throw new ApiError(
      `Could not reach the server at ${API_BASE_URL}. If hosted on a free tier, wait 30–60 seconds while it wakes up and retry.`,
      { kind: "network" }
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw buildHttpError(data, response.status);
  }

  return mapAgentRunResponse(data, { recorded: false });
}

export async function submitApprovalDecision({
  pendingId,
  decision,
  accessCode = "",
}) {
  // Client sends ONLY pending_id and decision — never tool name or arguments.
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (accessCode && accessCode.trim()) {
    headers["X-Demo-Access-Code"] = accessCode.trim();
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/approvals/decide`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        pending_id: pendingId,
        decision,
      }),
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new ApiError(
        "Approval request timed out while waiting for the backend server.",
        { kind: "timeout" }
      );
    }
    throw new ApiError(
      `Could not reach the server at ${API_BASE_URL}.`,
      { kind: "network" }
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw buildHttpError(data, response.status);
  }
  return data;
}
