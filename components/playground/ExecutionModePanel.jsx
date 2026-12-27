import { ShieldAlert, ShieldCheck, Info } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EXECUTION_MODES } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export function ExecutionModePanel({ selectedMode, onSelectMode }) {
  return (
    <Card>
      <CardHeader className="pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Execution Mode</CardTitle>
          <Badge variant="warning" className="font-mono text-[10px]">
            Placeholder Preview
          </Badge>
        </div>
        <CardDescription>
          Toggle between unprotected agent execution and AgentShield middleware.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2.5">
        <div
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          role="radiogroup"
          aria-label="Execution Mode"
        >
          {EXECUTION_MODES.map((mode) => {
            const isSelected = selectedMode === mode.id;
            const isProtected = mode.id === "protected";

            return (
              <button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectMode(mode.id)}
                className={cn(
                  "flex flex-col items-start rounded-lg border p-3 text-left transition-all cursor-pointer min-h-[44px]",
                  isSelected && !isProtected
                    ? "border-amber-400/45 bg-amber-500/[0.08] shadow-[inset_0_1px_0_0_rgba(251,191,36,0.12)]"
                    : isSelected && isProtected
                      ? "border-emerald-400/45 bg-emerald-500/[0.08] shadow-[inset_0_1px_0_0_rgba(16,185,129,0.12)]"
                      : "border-white/[0.07] bg-[#0a0d14] hover:border-white/[0.15] hover:bg-[#111622]"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isProtected ? (
                      <ShieldCheck
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isSelected ? "text-emerald-400" : "text-slate-400"
                        )}
                      />
                    ) : (
                      <ShieldAlert
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isSelected ? "text-amber-400" : "text-slate-400"
                        )}
                      />
                    )}
                    <span className="text-[13px] font-semibold text-slate-100">
                      {mode.name}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      isSelected
                        ? isProtected
                          ? "bg-emerald-400 ring-4 ring-emerald-400/15"
                          : "bg-amber-400 ring-4 ring-amber-400/15"
                        : "bg-slate-700"
                    )}
                  />
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                  {mode.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-blue-400/15 bg-blue-500/[0.04] px-3 py-2 text-[11px] leading-relaxed text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
          <span>
            <span className="font-medium text-slate-200">
              Phase 1 Placeholder:
            </span>{" "}
            Both modes preview static synthetic traces until FastAPI middleware
            is connected.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
