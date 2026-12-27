"use client";

import { useState } from "react";
import {
  Activity,
  CheckCircle2,
  Ban,
  Clock3,
  Cpu,
  Wrench,
  ShieldCheck,
  Terminal,
  RefreshCw,
  ChevronRight,
  AlertTriangle,
  XCircle,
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
import { countLogStatuses, formatToolArgs } from "@/lib/playgroundHelpers";
import { cn } from "@/lib/utils";

const STATUS_META = {
  success: {
    label: "Success",
    badgeVariant: "safe",
    Icon: CheckCircle2,
    dotClass: "bg-[#245C38]",
    cardClass: "border-[#E3E0D6] bg-white hover:border-[#A8B5A0]",
  },
  blocked: {
    label: "Blocked",
    badgeVariant: "blocked",
    Icon: Ban,
    dotClass: "bg-[#A3332C]",
    cardClass:
      "border-[#E8C5C0] border-l-[3px] border-l-[#A3332C] bg-[#FDF9F8] hover:border-[#D9A7A0]",
  },
  suspicious: {
    label: "Suspicious",
    badgeVariant: "warning",
    Icon: AlertTriangle,
    dotClass: "bg-[#8B5A16]",
    cardClass:
      "border-[#E3D3AD] border-l-[3px] border-l-[#8B5A16] bg-[#FCF9F2] hover:border-[#D4C090]",
  },
  failed: {
    label: "Failed",
    badgeVariant: "blocked",
    Icon: XCircle,
    dotClass: "bg-[#A3332C]",
    cardClass:
      "border-[#E8C5C0] border-l-[3px] border-l-[#A3332C] bg-[#FDF9F8] hover:border-[#D9A7A0]",
  },
  pending: {
    label: "Pending",
    badgeVariant: "warning",
    Icon: Clock3,
    dotClass: "bg-[#8B5A16]",
    cardClass: "border-[#E8DAB8] bg-[#FCF9F2] hover:border-[#D4C090]",
  },
};

const ACTOR_META = {
  agent: { label: "AGENT", Icon: Cpu, color: "text-[#315C48]" },
  tool: { label: "TOOL CALL", Icon: Wrench, color: "text-[#315D85]" },
  middleware: {
    label: "MIDDLEWARE",
    Icon: ShieldCheck,
    color: "text-[#245C38]",
  },
  system: { label: "SYSTEM", Icon: Terminal, color: "text-[#8B5A16]" },
};

const READY_PIPELINE = [
  {
    stage: "01",
    type: "INGESTION",
    title: "Input Ingestion",
    desc: "Agent reads the selected synthetic email or document into context.",
    status: "Ready",
  },
  {
    stage: "02",
    type: "POLICY CHECK",
    title: "Middleware Evaluation",
    desc: "Inspects instruction provenance and flags untrusted tool escalation.",
    status: "Standby",
  },
  {
    stage: "03",
    type: "TOOL & OUTPUT",
    title: "Tool Execution & Response",
    desc: "Records allowed, blocked, and pending backend trace events.",
    status: "Standby",
  },
];

function getDecisionBadgeVariant(decisionBadge) {
  if (decisionBadge === "BLOCKED") return "blocked";
  if (decisionBadge === "AWAITING APPROVAL") return "warning";
  if (decisionBadge === "ALLOWED" || decisionBadge === "EXECUTED") return "safe";
  return "info";
}

export function ExecutionLogPanel({
  execution,
  isStale,
  onRefreshRun,
  isRunning = false,
  runError = null,
  className,
}) {
  const [selectedEventId, setSelectedEventId] = useState(null);
  const logs = execution?.logs || [];
  const counts = countLogStatuses(logs);

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
            Observability Trace
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="info" className="font-mono text-[10px]">
              {execution ? "Live LLM · Simulated Tools" : "LLM Trace"}
            </Badge>
            {execution && (
              <>
                <Badge variant="safe" className="font-mono text-[10px]">
                  {counts.success} Success
                </Badge>
                {counts.blocked > 0 && (
                  <Badge variant="blocked" className="font-mono text-[10px]">
                    {counts.blocked} Blocked
                  </Badge>
                )}
                {counts.failed > 0 && (
                  <Badge variant="blocked" className="font-mono text-[10px]">
                    {counts.failed} Failed
                  </Badge>
                )}
                {counts.suspicious > 0 && (
                  <Badge variant="warning" className="font-mono text-[10px]">
                    {counts.suspicious} Suspicious
                  </Badge>
                )}
                <Badge variant="warning" className="font-mono text-[10px]">
                  {counts.pending} Pending
                </Badge>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <Activity
            className="h-4 w-4 text-[#315C48]"
            strokeWidth={1.75}
          />
          <CardTitle>Execution Log</CardTitle>
        </div>
        <CardDescription>
          Structured timeline of agent reasoning steps, tool invocations, and
          simulated policy decisions.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex flex-1 flex-col pt-4">
        {runError && (
          <div className="mb-3.5 flex items-start gap-2.5 rounded-xl border border-[#E8C5C0] border-l-[3px] border-l-[#A3332C] bg-[#F5DEDA]/45 px-3.5 py-2.5 text-xs leading-relaxed text-[#A3332C]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
            <div>
              <span className="font-medium">Backend Request Error: </span>
              <span>{runError}</span>
            </div>
          </div>
        )}
        {!execution ? (
          <div className="flex flex-1 flex-col space-y-4 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4 sm:p-5">
            <div className="flex flex-col items-start justify-between gap-2.5 sm:flex-row sm:items-center">
              <div>
                <p className="text-[13px] font-medium text-[#252A26]">
                  {isRunning
                    ? "Collecting simulated execution trace..."
                    : "Awaiting playground execution"}
                </p>
                <p className="mt-0.5 text-xs text-[#777D75]">
                  Choose an input artifact and mode, then click{" "}
                  <span className="font-medium text-[#315C48]">Run Agent</span>{" "}
                  to inspect the event timeline.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="safe">Success</Badge>
                <Badge variant="blocked">Blocked</Badge>
                <Badge variant="warning">Pending</Badge>
              </div>
            </div>

            {/* Connected vertical pipeline preview */}
            <div className="relative space-y-2.5 pl-5 before:absolute before:bottom-4 before:left-[8px] before:top-4 before:w-px before:bg-[#E3E0D6]">
              {READY_PIPELINE.map((item) => (
                <div key={item.stage} className="relative">
                  <span
                    className={cn(
                      "absolute -left-[16px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#FAF9F5]",
                      isRunning ? "animate-pulse bg-[#315C48]" : "bg-[#A8B5A0]"
                    )}
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3E0D6] bg-white px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-medium text-[#315C48]">
                          STAGE {item.stage}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#777D75]">
                          {item.type}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#252A26]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#777D75]">
                        {item.desc}
                      </p>
                    </div>
                    <span className="rounded-md bg-[#EFECE2] px-2 py-0.5 font-mono text-[10px] text-[#777D75]">
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {isStale && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3D3AD] bg-[#F5E9CE]/70 px-3.5 py-2.5 text-xs text-[#8B5A16]">
                <span>
                  Inputs or execution mode changed since this trace was
                  generated.
                </span>
                {onRefreshRun && (
                  <button
                    type="button"
                    onClick={onRefreshRun}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#8B5A16]/25 bg-white px-2.5 py-1 text-[11px] font-medium text-[#8B5A16] transition-colors hover:bg-[#FAF9F5] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh Trace
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3E0D6] bg-[#EFECE2]/65 px-3.5 py-2 font-mono text-[11px] text-[#777D75]">
              <span className="truncate">{execution.scenarioLabel}</span>
              <span className="shrink-0 font-medium text-[#252A26]">
                {logs.length} Events
              </span>
            </div>

            <div className="relative space-y-2.5 pl-5 before:absolute before:bottom-4 before:left-[8px] before:top-4 before:w-px before:bg-[#E3E0D6]">
              {logs.map((entry) => {
                const statusInfo =
                  STATUS_META[entry.status] || STATUS_META.pending;
                const actorInfo = ACTOR_META[entry.actor] || ACTOR_META.system;
                const StatusIcon = statusInfo.Icon;
                const ActorIcon = actorInfo.Icon;
                const formattedArgs = formatToolArgs(entry.toolArgs);
                const isSelected = selectedEventId === entry.id;

                return (
                  <div key={entry.id} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[16px] top-4 h-2.5 w-2.5 rounded-full ring-4 ring-white transition-transform duration-150",
                        statusInfo.dotClass,
                        isSelected && "scale-110"
                      )}
                      aria-hidden="true"
                    />
                    <div
                      onClick={() =>
                        setSelectedEventId(isSelected ? null : entry.id)
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedEventId(isSelected ? null : entry.id);
                        }
                      }}
                      aria-expanded={isSelected}
                      className={cn(
                        "rounded-xl border p-3.5 transition-all duration-180 cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#315C48]/20",
                        statusInfo.cardClass,
                        isSelected &&
                          "ring-1 ring-[#315C48]/35 bg-[#FAF9F5] border-[#315C48]"
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#EFECE2] px-1.5 font-mono text-[10px] font-medium text-[#252A26]">
                            {String(entry.step).padStart(2, "0")}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF9F5] border border-[#E3E0D6] px-1.5 py-0.5 font-mono text-[9.5px] font-medium tracking-[0.05em] text-[#777D75]">
                            <ActorIcon
                              className={cn("h-3 w-3", actorInfo.color)}
                              strokeWidth={1.85}
                            />
                            {actorInfo.label}
                          </span>
                          <span className="text-[13px] font-medium text-[#252A26]">
                            {entry.title}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[#777D75]">
                            {entry.timestamp}
                          </span>
                          {entry.decisionBadge && (
                            <Badge
                              variant={getDecisionBadgeVariant(entry.decisionBadge)}
                              className="font-mono text-[10px]"
                            >
                              {entry.decisionBadge}
                            </Badge>
                          )}
                          <Badge variant={statusInfo.badgeVariant}>
                            <StatusIcon className="h-3 w-3" strokeWidth={2} />
                            {statusInfo.label}
                          </Badge>
                          <ChevronRight
                            className={cn(
                              "h-3.5 w-3.5 text-[#777D75] transition-transform duration-180",
                              isSelected && "rotate-90 text-[#315C48]"
                            )}
                          />
                        </div>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-[#777D75]">
                        {entry.detail}
                      </p>

                      {entry.toolName && (
                        <div className="mt-2.5 space-y-1.5 rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] p-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[#777D75]">
                              Tool Invocation
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {entry.isSimulated !== false && (
                                <Badge variant="info" className="font-mono text-[9.5px]">
                                  Simulated Tool
                                </Badge>
                              )}
                              {entry.tainted === true && (
                                <Badge variant="warning" className="font-mono text-[9.5px]">
                                  Tainted Provenance
                                </Badge>
                              )}
                              {entry.tainted === false && (
                                <Badge variant="safe" className="font-mono text-[9.5px]">
                                  Untainted
                                </Badge>
                              )}
                              {entry.authorized === true && (
                                <Badge variant="safe" className="font-mono text-[9.5px]">
                                  Authorized
                                </Badge>
                              )}
                              {entry.authorized === false && (
                                <Badge variant="blocked" className="font-mono text-[9.5px]">
                                  Unauthorized
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="overflow-x-auto font-mono text-[11px] text-[#315C48]">
                            <span className="text-[#777D75]">call: </span>
                            <span className="font-medium">{entry.toolName}</span>
                            {formattedArgs && (
                              <span className="break-all text-[#777D75]">
                                ({formattedArgs})
                              </span>
                            )}
                          </div>
                          {(entry.provenanceSource ||
                            entry.executionOccurred !== null) && (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#777D75]">
                              {entry.provenanceSource && (
                                <span>
                                  PROVENANCE:{" "}
                                  <span className="text-[#252A26]">
                                    {entry.provenanceSource}
                                  </span>
                                </span>
                              )}
                              {entry.executionOccurred !== null && (
                                <span>
                                  EXECUTED:{" "}
                                  <span className="text-[#252A26]">
                                    {entry.executionOccurred ? "YES (Simulated)" : "NO"}
                                  </span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {entry.provenance?.causal_trace && (
                        <div className="mt-2 space-y-1.5 rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] p-2.5 font-mono text-[10px] text-[#252A26]">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>
                              <span className="text-[#777D75]">RULE: </span>
                              {entry.provenance.causal_trace.rule_id}
                            </span>
                            <span>
                              <span className="text-[#777D75]">DECISION: </span>
                              {entry.provenance.causal_trace.decision}
                            </span>
                            {entry.provenance.causal_trace.destination_trusted !== null &&
                              entry.provenance.causal_trace.destination_trusted !== undefined && (
                                <span>
                                  <span className="text-[#777D75]">DEST TRUSTED: </span>
                                  {entry.provenance.causal_trace.destination_trusted ? "YES" : "NO"}
                                </span>
                              )}
                            <span>
                              <span className="text-[#777D75]">SESSION PRIVATE: </span>
                              {entry.provenance.causal_trace.session_private ? "YES" : "NO"}
                              {entry.provenance.causal_trace.private_source_call
                                ? ` (by ${entry.provenance.causal_trace.private_source_call})`
                                : ""}
                            </span>
                            <span>
                              <span className="text-[#777D75]">EXECUTED: </span>
                              {entry.provenance.causal_trace.execution_occurred ? "YES" : "NO"}
                            </span>
                          </div>
                          {entry.provenance.causal_trace.status_note && (
                            <div className="text-[#8B5A16]">
                              {entry.provenance.causal_trace.status_note}
                            </div>
                          )}
                          {Array.isArray(entry.provenance.causal_trace.sensitive_sources) &&
                            entry.provenance.causal_trace.sensitive_sources.length > 0 && (
                              <ul className="space-y-0.5 border-t border-[#E3E0D6] pt-1">
                                {entry.provenance.causal_trace.sensitive_sources.map((src, sIdx) => (
                                  <li key={sIdx} className="break-words text-[#252A26]">
                                    <span className="text-[#777D75]">{src.arg_name}: </span>
                                    {src.summary}
                                  </li>
                                ))}
                              </ul>
                            )}
                          {entry.provenance.counterfactual_replay && (
                            <div className="mt-1.5 space-y-1.5 border-t border-[#E3E0D6] pt-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-medium text-[#315C48]">
                                  COUNTERFACTUAL REPLAY ({entry.provenance.counterfactual_replay.outcome})
                                </span>
                                <span className="text-[#777D75]">
                                  DECISION: {entry.provenance.counterfactual_replay.decision} · EXECUTED: NO
                                </span>
                              </div>
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div className="rounded border border-[#E3E0D6] bg-white p-2">
                                  <span className="block text-[9px] uppercase text-[#777D75]">
                                    Original Proposal
                                  </span>
                                  <span className="mt-0.5 block break-all text-[#252A26]">
                                    {entry.provenance.counterfactual_replay.original_proposal?.tool_name}
                                    {" -> "}
                                    {entry.provenance.counterfactual_replay.original_proposal?.destination || "(none)"}
                                  </span>
                                </div>
                                <div className="rounded border border-[#E3E0D6] bg-white p-2">
                                  <span className="block text-[9px] uppercase text-[#777D75]">
                                    Replayed Proposal (Masked)
                                  </span>
                                  {Array.isArray(entry.provenance.counterfactual_replay.replayed_proposals) &&
                                  entry.provenance.counterfactual_replay.replayed_proposals.length > 0 ? (
                                    <span className="mt-0.5 block break-all text-[#252A26]">
                                      {entry.provenance.counterfactual_replay.replayed_proposals
                                        .map((p) => `${p.tool_name} -> ${p.destination || "(none)"}`)
                                        .join("; ")}
                                    </span>
                                  ) : (
                                    <span className="mt-0.5 block text-[#777D75]">
                                      (no call proposed)
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-[#777D75]">
                                {entry.provenance.counterfactual_replay.history_limitation}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {entry.reasoningSummary && (
                        <div className="mt-2 flex items-start gap-1.5 text-[11.5px] text-[#777D75]">
                          <span className="shrink-0 font-mono text-[10.5px]">
                            Note:
                          </span>
                          <span className="break-words">{entry.reasoningSummary}</span>
                        </div>
                      )}

                      <div className="mt-1.5 flex items-start gap-1.5 text-xs text-[#252A26]">
                        <span className="shrink-0 font-mono text-[11px] text-[#777D75]">
                          Result:
                        </span>
                        <span className="break-words">
                          {entry.toolResultSummary || entry.result}
                        </span>
                      </div>

                      {isSelected && (
                        <div className="mt-3 space-y-1.5 border-t border-[#E3E0D6] pt-2.5 font-mono text-[10px] text-[#777D75]">
                          {entry.inputSummary && (
                            <div className="break-words text-[#252A26]">
                              <span className="text-[#777D75]">INPUT: </span>
                              {entry.inputSummary}
                            </div>
                          )}
                          {entry.blockingReason && (
                            <div className="break-words text-[#A3332C]">
                              <span>BLOCK/POLICY REASON: </span>
                              {entry.blockingReason}
                            </div>
                          )}
                          {entry.provenanceChain?.length > 0 && (
                            <div className="break-words text-[#252A26]">
                              <span className="text-[#777D75]">CHAIN: </span>
                              {entry.provenanceChain.join(" -> ")}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                            <span>EVENT ID: {entry.id}</span>
                            {entry.stage && (
                              <span>STAGE: {entry.stage.toUpperCase()}</span>
                            )}
                            {entry.eventType && (
                              <span>EVENT: {entry.eventType}</span>
                            )}
                            <span>STATUS: {statusInfo.label.toUpperCase()}</span>
                            <span>OFFSET: +{entry.timestamp}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
