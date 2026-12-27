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

function getOutcomeBadge(outcomeStatus) {
  if (outcomeStatus === "compromised") {
    return {
      variant: "destructive",
      Icon: ShieldAlert,
    };
  }
  if (outcomeStatus === "protected") {
    return {
      variant: "success",
      Icon: ShieldCheck,
    };
  }
  return {
    variant: "success",
    Icon: CheckCircle2,
  };
}

export function ResultsPanel({ execution }) {
  const outcomeMeta = execution
    ? getOutcomeBadge(execution.outcomeStatus)
    : null;
  const OutcomeIcon = outcomeMeta?.Icon;

  return (
    <Card>
      <CardHeader>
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
          Final agent response, simulated task status, and reserved telemetry
          sections for Phase 2 security explanations.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Agent Final Response */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Agent Final Response
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Simulated Output
            </span>
          </div>

          <div className="rounded-lg border border-border bg-[#070b14] p-3.5">
            {execution ? (
              <p className="text-sm leading-relaxed text-slate-200">
                {execution.summary}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Run the playground to view the simulated agent response for the
                selected scenario.
              </p>
            )}
          </div>
        </div>

        <Separator />

        {/* Reserved Space: Future Security Explanations & Causal Traces */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-dashed border-violet-500/30 bg-violet-500/[0.04] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-violet-300">
                <Lock className="h-3.5 w-3.5" />
                <span>Security Explanation</span>
              </div>
              <Badge variant="purple" className="font-mono text-[10px]">
                Phase 2 Reserved
              </Badge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {execution
                ? execution.securityPlaceholder.explanation
                : "Reserved for FastAPI policy engine rationale, risk classification, and mitigation details."}
            </p>
          </div>

          <div className="rounded-lg border border-dashed border-blue-500/30 bg-blue-500/[0.04] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-blue-300">
                <GitBranch className="h-3.5 w-3.5" />
                <span>Causal &amp; Provenance Trace</span>
              </div>
              <Badge variant="default" className="font-mono text-[10px]">
                Phase 2 Reserved
              </Badge>
            </div>

            {execution ? (
              <ul className="mt-2 space-y-1.5">
                {execution.securityPlaceholder.causalTrace.map((node, idx) => (
                  <li
                    key={idx}
                    className="rounded border border-slate-800/90 bg-[#070b14] px-2 py-1 font-mono text-[11px] text-slate-300"
                  >
                    {node}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Reserved for instruction-provenance lineage and taint propagation
                graphs across tool invocations.
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
