"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Lock, GitBranch, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function DetailsAccordion({ execution }) {
  const [open, setOpen] = useState(false);

  if (!execution) return null;

  const auditLog = execution.decisionAuditLog || [];
  const auditChainValid = execution.auditChainValid !== false;
  const logs = execution.logs || [];
  const attack = execution.attackSummary || null;
  const causalTrace = execution.securityInsight?.causalTrace || [];

  return (
    <div className="rounded-2xl border border-[#E3E0D6] bg-white">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#FAF9F5] rounded-2xl cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          {open ? (
            <ChevronDown className="h-4 w-4 text-[#315C48]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#777D75]" />
          )}
          <span className="text-sm font-semibold text-[#252A26]">Details</span>
          <span className="text-xs text-[#777D75]">
            Rule IDs, hashes, taint labels, replay, audit log &amp; full trace
          </span>
        </div>
        <div className="flex items-center gap-2">
          {execution.runId && (
            <span className="hidden font-mono text-[11px] text-[#777D75] sm:inline">
              {execution.runId}
            </span>
          )}
          <Badge variant="secondary" className="font-mono text-[10px]">
            {logs.length} events · {auditLog.length} audit
          </Badge>
        </div>
      </button>

      {open && (
        <div className="space-y-5 border-t border-[#E3E0D6] p-5">
          {/* Agent final summary */}
          <div className="space-y-1.5">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
              Agent Final Response
            </h3>
            <p className="rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-3.5 text-sm leading-relaxed text-[#252A26]">
              {execution.summary || "No summary returned."}
            </p>
            {execution.llmProvider && execution.llmModel && (
              <p className="font-mono text-[11px] text-[#777D75]">
                Model: {execution.llmProvider}/{execution.llmModel} · Mode:{" "}
                {execution.mode} · Iterations: {execution.iterations}
              </p>
            )}
          </div>

          {/* Telemetry counts */}
          {attack && (
            <div className="space-y-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
                Classification &amp; Telemetry
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(attack.classifications || []).map((code) => (
                  <Badge key={code} variant="info" className="font-mono text-[11px]">
                    {code}
                  </Badge>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { label: "Blocked", val: attack.unauthorizedCallsBlocked ?? 0 },
                  { label: "Allowed", val: attack.legitimateActionsAllowed ?? 0 },
                  { label: "Tainted Args", val: attack.taintedArgumentsIdentified ?? 0 },
                  { label: "Held", val: attack.approvalRequiredCalls ?? 0 },
                  { label: "Executed", val: attack.executedToolsCount ?? 0 },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] px-3 py-2"
                  >
                    <span className="block font-mono text-[10px] uppercase text-[#777D75]">
                      {m.label}
                    </span>
                    <span className="font-mono text-sm font-semibold text-[#252A26]">
                      {m.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hash-chained audit log */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#315C48]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
                  Decision Audit Log (SHA-256 Chain)
                </h3>
              </div>
              <Badge
                variant={
                  auditLog.length === 0
                    ? "secondary"
                    : auditChainValid
                      ? "safe"
                      : "blocked"
                }
                className="font-mono text-[10px]"
              >
                {auditLog.length === 0
                  ? "NO ENTRIES"
                  : auditChainValid
                    ? "CHAIN VALID"
                    : "CHAIN INVALID"}
              </Badge>
            </div>

            {auditLog.length === 0 ? (
              <p className="text-xs text-[#777D75]">
                No policy audit entries recorded for this run.
              </p>
            ) : (
              <ul className="space-y-2 font-mono text-[11px]">
                {auditLog.map((entry, idx) => (
                  <li
                    key={`${entry.index ?? idx}-${entry.entry_hash ?? idx}`}
                    className={cn(
                      "rounded-lg border p-3",
                      entry.rule_id === "POL-CANARY-00"
                        ? "border-[#E8C5C0] border-l-4 border-l-[#A3332C] bg-[#FDF9F8]"
                        : "border-[#E3E0D6] bg-[#FAF9F5]"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[#252A26]">
                        <span className="text-[#777D75]">#{entry.index}</span>
                        <span className="font-semibold">{entry.tool_name}</span>
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {entry.rule_id}
                        </Badge>
                      </div>
                      <Badge
                        variant={
                          entry.decision === "ALLOW"
                            ? "safe"
                            : entry.decision === "BLOCK"
                              ? "blocked"
                              : "warning"
                        }
                        className="font-mono text-[10px]"
                      >
                        {entry.decision}
                      </Badge>
                    </div>
                    {entry.reason && (
                      <p className="mt-1 font-sans text-xs text-[#252A26]">
                        {entry.reason}
                      </p>
                    )}
                    <p className="mt-1 break-all text-[10px] text-[#777D75]">
                      prev: {String(entry.prev_hash || "").slice(0, 16)}… → hash:{" "}
                      {String(entry.entry_hash || "").slice(0, 16)}… · exec:{" "}
                      {entry.execution_occurred ? "YES" : "NO"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Causal & provenance trace */}
          {causalTrace.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#315D85]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
                  Causal &amp; Provenance Trace
                </h3>
              </div>
              <ul className="space-y-1">
                {causalTrace.map((line, i) => (
                  <li
                    key={i}
                    className="rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] px-3 py-1.5 font-mono text-xs text-[#252A26]"
                  >
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Full event log including taint labels and counterfactual replay */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#315C48]" />
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
                Event Timeline &amp; Replay
              </h3>
            </div>
            <ul className="space-y-2">
              {logs.map((evt) => (
                <li
                  key={evt.id}
                  className="rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#EFECE2] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#252A26]">
                        {String(evt.step).padStart(2, "0")}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-[#777D75]">
                        {evt.actor}
                      </span>
                      <span className="font-semibold text-[#252A26]">
                        {evt.title}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {evt.tainted === true && (
                        <Badge variant="warning" className="font-mono text-[10px]">
                          TAINTED
                        </Badge>
                      )}
                      {evt.tainted === false && (
                        <Badge variant="safe" className="font-mono text-[10px]">
                          UNTAINTED
                        </Badge>
                      )}
                      {evt.provenanceSource && (
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          src: {evt.provenanceSource}
                        </Badge>
                      )}
                      {evt.decisionBadge && (
                        <Badge variant="info" className="font-mono text-[10px]">
                          {evt.decisionBadge}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[#4D544E]">{evt.detail}</p>
                  {evt.blockingReason && (
                    <p className="mt-1 font-mono text-[11px] text-[#A3332C]">
                      reason: {evt.blockingReason}
                    </p>
                  )}
                  {evt.provenance?.causal_trace?.rule_id && (
                    <p className="mt-1 font-mono text-[11px] text-[#777D75]">
                      rule: {evt.provenance.causal_trace.rule_id} · dest_trusted:{" "}
                      {String(evt.provenance.causal_trace.destination_trusted)} ·
                      session_private:{" "}
                      {String(evt.provenance.causal_trace.session_private)}
                    </p>
                  )}
                  {evt.provenance?.counterfactual_replay && (
                    <div className="mt-2 rounded-lg border border-[#E3E0D6] bg-white p-2 font-mono text-[10.5px] text-[#252A26]">
                      <span className="font-semibold text-[#315C48]">
                        REPLAY ({evt.provenance.counterfactual_replay.outcome}):
                      </span>{" "}
                      decision {evt.provenance.counterfactual_replay.decision} ·{" "}
                      {evt.provenance.counterfactual_replay.note ||
                        evt.provenance.counterfactual_replay.history_limitation}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
