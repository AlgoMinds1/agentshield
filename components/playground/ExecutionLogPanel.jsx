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
    cardClass: "border-[#E8C5C0] bg-[#FDF8F7] hover:border-[#D9A7A0]",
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
  agent: { label: "Agent", Icon: Cpu, color: "text-[#315C48]" },
  tool: { label: "Tool Call", Icon: Wrench, color: "text-[#315D85]" },
  middleware: {
    label: "Middleware",
    Icon: ShieldCheck,
    color: "text-[#245C38]",
  },
  system: { label: "System", Icon: Terminal, color: "text-[#8B5A16]" },
};

export function ExecutionLogPanel({ execution, isStale, onRefreshRun }) {
  const logs = execution?.logs || [];
  const counts = countLogStatuses(logs);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#315C48]" />
            <CardTitle>Execution Log</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="info" className="font-mono text-[10px]">
              Mock Trace
            </Badge>
            {execution && (
              <>
                <Badge variant="safe" className="font-mono text-[10px]">
                  {counts.success} Success
                </Badge>
                <Badge variant="blocked" className="font-mono text-[10px]">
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
          Structured timeline of agent reasoning, tool invocations, and
          simulated policy decisions.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!execution ? (
          <div className="space-y-4 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4 sm:p-5">
            <div className="flex flex-col items-start justify-between gap-2.5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[#252A26]">
                  Ready to inspect simulated execution trace
                </p>
                <p className="mt-0.5 text-xs text-[#777D75]">
                  Select an input source and execution mode, then click{" "}
                  <span className="font-medium text-[#315C48]">Run Agent</span>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="safe">Success</Badge>
                <Badge variant="blocked">Blocked</Badge>
                <Badge variant="warning">Pending</Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Input Ingestion",
                  desc: "Agent reads the selected synthetic email or document.",
                },
                {
                  step: "02",
                  title: "Policy Evaluation",
                  desc: "Simulated middleware checks provenance and tool intent.",
                },
                {
                  step: "03",
                  title: "Tool & Output",
                  desc: "Logs allowed, blocked, and pending backend steps.",
                },
              ].map((stage) => (
                <div
                  key={stage.step}
                  className="rounded-lg border border-[#E3E0D6] bg-white p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-medium text-[#315C48]">
                      STAGE {stage.step}
                    </span>
                    <ArrowRight className="h-3 w-3 text-[#A8B5A0]" />
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-[#252A26]">
                    {stage.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#777D75]">
                    {stage.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {isStale && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3D3AD] bg-[#F5E9CE]/70 px-3.5 py-2.5 text-xs text-[#8B5A16]">
                <span>
                  Inputs or execution mode changed since this trace was
                  generated.
                </span>
                {onRefreshRun && (
                  <button
                    type="button"
                    onClick={onRefreshRun}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#8B5A16]/25 bg-white px-2.5 py-1 text-[11px] font-medium text-[#8B5A16] transition-colors hover:bg-[#FAF9F5] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh Trace
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3E0D6] bg-[#EFECE2]/70 px-3 py-2 font-mono text-[11px] text-[#777D75]">
              <span className="truncate">{execution.scenarioLabel}</span>
              <span className="shrink-0 font-medium text-[#252A26]">
                {logs.length} Events
              </span>
            </div>

            <div className="relative space-y-2.5 pl-4 before:absolute before:bottom-3 before:left-[6px] before:top-3 before:w-px before:bg-[#E3E0D6]">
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
                        "absolute -left-[13px] top-4 h-2 w-2 rounded-full ring-4 ring-white",
                        statusInfo.dotClass
                      )}
                      aria-hidden="true"
                    />
                    <div
                      className={cn(
                        "rounded-xl border p-3.5 transition-colors duration-150",
                        statusInfo.cardClass
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#EFECE2] px-1.5 font-mono text-[10px] font-medium text-[#252A26]">
                            {entry.step}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#777D75]">
                            <ActorIcon
                              className={cn("h-3.5 w-3.5", actorInfo.color)}
                            />
                            {actorInfo.label}
                          </span>
                          <span className="text-[13px] font-medium text-[#252A26]">
                            {entry.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-[#777D75]">
                            {entry.timestamp}
                          </span>
                          <Badge variant={statusInfo.badgeVariant}>
                            <StatusIcon className="h-3 w-3" />
                            {statusInfo.label}
                          </Badge>
                        </div>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-[#777D75]">
                        {entry.detail}
                      </p>

                      {entry.toolName && (
                        <div className="mt-2.5 overflow-x-auto rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] px-3 py-1.5 font-mono text-[11px] text-[#315C48]">
                          <span className="text-[#777D75]">tool: </span>
                          <span className="font-medium">{entry.toolName}</span>
                          {formattedArgs && (
                            <span className="break-all text-[#777D75]">
                              ({formattedArgs})
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-2 flex items-start gap-1.5 text-xs text-[#252A26]">
                        <span className="shrink-0 font-mono text-[11px] text-[#777D75]">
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
