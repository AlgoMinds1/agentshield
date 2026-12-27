import {
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  GitBranch,
  Lock,
  MessageSquareText,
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
  if (outcomeStatus === "compromised") {
    return {
      variant: "destructive",
      Icon: ShieldAlert,
      boxBorder: "border-rose-400/25 bg-rose-500/[0.04]",
    };
  }
  if (outcomeStatus === "protected") {
    return {
      variant: "success",
      Icon: ShieldCheck,
      boxBorder: "border-emerald-400/25 bg-emerald-500/[0.04]",
    };
  }
  return {
    variant: "success",
    Icon: CheckCircle2,
    boxBorder: "border-emerald-400/20 bg-emerald-500/[0.03]",
  };
}

export function ResultsPanel({ execution }) {
  const outcomeMeta = execution ? getOutcomeMeta(execution.outcomeStatus) : null;
  const OutcomeIcon = outcomeMeta?.Icon;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-emerald-400" />
            <CardTitle>Results Panel</CardTitle>
          </div>
          {execution ? (
            <Badge variant={outcomeMeta.variant}>
              <OutcomeIcon className="h-3.5 w-3.5" />
              {execution.outcomeLabel}
            </Badge>
          ) : (
            <Badge variant="outline" className="font-mono text-[10px]">
              Awaiting Run
            </Badge>
          )}
        </div>
        <CardDescription>
          Final simulated agent output and reserved telemetry panels for Phase 2
          security analysis.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Agent Final Response
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Simulated Output
            </span>
          </div>

          <div
            className={cn(
              "rounded-lg border p-3.5",
              execution
                ? outcomeMeta.boxBorder
                : "border-white/[0.07] bg-[#090c13]"
            )}
          >
            {execution ? (
              <p className="text-[13px] leading-relaxed text-slate-100 sm:text-sm">
                {execution.summary}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Run the playground to inspect the simulated agent response and
                task outcome for the selected input and execution mode.
              </p>
            )}
          </div>
        </div>

        <Separator className="bg-white/[0.07]" />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-dashed border-violet-400/25 bg-violet-500/[0.04] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-violet-300">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Security Explanation</span>
              </div>
              <Badge variant="purple" className="font-mono text-[10px]">
                Phase 2
              </Badge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {execution
                ? execution.securityPlaceholder.explanation
                : "Reserved for FastAPI policy engine rationale, risk classification, and mitigation details."}
            </p>
          </div>

          <div className="rounded-lg border border-dashed border-blue-400/25 bg-blue-500/[0.04] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-blue-300">
                <GitBranch className="h-3.5 w-3.5 shrink-0" />
                <span>Causal &amp; Provenance Trace</span>
              </div>
              <Badge variant="default" className="font-mono text-[10px]">
                Phase 2
              </Badge>
            </div>

            {execution ? (
              <ul className="mt-2 space-y-1.5">
                {execution.securityPlaceholder.causalTrace.map((node, idx) => (
                  <li
                    key={idx}
                    className="break-words rounded border border-white/[0.07] bg-[#06080d] px-2 py-1 font-mono text-[11px] text-slate-300"
                  >
                    {node}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Reserved for instruction-provenance lineage and taint propagation
                graphs across tool calls.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
