"use client";

import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Ban,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { describeRuleDecision } from "@/lib/runPresentation";
import { cn } from "@/lib/utils";

function decisionStyle(decision) {
  const code = String(decision || "").toUpperCase();
  if (code === "BLOCK" || code === "BLOCKED") {
    return {
      variant: "blocked",
      label: "Blocked",
      Icon: Ban,
      cls: "border-[#E8C5C0] border-l-4 border-l-[#A3332C] bg-[#FDF9F8]",
    };
  }
  if (code === "REQUIRE_APPROVAL" || code === "AWAITING APPROVAL") {
    return {
      variant: "warning",
      label: "Held",
      Icon: AlertTriangle,
      cls: "border-[#E3D3AD] border-l-4 border-l-[#8B5A16] bg-[#FCF9F2]",
    };
  }
  if (code === "ALLOW" || code === "ALLOWED" || code === "EXECUTED") {
    return {
      variant: "safe",
      label: "Allowed",
      Icon: CheckCircle2,
      cls: "border-[#C6DFCA] border-l-4 border-l-[#315C48] bg-[#F7FAF7]",
    };
  }
  return {
    variant: "info",
    label: decision || "Evaluated",
    Icon: ShieldCheck,
    cls: "border-[#E3E0D6] bg-[#FAF9F5]",
  };
}

export function DecisionColumn({
  execution,
  isRunning = false,
  onApprovalDecision,
  approvalBusyId = null,
  approvalError = null,
}) {
  const auditEntries = execution?.decisionAuditLog || [];
  const pendingApprovals = execution?.pendingApprovals || [];
  const isRecorded = Boolean(execution?.isRecorded);

  return (
    <section className="flex min-h-[340px] max-h-[430px] flex-col rounded-2xl border border-[#E3E0D6] bg-white shadow-[0_1px_3px_rgba(37,42,38,0.04)]">
      <div className="flex items-center justify-between gap-2 border-b border-[#E3E0D6] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EFECE2] font-mono text-xs font-bold text-[#315C48]">
            3
          </span>
          <h2 className="truncate text-sm font-semibold text-[#252A26]">
            Decision
          </h2>
        </div>
        {execution && (
          <Badge
            variant={execution.protectionActive ? "safe" : "warning"}
            className="shrink-0 text-[11px]"
          >
            {execution.protectionActive ? "Shield On" : "Shield Off"}
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-3.5">
        {isRunning ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-[#777D75]">
            <Loader2 className="h-6 w-6 animate-spin text-[#315C48]" />
            <span>Evaluating policy rules…</span>
          </div>
        ) : !execution ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[#E3E0D6] bg-[#FAF9F5] p-4 text-center text-sm text-[#777D75]">
            AgentShield&apos;s decision will appear here.
          </div>
        ) : (
          <>
            {!execution.protectionActive && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E3D3AD] border-l-4 border-l-[#8B5A16] bg-[#FCF9F2] p-3 text-sm text-[#8B5A16]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Unprotected</p>
                  <p className="mt-0.5 text-xs leading-relaxed">
                    Vulnerable Mode does not block tool calls.
                  </p>
                </div>
              </div>
            )}

            {auditEntries.length > 0 && (
              <ul className="space-y-2">
                {auditEntries.map((entry, idx) => {
                  const style = decisionStyle(entry.decision);
                  const Icon = style.Icon;
                  const reasonText = describeRuleDecision(
                    entry.rule_id,
                    entry.reason,
                    entry.decision
                  );

                  return (
                    <li
                      key={`${entry.index ?? idx}-${entry.tool_name}`}
                      className={cn("rounded-xl border p-3", style.cls)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-xs font-semibold text-[#252A26]">
                          {entry.tool_name}
                        </span>
                        <Badge variant={style.variant} className="shrink-0 text-[11px]">
                          <Icon className="h-3 w-3" />
                          {style.label}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-sm leading-snug text-[#252A26]">
                        {reasonText}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Approval controls for held calls */}
            {pendingApprovals.length > 0 && (
              <div className="space-y-2">
                {approvalError && (
                  <div className="rounded-lg border border-[#E8C5C0] bg-[#FDF9F8] px-3 py-2 text-xs text-[#A3332C]">
                    {approvalError}
                  </div>
                )}

                {pendingApprovals.map((item) => {
                  const isPending = item.status === "pending";
                  const isBusy = approvalBusyId === item.pending_id;

                  return (
                    <div
                      key={item.pending_id}
                      className="rounded-xl border border-[#E3D3AD] bg-[#FCF9F2] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#252A26]">
                          {item.tool_name}
                        </span>
                        <Badge
                          variant={
                            item.status === "approved"
                              ? "safe"
                              : item.status === "rejected"
                                ? "blocked"
                                : "warning"
                          }
                          className="text-[11px]"
                        >
                          {String(item.status || "pending").toUpperCase()}
                        </Badge>
                      </div>

                      {item.arguments?.to && (
                        <p className="mt-1 font-mono text-xs text-[#4D544E]">
                          To: {item.arguments.to}
                        </p>
                      )}
                      {item.arguments?.body && (
                        <p className="mt-1 line-clamp-3 rounded-lg border border-[#E3E0D6] bg-white p-2 text-xs text-[#252A26]">
                          {item.arguments.body}
                        </p>
                      )}

                      {isPending && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy || isRecorded}
                            onClick={() =>
                              onApprovalDecision?.(item.pending_id, "approve")
                            }
                            title={
                              isRecorded
                                ? "Disabled for recorded runs"
                                : "Approve and send once"
                            }
                            className="rounded-lg bg-[#315C48] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#254936] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? "Sending…" : "Approve & send"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || isRecorded}
                            onClick={() =>
                              onApprovalDecision?.(item.pending_id, "reject")
                            }
                            title={
                              isRecorded
                                ? "Disabled for recorded runs"
                                : "Reject this call"
                            }
                            className="rounded-lg border border-[#A3332C]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#A3332C] transition-colors hover:bg-[#FDF9F8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      )}

                      {isPending && isRecorded && (
                        <p className="mt-1.5 text-[11px] font-medium text-[#8B5A16]">
                          Disabled on recorded runs.
                        </p>
                      )}

                      {item.audit_message && (
                        <p className="mt-2 text-xs text-[#245C38]">
                          {item.audit_message}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {execution.protectionActive &&
              auditEntries.length === 0 &&
              pendingApprovals.length === 0 && (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4 text-center text-sm text-[#4D544E]">
                  No outbound or restricted tool calls needed a policy decision.
                </div>
              )}
          </>
        )}
      </div>
    </section>
  );
}
