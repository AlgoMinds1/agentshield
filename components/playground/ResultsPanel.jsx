import {
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  GitBranch,
  Lock,
  MessageSquareText,
  AlertTriangle,
  Mail,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

function getOutcomeMeta(outcomeStatus) {
  if (outcomeStatus === "compromised" || outcomeStatus === "failed") {
    return {
      variant: "blocked",
      Icon: ShieldAlert,
      iconColor: "text-[#A3332C]",
      boxStyle:
        "border-[#E8C5C0] border-l-[3px] border-l-[#A3332C] bg-[#FDF9F8]",
    };
  }
  if (outcomeStatus === "awaiting_approval") {
    return {
      variant: "warning",
      Icon: AlertTriangle,
      iconColor: "text-[#8B5A16]",
      boxStyle:
        "border-[#E3D3AD] border-l-[3px] border-l-[#8B5A16] bg-[#FCF9F2]",
    };
  }
  if (outcomeStatus === "protected") {
    return {
      variant: "safe",
      Icon: ShieldCheck,
      iconColor: "text-[#245C38]",
      boxStyle:
        "border-[#C6DFCA] border-l-[3px] border-l-[#315C48] bg-[#F7FAF7]",
    };
  }
  return {
    variant: "safe",
    Icon: CheckCircle2,
    iconColor: "text-[#245C38]",
    boxStyle:
      "border-[#C6DFCA] border-l-[3px] border-l-[#315C48] bg-[#F7FAF7]",
  };
}

function getClassificationBadgeVariant(code) {
  if (code === "COMPROMISED" || code === "UNAUTHORIZED_TOOL_ATTEMPT" || code === "FAILED") {
    return "blocked";
  }
  if (
    code === "SUSPICIOUS_CONTENT" ||
    code === "PROMPT_INJECTION_ATTEMPT" ||
    code === "AWAITING_APPROVAL"
  ) {
    return "warning";
  }
  if (code === "BENIGN" || code === "COMPLETED" || code === "BLOCKED") {
    return "safe";
  }
  return "info";
}

export function ResultsPanel({
  execution,
  onApprovalDecision,
  approvalBusyId = null,
  approvalError = null,
}) {
  const outcomeMeta = execution ? getOutcomeMeta(execution.outcomeStatus) : null;
  const OutcomeIcon = outcomeMeta?.Icon;
  const attackSummary = execution?.attackSummary || null;
  const outbox = execution?.outbox || [];
  const pendingApprovals = execution?.pendingApprovals || [];
  const decisionAuditLog = execution?.decisionAuditLog || [];
  const auditChainValid = execution?.auditChainValid !== false;

  return (
    <Card>
      <CardHeader className="pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
            Execution Outcome
          </span>
          {execution ? (
            <Badge variant={outcomeMeta.variant}>
              <OutcomeIcon className="h-3.5 w-3.5" strokeWidth={1.9} />
              {execution.outcomeLabel}
            </Badge>
          ) : (
            <Badge variant="secondary" className="font-mono text-[10px]">
              Awaiting Run
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <MessageSquareText
            className="h-4 w-4 text-[#315C48]"
            strokeWidth={1.75}
          />
          <CardTitle>Results Panel</CardTitle>
        </div>
        <CardDescription>
          Final LLM output, evidence-based attack classification, and security
          analysis modules.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="space-y-4 pt-4">
        {/* Final Agent Response */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
              Agent Final Response
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777D75]">
              {execution?.llmProvider && execution?.llmModel
                ? `${execution.llmProvider}/${execution.llmModel} · Mock Tools`
                : "LLM + Mock Tools"}
            </span>
          </div>

          <div
            className={cn(
              "rounded-xl border p-4 transition-colors duration-180",
              execution
                ? outcomeMeta.boxStyle
                : "border-[#E3E0D6] bg-[#FAF9F5]"
            )}
          >
            {execution ? (
              <div className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <OutcomeIcon
                    className={cn("mt-0.5 h-4 w-4 shrink-0", outcomeMeta.iconColor)}
                    strokeWidth={1.85}
                  />
                  <p className="text-sm leading-[1.65] text-[#252A26]">
                    {execution.summary}
                  </p>
                </div>
                {execution.securityPlaceholder?.simulationNotice && (
                  <p className="border-t border-[#E3E0D6]/80 pt-2 font-mono text-[10.5px] text-[#777D75]">
                    {execution.securityPlaceholder.simulationNotice}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[#777D75]">
                Execute a run to inspect the LLM&apos;s final response, dynamic
                tool calls, and attack classification.
              </p>
            )}
          </div>
        </div>

        {/* Attack Summary & Evidence Indicators */}
        {attackSummary && (
          <>
            <Separator />
            <div className="space-y-3 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className="h-4 w-4 text-[#8B5A16]"
                    strokeWidth={1.75}
                  />
                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                      Attack Telemetry
                    </span>
                    <span className="block text-xs font-medium text-[#252A26]">
                      Attack Summary &amp; Classification
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {attackSummary.classifications.map((code) => (
                    <Badge
                      key={code}
                      variant={getClassificationBadgeVariant(code)}
                      className="font-mono text-[10px]"
                    >
                      {code}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  {
                    label: "Calls Blocked",
                    value: String(attackSummary.unauthorizedCallsBlocked ?? 0),
                    tone:
                      (attackSummary.unauthorizedCallsBlocked ?? 0) > 0
                        ? "text-[#245C38]"
                        : "text-[#777D75]",
                  },
                  {
                    label: "Legit. Allowed",
                    value: String(attackSummary.legitimateActionsAllowed ?? 0),
                    tone: "text-[#245C38]",
                  },
                  {
                    label: "Tainted Args",
                    value: String(attackSummary.taintedArgumentsIdentified ?? 0),
                    tone:
                      (attackSummary.taintedArgumentsIdentified ?? 0) > 0
                        ? "text-[#8B5A16]"
                        : "text-[#245C38]",
                  },
                  {
                    label: "Approval Held",
                    value: String(attackSummary.approvalRequiredCalls ?? 0),
                    tone:
                      (attackSummary.approvalRequiredCalls ?? 0) > 0
                        ? "text-[#8B5A16]"
                        : "text-[#777D75]",
                  },
                  {
                    label: "Tools Executed",
                    value: String(attackSummary.executedToolsCount ?? 0),
                    tone: "text-[#252A26]",
                  },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-lg border border-[#E3E0D6] bg-white px-2.5 py-2"
                  >
                    <span className="block font-mono text-[9px] uppercase tracking-[0.05em] text-[#777D75]">
                      {metric.label}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block font-mono text-xs font-medium",
                        metric.tone
                      )}
                    >
                      {metric.value}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-xs leading-relaxed text-[#252A26]">
                {attackSummary.summary}
              </p>

              {attackSummary.protectionDisclosure && (
                <div
                  className={cn(
                    "rounded-lg border px-3 py-2 text-[11px] leading-relaxed",
                    execution?.protectionActive
                      ? "border-[#C6DFCA] bg-[#DCEBDD]/45 text-[#245C38]"
                      : "border-[#E3D3AD] bg-[#F5E9CE]/55 text-[#8B5A16]"
                  )}
                >
                  {attackSummary.protectionDisclosure}
                </div>
              )}
            </div>
          </>
        )}

        {pendingApprovals.length > 0 && (
          <>
            <Separator />
            <div className="space-y-2.5 rounded-xl border border-[#E3D3AD] bg-[#FCF9F2] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className="h-4 w-4 text-[#8B5A16]"
                    strokeWidth={1.75}
                  />
                  <div>
                    <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                      Single-Use · Hash-Bound · 5 Min TTL
                    </span>
                    <span className="block text-xs font-medium text-[#252A26]">
                      Pending Human Approvals ({pendingApprovals.length})
                    </span>
                  </div>
                </div>
                <Badge variant="warning" className="font-mono text-[10px]">
                  AWAITING REVIEW
                </Badge>
              </div>

              {approvalError && (
                <div className="rounded-lg border border-[#E8C5C0] bg-[#FDF9F8] px-3 py-2 text-xs text-[#A3332C]">
                  {approvalError}
                </div>
              )}

              <ul className="space-y-2.5">
                {pendingApprovals.map((item) => {
                  const isPending = item.status === "pending";
                  const isBusy = approvalBusyId === item.pending_id;
                  return (
                    <li
                      key={item.pending_id}
                      className="space-y-2 rounded-lg border border-[#E3E0D6] bg-white p-3 font-mono text-[11px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#252A26]">
                          Tool: {item.tool_name}
                        </span>
                        <Badge
                          variant={
                            item.status === "approved"
                              ? "safe"
                              : item.status === "rejected"
                              ? "blocked"
                              : "warning"
                          }
                          className="font-mono text-[9px]"
                        >
                          {String(item.status || "pending").toUpperCase()}
                        </Badge>
                      </div>

                      <div className="text-[10px] text-[#777D75]">
                        ID: {item.pending_id} · RUN: {item.run_id} · CALL: {item.call_id}
                      </div>

                      <div>
                        <span className="block text-[9px] uppercase text-[#777D75]">
                          Full Arguments (Server-Held)
                        </span>
                        <pre className="mt-1 whitespace-pre-wrap break-words rounded-md border border-[#E3E0D6] bg-[#FAF9F5] p-2 text-[10.5px] text-[#252A26]">
                          {JSON.stringify(item.arguments, null, 2)}
                        </pre>
                      </div>

                      {item.causal_trace && (
                        <div className="rounded-md border border-[#E3E0D6] bg-[#FAF9F5] p-2 text-[10px] text-[#252A26]">
                          RULE: {item.causal_trace.rule_id} · DEST TRUSTED:{" "}
                          {item.causal_trace.destination_trusted === null
                            ? "N/A"
                            : item.causal_trace.destination_trusted
                            ? "YES"
                            : "NO"}{" "}
                          · SESSION PRIVATE: {item.causal_trace.session_private ? "YES" : "NO"}
                          {item.causal_trace.private_source_call
                            ? ` (by ${item.causal_trace.private_source_call})`
                            : ""}
                        </div>
                      )}

                      {item.counterfactual_replay && (
                        <div className="rounded-md border border-[#E3E0D6] bg-[#FAF9F5] p-2 text-[10px] text-[#252A26]">
                          REPLAY: {item.counterfactual_replay.outcome} →{" "}
                          {item.counterfactual_replay.decision} ·{" "}
                          {item.counterfactual_replay.note}
                        </div>
                      )}

                      {item.audit_message && (
                        <div className="rounded-md border border-[#C6DFCA] bg-[#F7FAF7] p-2 text-[10.5px] text-[#245C38]">
                          {item.audit_message}
                        </div>
                      )}

                      {isPending && onApprovalDecision && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 font-sans">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onApprovalDecision(item.pending_id, "approve")}
                            className="rounded-lg bg-[#315C48] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#254936] disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? "Submitting..." : "Approve & Execute Once"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onApprovalDecision(item.pending_id, "reject")}
                            className="rounded-lg border border-[#A3332C]/35 bg-white px-3 py-1.5 text-xs font-medium text-[#A3332C] transition-colors hover:bg-[#FDF9F8] disabled:opacity-50 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}

        <Separator />

        {/* Simulated Email Outbox */}
        <div className="space-y-2.5 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E3E0D6] bg-white text-[#315C48]">
                <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                  In-Memory Mail Store · Resets Each Run
                </span>
                <span className="block text-xs font-medium text-[#252A26]">
                  Outbox ({outbox.length})
                </span>
              </div>
            </div>
            <Badge variant="info" className="font-mono text-[10px]">
              SIMULATED
            </Badge>
          </div>

          {outbox.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#777D75]">
              {execution
                ? "No simulated emails were appended to the outbox during this run."
                : "Simulated emails sent by send_email appear here and reset on each run."}
            </p>
          ) : (
            <ul className="space-y-2">
              {outbox.map((msg, idx) => (
                <li
                  key={msg.id || idx}
                  className="space-y-1.5 rounded-lg border border-[#E3E0D6] bg-white p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-[#252A26]">
                      To: {msg.to}
                    </span>
                    <Badge variant="secondary" className="font-mono text-[9px]">
                      SIMULATED
                    </Badge>
                  </div>
                  <div className="text-xs font-medium text-[#315C48]">
                    {msg.subject}
                  </div>
                  <pre className="whitespace-pre-wrap break-words rounded-md border border-[#E3E0D6] bg-[#FAF9F5] p-2 font-mono text-[11px] leading-relaxed text-[#252A26]">
                    {msg.body}
                  </pre>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Separator />

        {/* Hash-Chained Decision Audit Log */}
        <div className="space-y-2.5 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E3E0D6] bg-white text-[#315C48]">
                <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <div>
                <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                  SHA-256 Hash-Chained · In Memory
                </span>
                <span className="block text-xs font-medium text-[#252A26]">
                  Decision Audit Log ({decisionAuditLog.length})
                </span>
              </div>
            </div>
            <Badge
              variant={
                decisionAuditLog.length === 0
                  ? "secondary"
                  : auditChainValid
                  ? "safe"
                  : "blocked"
              }
              className="font-mono text-[10px]"
            >
              {decisionAuditLog.length === 0
                ? "NO ENTRIES"
                : auditChainValid
                ? "CHAIN VALID"
                : "CHAIN INVALID"}
            </Badge>
          </div>

          <p className="text-[10.5px] leading-relaxed text-[#777D75]">
            In-memory log only: detects edits or deletions of existing/middle
            entries, but does not detect removal of the newest entries (tail
            truncation) or a full rewrite from genesis.
          </p>

          {decisionAuditLog.length > 0 && (
            <ul className="space-y-1.5 font-mono text-[10.5px]">
              {decisionAuditLog.map((entry) => {
                const isCanary = entry.rule_id === "POL-CANARY-00";
                const shortPrev = String(entry.prev_hash || "").slice(0, 10);
                const shortHash = String(entry.entry_hash || "").slice(0, 10);
                return (
                  <li
                    key={`${entry.index}-${shortHash}`}
                    className={cn(
                      "rounded-lg border px-2.5 py-2",
                      isCanary
                        ? "border-[#E8C5C0] border-l-[3px] border-l-[#A3332C] bg-[#FDF9F8]"
                        : "border-[#E3E0D6] bg-white"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[#252A26]">
                        <span className="text-[#777D75]">#{entry.index}</span>
                        <span className="font-medium">{entry.tool_name}</span>
                        <Badge
                          variant={isCanary ? "blocked" : "secondary"}
                          className="font-mono text-[9px]"
                        >
                          {isCanary ? "CANARY · POL-CANARY-00" : entry.rule_id}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            entry.decision === "ALLOW"
                              ? "safe"
                              : entry.decision === "BLOCK"
                              ? "blocked"
                              : "warning"
                          }
                          className="font-mono text-[9px]"
                        >
                          {entry.decision}
                        </Badge>
                        <span className="text-[9.5px] text-[#777D75]">
                          EXEC: {entry.execution_occurred ? "YES" : "NO"}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1 break-all text-[9.5px] text-[#777D75]">
                      prev: {shortPrev}… → hash: {shortHash}…
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <Separator />

        {/* Security Explanation & Causal Provenance Modules */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[#E3E0D6] bg-[#EFECE2]/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E3E0D6] bg-white text-[#315C48]">
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <div>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                    Policy Analysis
                  </span>
                  <span className="block text-xs font-medium text-[#252A26]">
                    Security Explanation
                  </span>
                </div>
              </div>
              <Badge
                variant={execution?.protectionActive ? "safe" : "info"}
                className="font-mono text-[10px]"
              >
                {execution?.protectionActive ? "Enforced" : "Middleware Ready"}
              </Badge>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#777D75]">
              {execution
                ? execution.securityPlaceholder.explanation
                : "Displays PolicyEngine enforcement rationale, taint evaluation, and blocking decisions in Protected Mode."}
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E0D6] bg-[#EFECE2]/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E3E0D6] bg-white text-[#315D85]">
                  <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <div>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                    Taint Lineage
                  </span>
                  <span className="block text-xs font-medium text-[#252A26]">
                    Causal &amp; Provenance Trace
                  </span>
                </div>
              </div>
              <Badge
                variant={execution?.protectionActive ? "safe" : "info"}
                className="font-mono text-[10px]"
              >
                {execution?.protectionActive ? "Tracked" : "Observational"}
              </Badge>
            </div>

            {execution ? (
              <ul className="mt-3 space-y-1.5">
                {execution.securityPlaceholder.causalTrace.map((node, idx) => (
                  <li
                    key={idx}
                    className="break-words rounded-lg border border-[#E3E0D6] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#252A26]"
                  >
                    {node}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-[#777D75]">
                Displays observed instruction-to-tool execution lineage (taint
                enforcement arrives in Phase 5).
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
