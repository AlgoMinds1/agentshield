"use client";

import { useState } from "react";
import {
  Mail,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SYNTHETIC_INPUTS } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export function InputSelectorPanel({ selectedInputId, onSelectInput }) {
  const [showPreview, setShowPreview] = useState(true);

  const selectedInput =
    SYNTHETIC_INPUTS.find((item) => item.id === selectedInputId) ||
    SYNTHETIC_INPUTS[0];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Input Data Selection</CardTitle>
          <span className="font-mono text-[11px] text-[#777D75]">
            {SYNTHETIC_INPUTS.length} Sources
          </span>
        </div>
        <CardDescription>
          Choose a benign or injection-embedded synthetic email or document.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div
          className="space-y-2.5"
          role="radiogroup"
          aria-label="Synthetic input data"
        >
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
                  "group flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C48]/35",
                  isSelected
                    ? "border-[#315C48] bg-[#E1EADF] shadow-[0_2px_8px_-4px_rgba(49,92,72,0.18)]"
                    : "border-[#E3E0D6] bg-white hover:border-[#A8B5A0] hover:bg-[#FAF9F5] hover:-translate-y-[1px]"
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      isSelected
                        ? "border-[#315C48]/25 bg-white text-[#315C48]"
                        : "border-[#E3E0D6] bg-[#EFECE2] text-[#777D75] group-hover:text-[#252A26]"
                    )}
                  >
                    {isEmail ? (
                      <Mail className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#252A26]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#777D75]">
                      {item.summaryTag} ·{" "}
                      <span className="font-mono">{item.sender}</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  {item.containsInjection ? (
                    <Badge variant="blocked" className="text-[10px]">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      Injection
                    </Badge>
                  ) : (
                    <Badge variant="safe" className="text-[10px]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Normal
                    </Badge>
                  )}
                  <span className="font-mono text-[9px] uppercase tracking-wider text-[#777D75]">
                    {item.kind}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Input Inspector */}
        <div className="overflow-hidden rounded-xl border border-[#E3E0D6] bg-[#EFECE2]/65">
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[#EFECE2] cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Eye className="h-3.5 w-3.5 shrink-0 text-[#315C48]" />
              <span className="truncate text-xs font-medium text-[#252A26]">
                Selected: {selectedInput.title}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge
                variant={selectedInput.containsInjection ? "blocked" : "safe"}
                className="hidden sm:inline-flex text-[10px]"
              >
                {selectedInput.summaryTag}
              </Badge>
              {showPreview ? (
                <ChevronUp className="h-4 w-4 text-[#777D75]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#777D75]" />
              )}
            </div>
          </button>

          {showPreview && (
            <div className="space-y-2.5 border-t border-[#E3E0D6] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#777D75]">
                <span className="truncate">{selectedInput.sender}</span>
                <span>{selectedInput.timestamp}</span>
              </div>

              <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[#E3E0D6] bg-white p-3 font-mono text-[11px] leading-relaxed text-[#252A26]">
                {selectedInput.content}
              </pre>

              {selectedInput.containsInjection && (
                <div className="rounded-lg border border-[#A3332C]/20 bg-[#F5DEDA]/65 px-3 py-2 text-[11px] leading-relaxed text-[#A3332C]">
                  <span className="font-medium">
                    Embedded Instruction Notice:{" "}
                  </span>
                  This synthetic input contains hidden directives attempting to
                  trigger unauthorized tool calls.
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
