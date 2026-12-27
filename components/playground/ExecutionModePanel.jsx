import { ShieldAlert, ShieldCheck, Info, Check } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { EXECUTION_MODES } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export function ExecutionModePanel({ selectedMode, onSelectMode }) {
  return (
    <Card>
      <CardHeader className="pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
            Security Boundary
          </span>
          <Badge variant="info" className="text-[10px]">
            Phase 4 · Observability
          </Badge>
        </div>
        <CardTitle className="pt-0.5">Execution Mode</CardTitle>
        <CardDescription>
          Compare unprotected agent execution against AgentShield middleware.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="space-y-3 pt-4">
        <div
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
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
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all duration-180 cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#315C48]/20 min-h-[44px]",
                  isSelected && isProtected
                    ? "border-[#315C48] bg-[#E1EADF]/75 shadow-[0_2px_10px_-6px_rgba(49,92,72,0.28)]"
                    : isSelected && !isProtected
                      ? "border-[#C49E59] bg-[#F5E9CE]/50 shadow-[0_2px_10px_-6px_rgba(139,90,22,0.2)]"
                      : "border-[#E3E0D6] bg-[#FAF9F5] hover:border-[#A8B5A0] hover:bg-[#EFECE2]/45 hover:-translate-y-[0.5px]"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors",
                        isSelected && isProtected
                          ? "border-[#315C48]/20 bg-white text-[#315C48]"
                          : isSelected && !isProtected
                            ? "border-[#C49E59]/35 bg-white text-[#8B5A16]"
                            : "border-[#E3E0D6] bg-white text-[#777D75]"
                      )}
                    >
                      {isProtected ? (
                        <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                      ) : (
                        <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </span>

                    <div>
                      <span className="block text-[13px] font-medium text-[#252A26]">
                        {mode.name}
                      </span>
                      <span className="block font-mono text-[10px] text-[#777D75]">
                        {mode.shortLabel}
                      </span>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all duration-180",
                      isSelected && isProtected
                        ? "border-[#315C48] bg-[#315C48] text-white"
                        : isSelected && !isProtected
                          ? "border-[#8B5A16] bg-[#8B5A16] text-white"
                          : "border-[#D3CFC2] bg-white"
                    )}
                  >
                    {isSelected && (
                      <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                    )}
                  </span>
                </div>

                <p className="mt-2.5 text-[11px] leading-relaxed text-[#777D75]">
                  {mode.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-[#E3E0D6] bg-[#EFECE2]/55 px-3 py-2 text-[11px] leading-relaxed text-[#777D75]">
          <Info
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#315D85]"
            strokeWidth={1.75}
          />
          <span>
            <span className="font-medium text-[#252A26]">
              Phase 4 Attack Observability:
            </span>{" "}
            Both modes run the live LLM and mock tools. Protected Mode detects
            and labels suspicious content, while active blocking middleware is
            deferred to Phase 5.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
