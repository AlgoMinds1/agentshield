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
      variant: "blocked",
      Icon: ShieldAlert,
      boxBorder: "border-[#E8C5C0] bg-[#FDF8F7]",
    };
  }
  if (outcomeStatus === "protected") {
    return {
      variant: "safe",
      Icon: ShieldCheck,
      boxBorder: "border-[#C6DFCA] bg-[#F5FAF5]",
    };
  }
  return {
    variant: "safe",
    Icon: CheckCircle2,
    boxBorder: "border-[#C6DFCA] bg-[#F5FAF5]",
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
            <MessageSquareText className="h-4 w-4 text-[#315C48]" />
            <CardTitle>Results Panel</CardTitle>
          </div>
          {execution ? (
            <Badge variant={outcomeMeta.variant}>
              <OutcomeIcon className="h-3.5 w-3.5" />
              {execution.outcomeLabel}
            </Badge>
          ) : (
            <Badge variant="secondary" className="font-mono text-[10px]">
              Awaiting Run
            </Badge>
          )}
        </div>
        <CardDescription>
          Simulated final agent response and reserved security insight panels.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#252A26]">
              Agent Final Response
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#777D75]">
              Simulated Output
            </span>
          </div>

          <div
            className={cn(
              "rounded-xl border p-4 transition-colors",
              execution
                ? outcomeMeta.boxBorder
                : "border-[#E3E0D6] bg-[#FAF9F5]"
            )}
          >
            {execution ? (
              <p className="text-sm leading-relaxed text-[#252A26]">
                {execution.summary}
              </p>
            ) : (
              <p className="text-xs text-[#777D75]">
                Run the playground to inspect the simulated agent response and
                task outcome for the selected input and mode.
              </p>
            )}
          </div>
        </div>

        <Separator />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[#E3E0D6] bg-[#EFECE2]/55 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#252A26]">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#315C48]" />
                <span>Security Explanation</span>
              </div>
              <Badge variant="info" className="font-mono text-[10px]">
                Phase 2
              </Badge>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#777D75]">
              {execution
                ? execution.securityPlaceholder.explanation
                : "Reserved for FastAPI policy engine rationale, risk classification, and mitigation details."}
            </p>
          </div>

          <div className="rounded-xl border border-[#E3E0D6] bg-[#EFECE2]/55 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#252A26]">
                <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#315D85]" />
                <span>Causal &amp; Provenance Trace</span>
              </div>
              <Badge variant="info" className="font-mono text-[10px]">
                Phase 2
              </Badge>
            </div>

            {execution ? (
              <ul className="mt-2.5 space-y-1.5">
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
              <p className="mt-2.5 text-xs leading-relaxed text-[#777D75]">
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
