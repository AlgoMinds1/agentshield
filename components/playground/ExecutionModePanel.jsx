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
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Execution Mode</CardTitle>
          <Badge variant="warning" className="font-mono text-[10px]">
            Placeholder Preview
          </Badge>
        </div>
        <CardDescription>
          Compare unprotected execution against AgentShield middleware. Both
          modes currently display static simulation previews until Phase 2
          backend integration.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {EXECUTION_MODES.map((mode) => {
            const isSelected = selectedMode === mode.id;
            const isProtected = mode.id === "protected";

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                aria-pressed={isSelected}
                className={cn(
                  "flex flex-col items-start rounded-lg border p-3.5 text-left transition-all cursor-pointer",
                  isSelected && !isProtected
                    ? "border-amber-500/50 bg-amber-500/[0.07]"
                    : isSelected && isProtected
                      ? "border-emerald-500/50 bg-emerald-500/[0.07]"
                      : "border-border bg-[#090f1d] hover:border-slate-700 hover:bg-[#0e1629]"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isProtected ? (
                      <ShieldCheck
                        className={cn(
                          "h-4 w-4",
                          isSelected ? "text-emerald-400" : "text-slate-400"
                        )}
                      />
                    ) : (
                      <ShieldAlert
                        className={cn(
                          "h-4 w-4",
                          isSelected ? "text-amber-400" : "text-slate-400"
                        )}
                      />
                    )}
                    <span className="text-sm font-medium text-slate-100">
                      {mode.name}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      isSelected
                        ? isProtected
                          ? "bg-emerald-400"
                          : "bg-amber-400"
                        : "bg-slate-700"
                    )}
                  />
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {mode.description}
                </p>

                <span className="mt-2.5 inline-block rounded border border-slate-800 bg-[#070b14] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {mode.placeholderBadge}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-md border border-blue-500/20 bg-blue-500/5 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
          <span>
            No live LLM or active prompt-injection defense is running in Phase
            1. Selecting a mode previews the corresponding synthetic trace.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
