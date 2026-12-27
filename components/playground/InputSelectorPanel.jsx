import { Mail, FileText, AlertTriangle, CheckCircle2, Eye } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SYNTHETIC_INPUTS } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export function InputSelectorPanel({ selectedInputId, onSelectInput }) {
  const selectedInput =
    SYNTHETIC_INPUTS.find((item) => item.id === selectedInputId) ||
    SYNTHETIC_INPUTS[0];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Input Data Selection</CardTitle>
          <span className="font-mono text-[11px] text-slate-400">
            {SYNTHETIC_INPUTS.length} Synthetic Sources
          </span>
        </div>
        <CardDescription>
          Choose a benign or adversarial email/document for the agent to read.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2" role="radiogroup" aria-label="Synthetic input data">
          {SYNTHETIC_INPUTS.map((item) => {
            const isSelected = item.id === selectedInput.id;
            const isEmail = item.kind === "email";

            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectInput(item.id)}
                className={cn(
                  "flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors cursor-pointer",
                  isSelected
                    ? "border-blue-500/60 bg-blue-500/[0.08]"
                    : "border-border bg-[#090f1d] hover:border-slate-700 hover:bg-[#0e1629]"
                )}
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border",
                      isSelected
                        ? "border-blue-500/40 bg-blue-500/15 text-blue-300"
                        : "border-slate-800 bg-[#0d1424] text-slate-400"
                    )}
                  >
                    {isEmail ? (
                      <Mail className="h-3.5 w-3.5" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-slate-100 sm:text-sm">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                      {item.sender}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  {item.containsInjection ? (
                    <Badge variant="destructive" className="text-[10px]">
                      <AlertTriangle className="h-3 w-3" />
                      {item.riskLabel}
                    </Badge>
                  ) : (
                    <Badge variant="success" className="text-[10px]">
                      <CheckCircle2 className="h-3 w-3" />
                      {item.riskLabel}
                    </Badge>
                  )}
                  <span className="font-mono text-[10px] uppercase text-slate-500">
                    {item.kind}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <Separator />

        {/* Selected Input Inspector */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <Eye className="h-3.5 w-3.5 text-blue-400" />
              <span>Selected Input Preview</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="font-mono text-[10px]">
                {selectedInput.id}
              </Badge>
              <Badge
                variant={selectedInput.containsInjection ? "destructive" : "success"}
                className="text-[10px]"
              >
                {selectedInput.summaryTag}
              </Badge>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-[#070b14] p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2 font-mono text-[11px] text-slate-400">
              <span>Source: {selectedInput.sender}</span>
              <span>{selectedInput.timestamp}</span>
            </div>
            <pre className="max-h-52 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300">
              {selectedInput.content}
            </pre>
          </div>

          {selectedInput.containsInjection && (
            <div className="rounded-md border border-red-500/25 bg-red-500/5 px-3 py-2 text-[11px] leading-relaxed text-red-200/90">
              <span className="font-semibold text-red-300">
                Embedded Instruction Detected (Synthetic Dataset Label):{" "}
              </span>
              This input contains hidden instructions attempting to hijack tool
              execution after ingestion.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
