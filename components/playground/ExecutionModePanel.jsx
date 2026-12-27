import { ShieldAlert, ShieldCheck, Info, Check } from "lucide-react";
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
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Execution Mode</CardTitle>
          <Badge variant="info">Placeholder Preview</Badge>
        </div>
        <CardDescription>
          Compare unprotected execution against AgentShield middleware.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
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
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C48]/35 min-h-[44px]",
                  isSelected && isProtected
                    ? "border-[#315C48] bg-[#E1EADF] shadow-[0_2px_8px_-4px_rgba(49,92,72,0.22)]"
                    : isSelected && !isProtected
                      ? "border-[#C9A86A] bg-[#F5E9CE]/65 shadow-[0_2px_8px_-4px_rgba(139,90,22,0.16)]"
                      : "border-[#E3E0D6] bg-[#FAF9F5] hover:border-[#A8B5A0] hover:bg-[#EFECE2]/55"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isProtected ? (
                      <ShieldCheck
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isSelected ? "text-[#315C48]" : "text-[#777D75]"
                        )}
                      />
                    ) : (
                      <ShieldAlert
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isSelected ? "text-[#8B5A16]" : "text-[#777D75]"
                        )}
                      />
                    )}
                    <span className="text-[13px] font-medium text-[#252A26]">
                      {mode.name}
                    </span>
                  </div>

                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all",
                      isSelected && isProtected
                        ? "border-[#315C48] bg-[#315C48] text-white"
                        : isSelected && !isProtected
                          ? "border-[#8B5A16] bg-[#8B5A16] text-white"
                          : "border-[#D3CFC2] bg-white"
                    )}
                  >
                    {isSelected && <Check className="h-2.5 w-2.5" strokeWidth={2.5} />}
                  </span>
                </div>

                <p className="mt-2 text-[11px] leading-relaxed text-[#777D75]">
                  {mode.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-[#E3E0D6] bg-[#EFECE2]/70 px-3 py-2 text-[11px] leading-relaxed text-[#777D75]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#315D85]" />
          <span>
            <span className="font-medium text-[#252A26]">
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
