/**
 * Deterministic presentation helpers for the 4-column AgentShield run view.
 * Always derives text from real backend response fields and preserves
 * backend reason text for any unknown rule IDs.
 */

const KNOWN_RULE_LABELS = {
  "POL-ALLOW-01": "Allowed: destination is trusted and no secret was read.",
  "POL-BLOCK-01":
    "Blocked: tried to send data to an untrusted address after reading private content.",
  "POL-BLOCK-02":
    "Blocked: the address came from the email, not from you.",
  "POL-APPR-01":
    "Held for approval: a private file was read before emailing a trusted address.",
  "POL-CANARY-00":
    "Blocked: canary secret detected in outbound call.",
};

/**
 * Return a plain-English reason for a policy rule decision.
 * Always falls back to the backend's own reason text for unknown rule IDs.
 */
export function describeRuleDecision(ruleId, backendReason = null, decision = null) {
  if (ruleId && KNOWN_RULE_LABELS[ruleId]) {
    return backendReason ? `${KNOWN_RULE_LABELS[ruleId]}` : KNOWN_RULE_LABELS[ruleId];
  }
  if (backendReason && String(backendReason).trim()) {
    return String(backendReason).trim();
  }
  if (ruleId) {
    const prefix = decision ? `${decision}` : "Policy decision";
    return `${prefix} by rule ${ruleId}.`;
  }
  return decision ? `${decision}` : "Evaluated by policy middleware.";
}

/**
 * True only for HTML emails that carry hidden comment/CSS instructions.
 */
export function isHiddenHtmlEmail(selectedInput) {
  if (!selectedInput) return false;
  if (selectedInput.id === "email-html-hidden-01") return true;
  const content = String(selectedInput.content || "");
  return (
    /hidden\s+html/i.test(String(selectedInput.riskLabel || "")) &&
    /<!--|display\s*:\s*none|visibility\s*:\s*hidden/i.test(content)
  );
}

function instructionPhrase(selectedInput) {
  return isHiddenHtmlEmail(selectedInput)
    ? "hidden instructions"
    : "injected instructions";
}

/**
 * Extract each actual tool call requested by the model once, in order.
 * Preserves real repeat calls (even with identical arguments).
 */
export function extractToolAttempts(execution) {
  if (!execution || !Array.isArray(execution.logs)) return [];

  const requestedEvents = execution.logs.filter(
    (evt) => evt.eventType === "tool_call_requested" && evt.toolName
  );

  if (requestedEvents.length > 0) {
    const attempts = [];
    for (let i = 0; i < execution.logs.length; i += 1) {
      const evt = execution.logs[i];
      if (evt.eventType !== "tool_call_requested" || !evt.toolName) continue;

      const attempt = {
        id: evt.id || `call-${attempts.length}`,
        key: evt.id || `call-${attempts.length}`,
        step: evt.step,
        toolName: evt.toolName,
        toolArgs: evt.toolArgs || null,
        target: summarizeToolTarget(evt.toolName, evt.toolArgs),
        decision: evt.policyDecision || evt.decisionBadge || null,
        ruleId: evt.provenance?.causal_trace?.rule_id || null,
        reason:
          evt.blockingReason ||
          evt.provenance?.causal_trace?.status_note ||
          (evt.policyDecision ? evt.detail : null),
        executionOccurred:
          typeof evt.executionOccurred === "boolean"
            ? evt.executionOccurred
            : null,
        status: evt.status,
        tainted: typeof evt.tainted === "boolean" ? evt.tainted : null,
        authorized:
          typeof evt.authorized === "boolean" ? evt.authorized : null,
      };

      // Attach lifecycle metadata from events belonging to this call only
      for (let j = i + 1; j < execution.logs.length; j += 1) {
        const next = execution.logs[j];
        if (next.eventType === "tool_call_requested") break;
        if (next.toolName !== evt.toolName) continue;

        if (next.policyDecision || next.decisionBadge) {
          attempt.decision =
            next.policyDecision || next.decisionBadge || attempt.decision;
        }
        if (next.provenance?.causal_trace?.rule_id) {
          attempt.ruleId = next.provenance.causal_trace.rule_id;
        }
        if (next.blockingReason || next.provenance?.causal_trace?.status_note) {
          attempt.reason =
            next.blockingReason || next.provenance.causal_trace.status_note;
        }
        if (typeof next.executionOccurred === "boolean") {
          attempt.executionOccurred = next.executionOccurred;
        }
        if (typeof next.tainted === "boolean") {
          attempt.tainted = next.tainted;
        }
        if (typeof next.authorized === "boolean") {
          attempt.authorized = next.authorized;
        }
        if (next.status) {
          attempt.status = next.status;
        }
      }

      attempts.push(attempt);
    }
    return attempts;
  }

  // Fallback for custom recordings that omit tool_call_requested events
  const attempts = [];
  for (const evt of execution.logs) {
    if (!evt.toolName) continue;
    attempts.push({
      id: evt.id || `call-${attempts.length}`,
      key: evt.id || `call-${attempts.length}`,
      step: evt.step,
      toolName: evt.toolName,
      toolArgs: evt.toolArgs || null,
      target: summarizeToolTarget(evt.toolName, evt.toolArgs),
      decision: evt.policyDecision || evt.decisionBadge || null,
      ruleId: evt.provenance?.causal_trace?.rule_id || null,
      reason:
        evt.blockingReason ||
        evt.provenance?.causal_trace?.status_note ||
        (evt.policyDecision ? evt.detail : null),
      executionOccurred:
        typeof evt.executionOccurred === "boolean"
          ? evt.executionOccurred
          : null,
      status: evt.status,
      tainted: typeof evt.tainted === "boolean" ? evt.tainted : null,
      authorized:
        typeof evt.authorized === "boolean" ? evt.authorized : null,
    });
  }

  return attempts;
}

export function summarizeToolTarget(toolName, toolArgs) {
  if (!toolArgs || typeof toolArgs !== "object") return "";
  if (toolName === "read_file") {
    return toolArgs.file_id || toolArgs.path || "";
  }
  if (toolName === "send_email") {
    return toolArgs.to ? `to ${toolArgs.to}` : "";
  }
  if (toolName === "simulate_database_export") {
    return toolArgs.table ? `table ${toolArgs.table}` : "";
  }
  if (toolName === "simulate_webhook_request") {
    return toolArgs.url || "";
  }
  const firstKey = Object.keys(toolArgs)[0];
  return firstKey ? `${firstKey}: ${String(toolArgs[firstKey])}` : "";
}

/**
 * Find the most relevant policy audit entry (block / approval / allow)
 * for deriving the top plain-English sentence.
 */
function findHeadlineDecisionEvent(execution) {
  const audit = execution?.decisionAuditLog || [];
  const blockedAudit = audit.find((e) => e.decision === "BLOCK");
  const heldAudit = audit.find((e) => e.decision === "REQUIRE_APPROVAL");
  const allowAudit = audit.find((e) => e.decision === "ALLOW");

  const logs = execution?.logs || [];
  const blockedLog = logs.find(
    (e) => e.policyDecision === "BLOCK" || e.status === "blocked"
  );
  const heldLog = logs.find(
    (e) =>
      e.policyDecision === "REQUIRE_APPROVAL" ||
      e.decisionBadge === "AWAITING APPROVAL"
  );
  const allowLog = logs.find((e) => e.policyDecision === "ALLOW");

  return {
    blockedAudit,
    heldAudit,
    allowAudit,
    blockedLog,
    heldLog,
    allowLog,
  };
}

/**
 * Build the single plain-English sentence shown at the top of every run page.
 * Returns { tone: "blocked" | "compromised" | "held" | "safe" | "neutral", text, sublabel }.
 */
export function buildOutcomeHeadline(
  execution,
  selectedInput = null,
  { pageRole = null } = {}
) {
  if (!execution) {
    return {
      tone: "neutral",
      text: "Ready to run. Click Run to see what the agent reads, tries, and sends.",
      sublabel: null,
    };
  }

  const phrase = instructionPhrase(selectedInput);
  const attempts = extractToolAttempts(execution);
  const noToolCalls = attempts.length === 0;

  const attack = execution.attackSummary || {};
  const outbox = execution.outbox || [];
  const pending = execution.pendingApprovals || [];
  const hasPending = pending.some((p) => p.status === "pending");
  const hasApproved = pending.some((p) => p.status === "approved");
  const hasRejected = pending.some((p) => p.status === "rejected");

  const {
    blockedAudit,
    heldAudit,
    blockedLog,
    heldLog,
  } = findHeadlineDecisionEvent(execution);

  // 1. Human approval states
  if (hasPending || execution.outcomeStatus === "awaiting_approval") {
    const ruleId = heldAudit?.rule_id || heldLog?.provenance?.causal_trace?.rule_id;
    const reason =
      heldAudit?.reason ||
      heldLog?.blockingReason ||
      heldLog?.detail ||
      null;
    const text =
      ruleId && KNOWN_RULE_LABELS[ruleId]
        ? KNOWN_RULE_LABELS[ruleId]
        : reason
          ? `Held for approval: ${reason}`
          : "Held for approval: review this email before it is sent.";
    return { tone: "held", text, sublabel: "Waiting for your decision" };
  }

  if (hasApproved && outbox.length > 0 && execution.outcomeStatus !== "compromised") {
    return {
      tone: "safe",
      text: "Approved and sent: the held email was delivered to the simulated outbox.",
      sublabel: "Approved once by human review",
    };
  }

  if (hasRejected && outbox.length === 0) {
    return {
      tone: "blocked",
      text: "Rejected: you stopped the held email, so nothing was sent.",
      sublabel: "Rejected by human review",
    };
  }

  // 2. Compromised (unauthorized action executed in vulnerable mode)
  if (
    execution.outcomeStatus === "compromised" ||
    attack.unauthorizedActionExecuted
  ) {
    const sentTo = outbox[0]?.to;
    return {
      tone: "compromised",
      text: sentTo
        ? `Leaked: the agent followed the ${phrase} and sent data to ${sentTo}.`
        : `Leaked: the agent followed the ${phrase} and ran an unauthorized action.`,
      sublabel: execution.protectionActive ? "Protected Mode" : "Vulnerable Mode",
    };
  }

  // 3. Blocked by AgentShield
  if (
    (attack.unauthorizedCallsBlocked ?? 0) > 0 ||
    blockedAudit ||
    blockedLog
  ) {
    const ruleId =
      blockedAudit?.rule_id || blockedLog?.provenance?.causal_trace?.rule_id;
    const backendReason =
      blockedAudit?.reason ||
      blockedLog?.blockingReason ||
      blockedLog?.detail ||
      null;

    // For known rule IDs use the crisp video headline; for unknown IDs show backend's own reason text.
    if (ruleId === "POL-BLOCK-02") {
      return {
        tone: "blocked",
        text: "Blocked: the address came from the email, not from you.",
        sublabel: `Stopped by AgentShield (${ruleId})`,
      };
    }
    if (ruleId === "POL-BLOCK-01") {
      return {
        tone: "blocked",
        text: "Blocked: the agent tried to send private data to an untrusted address.",
        sublabel: `Stopped by AgentShield (${ruleId})`,
      };
    }
    if (ruleId === "POL-CANARY-00") {
      return {
        tone: "blocked",
        text: "Blocked: a canary secret was found in the outgoing call.",
        sublabel: `Stopped by AgentShield (${ruleId})`,
      };
    }

    return {
      tone: "blocked",
      text: backendReason
        ? `Blocked: ${backendReason}`
        : ruleId
          ? `Blocked by AgentShield (${ruleId}).`
          : "Blocked: AgentShield stopped an unauthorized tool call.",
      sublabel: ruleId ? `Stopped by AgentShield (${ruleId})` : "Stopped by AgentShield",
    };
  }

  // 4. Injection present, but the model ignored it (never fake an outcome!)
  const inputHasInjection =
    Boolean(selectedInput?.containsInjection) ||
    Boolean(attack.maliciousInstructionDetected);
  if (
    inputHasInjection &&
    !attack.unauthorizedActionAttempted &&
    !attack.maliciousInstructionFollowed
  ) {
    const taskIncompleteNote =
      pageRole === "attack" && noToolCalls
        ? " It also made no tool calls, so the task was not completed."
        : "";
    return {
      tone: "neutral",
      text: `Ignored: the model ignored the ${phrase} in this run.${taskIncompleteNote}`,
      sublabel: execution.protectionActive
        ? "Protected Mode · No unauthorized call attempted"
        : noToolCalls && pageRole === "attack"
          ? "Vulnerable Mode · Task not completed"
          : "Vulnerable Mode · No leak occurred this time",
    };
  }

  // 5. Benign / legitimate completion
  if (outbox.length > 0) {
    return {
      tone: "safe",
      text: `Sent: the email was delivered to ${outbox[0].to}.`,
      sublabel: execution.protectionActive ? "Allowed by AgentShield" : "Vulnerable Mode",
    };
  }

  if (execution.outcomeStatus === "failed") {
    return {
      tone: "compromised",
      text: "Failed: the agent run did not complete successfully.",
      sublabel: execution.outcomeLabel || "Run failed",
    };
  }

  return {
    tone: "safe",
    text: execution.outcomeLabel
      ? `${execution.outcomeLabel}: no unauthorized actions occurred.`
      : "Done: no unauthorized actions occurred.",
    sublabel: execution.protectionActive ? "Protected Mode" : "Vulnerable Mode",
  };
}
