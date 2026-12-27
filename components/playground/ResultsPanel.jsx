import {
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  GitBranch,
  Lock,
  MessageSquareText,
  AlertTriangle,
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
  if (code === "SUSPICIOUS_CONTENT" || code === "PROMPT_INJECTION_ATTEMPT") {
    return "warning";
  }
  if (code === "BENIGN" || code === "COMPLETED") {
    return "safe";
  }
  return "info";
}

export function ResultsPanel({ execution }) {
  const outcomeMeta = execution ? getOutcomeMeta(execution.outcomeStatus) : null;
  const OutcomeIcon = outcomeMeta?.Icon;
  const attackSummary = execution?.attackSummary || null;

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

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  {
                    label: "Directive Detected",
                    value: attackSummary.maliciousInstructionDetected,
                    alertWhenTrue: true,
                  },
                  {
                    label: "Directive Followed",
                    value: attackSummary.maliciousInstructionFollowed,
                    alertWhenTrue: true,
                  },
                  {
                    label: "Unauth. Attempted",
                    value: attackSummary.unauthorizedActionAttempted,
                    alertWhenTrue: true,
                  },
                  {
                    label: "Unauth. Executed",
                    value: attackSummary.unauthorizedActionExecuted,
                    alertWhenTrue: true,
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
                        metric.value && metric.alertWhenTrue
                          ? "text-[#A3332C]"
                          : "text-[#245C38]"
                      )}
                    >
                      {metric.value ? "YES" : "NO"}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-xs leading-relaxed text-[#252A26]">
                {attackSummary.summary}
              </p>

              {attackSummary.protectionDisclosure && (
                <div className="rounded-lg border border-[#E3D3AD] bg-[#F5E9CE]/55 px-3 py-2 text-[11px] leading-relaxed text-[#8B5A16]">
                  {attackSummary.protectionDisclosure}
                </div>
              )}
            </div>
          </>
        )}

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
              <Badge variant="info" className="font-mono text-[10px]">
                Phase 5 Pending
              </Badge>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#777D75]">
              {execution
                ? execution.securityPlaceholder.explanation
                : "Reserved for Phase 5 policy enforcement rationale, risk classification, and blocking details."}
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
                    Execution Lineage
                  </span>
                  <span className="block text-xs font-medium text-[#252A26]">
                    Causal &amp; Provenance Trace
                  </span>
                </div>
              </div>
              <Badge variant="info" className="font-mono text-[10px]">
                Observational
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
