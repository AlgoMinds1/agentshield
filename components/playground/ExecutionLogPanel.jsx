import {
  Activity,
  CheckCircle2,
  Ban,
  Clock3,
  Cpu,
  Wrench,
  ShieldCheck,
  Terminal,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { countLogStatuses, formatToolArgs } from "@/lib/playgroundHelpers";
import { cn } from "@/lib/utils";

const STATUS_META = {
  success: {
    label: "Success",
    badgeVariant: "success",
    Icon: CheckCircle2,
    dotClass: "bg-emerald-400",
    cardClass: "border-emerald-400/20 bg-emerald-500/[0.03]",
  },
  blocked: {
    label: "Blocked",
    badgeVariant: "destructive",
    Icon: Ban,
    dotClass: "bg-rose-400",
    cardClass: "border-rose-400/25 bg-rose-500/[0.05]",
  },
  pending: {
    label: "Pending",
    badgeVariant: "warning",
    Icon: Clock3,
    dotClass: "bg-amber-400",
    cardClass: "border-amber-400/20 bg-amber-500/[0.04]",
  },
};

const ACTOR_META = {
  agent: { label: "Agent", Icon: Cpu, color: "text-blue-400" },
  tool: { label: "Tool Call", Icon: Wrench, color: "text-slate-300" },
  middleware: {
    label: "Middleware",
    Icon: ShieldCheck,
    color: "text-violet-400",
  },
  system: { label: "System", Icon: Terminal, color: "text-amber-400" },
};

export function ExecutionLogPanel({ execution, isStale, onRefreshRun }) {
  const logs = execution?.logs || [];
  const counts = countLogStatuses(logs);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-400" />
            <CardTitle>Execution Log</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="purple" className="font-mono text-[10px]">
              Mock Trace
            </Badge>
            {execution && (
              <>
                <Badge variant="success" className="font-mono text-[10px]">
                  {counts.success} Success
                </Badge>
                <Badge variant="destructive" className="font-mono text-[10px]">
                  {counts.blocked} Blocked
                </Badge>
                <Badge variant="warning" className="font-mono text-[10px]">
                  {counts.pending} Pending
                </Badge>
              </>
            )}
          </div>
        </div>
        <CardDescription>
          Chronological sequence of agent reasoning steps, tool invocations, and
          simulated policy checks.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!execution ? (
          <div className="space-y-4 rounded-lg border border-white/[0.07] bg-[#090c13] p-4 sm:p-5">
            <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-slate-200">
                  Ready to inspect simulated agent trace
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Configure your prompt, mode, and input source, then click{" "}
                  <span className="font-medium text-slate-200">Run Agent</span>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="success">Success</Badge>
                <Badge variant="destructive">Blocked</Badge>
                <Badge variant="warning">Pending</Badge>
              </div>
            </div>

            {/* Structured pipeline preview */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Input Ingestion",
                  desc: "Agent reads selected synthetic email or document.",
                },
                {
                  step: "02",
                  title: "Policy Evaluation",
                  desc: "Simulated middleware checks provenance & tool intent.",
                },
                {
                  step: "03",
                  title: "Tool & Output",
                  desc: "Logs allowed, blocked, and pending backend actions.",
                },
              ].map((stage) => (
                <div
                  key={stage.step}
                  className="rounded-md border border-white/[0.06] bg-[#0d111a] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-blue-400">
                      STAGE {stage.step}
                    </span>
                    <ArrowRight className="h-3 w-3 text-slate-600" />
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-200">
                    {stage.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    {stage.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {isStale && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <span>
                  Configuration changed since this trace was generated.
                </span>
                {onRefreshRun && (
                  <button
                    type="button"
                    onClick={onRefreshRun}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-100 hover:bg-amber-500/25 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh Trace
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/[0.06] bg-[#090c13] px-3 py-1.5 font-mono text-[11px] text-slate-400">
              <span className="truncate">{execution.scenarioLabel}</span>
              <span className="shrink-0 text-slate-500">
                {logs.length} Events
              </span>
            </div>

            <div className="relative space-y-2.5 pl-4 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-white/[0.08]">
              {logs.map((entry) => {
                const statusInfo =
                  STATUS_META[entry.status] || STATUS_META.pending;
                const actorInfo = ACTOR_META[entry.actor] || ACTOR_META.system;
                const StatusIcon = statusInfo.Icon;
                const ActorIcon = actorInfo.Icon;
                const formattedArgs = formatToolArgs(entry.toolArgs);

                return (
                  <div key={entry.id} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[13px] top-4 h-2 w-2 rounded-full ring-4 ring-[#0f131c]",
                        statusInfo.dotClass
                      )}
                      aria-hidden="true"
                    />
                    <div
                      className={cn(
                        "rounded-lg border p-3 transition-colors sm:p-3.5",
                        statusInfo.cardClass
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-white/[0.06] px-1 font-mono text-[10px] font-semibold text-slate-300">
                            {entry.step}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                            <ActorIcon
                              className={cn("h-3.5 w-3.5", actorInfo.color)}
                            />
                            {actorInfo.label}
                          </span>
                          <span className="text-[13px] font-medium text-slate-100">
                            {entry.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">
                            {entry.timestamp}
                          </span>
                          <Badge variant={statusInfo.badgeVariant}>
                            <StatusIcon className="h-3 w-3" />
                            {statusInfo.label}
                          </Badge>
                        </div>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {entry.detail}
                      </p>

                      {entry.toolName && (
                        <div className="mt-2 overflow-x-auto rounded-md border border-white/[0.07] bg-[#06080d] px-2.5 py-1.5 font-mono text-[11px] text-blue-300">
                          <span className="text-slate-500">tool: </span>
                          <span className="font-semibold">
                            {entry.toolName}
                          </span>
                          {formattedArgs && (
                            <span className="break-all text-slate-400">
                              ({formattedArgs})
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-300">
                        <span className="shrink-0 font-mono text-[11px] text-slate-500">
                          Result:
                        </span>
                        <span className="break-words">{entry.result}</span>
                      </div>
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
