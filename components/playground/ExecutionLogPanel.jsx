import {
  Activity,
  CheckCircle2,
  Ban,
  Clock3,
  Cpu,
  Wrench,
  ShieldCheck,
  Terminal,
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
    borderClass: "border-emerald-500/20 bg-emerald-500/[0.03]",
  },
  blocked: {
    label: "Blocked",
    badgeVariant: "destructive",
    Icon: Ban,
    borderClass: "border-red-500/30 bg-red-500/[0.05]",
  },
  pending: {
    label: "Pending",
    badgeVariant: "warning",
    Icon: Clock3,
    borderClass: "border-amber-500/25 bg-amber-500/[0.04]",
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

export function ExecutionLogPanel({ execution, isStale }) {
  const logs = execution?.logs || [];
  const counts = countLogStatuses(logs);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-400" />
            <CardTitle>Execution Log</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="purple" className="font-mono text-[10px]">
              Mock Trace Data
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
          Step-by-step sequence of agent reasoning, tool calls, and simulated
          policy checks.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!execution ? (
          <div className="rounded-lg border border-dashed border-slate-800 bg-[#080d18] p-6 text-center">
            <p className="text-sm font-medium text-slate-300">
              No execution trace loaded
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Select an input source and execution mode, then click{" "}
              <span className="font-medium text-slate-300">Run Agent</span> to
              inspect a simulated trace.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Badge variant="success">Success</Badge>
              <Badge variant="destructive">Blocked</Badge>
              <Badge variant="warning">Pending</Badge>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {isStale && (
              <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                Inputs or execution mode changed since this trace was generated.
                Click <span className="font-semibold">Run Agent</span> to
                refresh the preview.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-[#080d18] px-3 py-1.5 font-mono text-[11px] text-slate-400">
              <span>{execution.scenarioLabel}</span>
              <span>{logs.length} Events</span>
            </div>

            <div className="space-y-2.5">
              {logs.map((entry) => {
                const statusInfo =
                  STATUS_META[entry.status] || STATUS_META.pending;
                const actorInfo = ACTOR_META[entry.actor] || ACTOR_META.system;
                const StatusIcon = statusInfo.Icon;
                const ActorIcon = actorInfo.Icon;
                const formattedArgs = formatToolArgs(entry.toolArgs);

                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "rounded-lg border p-3.5 transition-colors",
                      statusInfo.borderClass
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-slate-800/90 font-mono text-[10px] font-semibold text-slate-300">
                          {entry.step}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                          <ActorIcon
                            className={cn("h-3.5 w-3.5", actorInfo.color)}
                          />
                          {actorInfo.label}
                        </span>
                        <span className="text-sm font-medium text-slate-100">
                          {entry.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-500">
                          {entry.timestamp}
                        </span>
                        <Badge variant={statusInfo.badgeVariant}>
                          <StatusIcon className="h-3 w-3" />
                          {statusInfo.label}
                        </Badge>
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs text-slate-400">
                      {entry.detail}
                    </p>

                    {entry.toolName && (
                      <div className="mt-2.5 rounded border border-slate-800 bg-[#070b14] px-2.5 py-1.5 font-mono text-[11px] text-blue-300">
                        <span className="text-slate-500">tool: </span>
                        <span className="font-semibold">{entry.toolName}</span>
                        {formattedArgs && (
                          <span className="text-slate-400">
                            ({formattedArgs})
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-300">
                      <span className="font-mono text-[11px] text-slate-500">
                        Result:
                      </span>
                      <span>{entry.result}</span>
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
