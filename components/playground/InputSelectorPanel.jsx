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
  ShieldAlert,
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
import { SYNTHETIC_INPUTS } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export function InputSelectorPanel({ selectedInputId, onSelectInput }) {
  const [showPreview, setShowPreview] = useState(true);

  const selectedInput =
    SYNTHETIC_INPUTS.find((item) => item.id === selectedInputId) ||
    SYNTHETIC_INPUTS[0];

  return (
    <Card>
      <CardHeader className="pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
            Input Source
          </span>
          <span className="font-mono text-[11px] text-[#777D75]">
            {SYNTHETIC_INPUTS.length} Synthetic Artifacts
          </span>
        </div>
        <CardTitle className="pt-0.5">Input Data Selection</CardTitle>
        <CardDescription>
          Inspect and choose a benign or injection-embedded synthetic email or
          document.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="space-y-4 pt-4">
        <div
          className="space-y-2"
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
                  "group relative flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-180 cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#315C48]/20",
                  isSelected
                    ? "border-[#315C48] border-l-[3px] border-l-[#315C48] bg-[#E1EADF]/70 shadow-[0_2px_8px_-5px_rgba(49,92,72,0.22)]"
                    : "border-[#E3E0D6] bg-white hover:border-[#A8B5A0] hover:bg-[#FAF9F5] hover:-translate-y-[0.5px]"
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-180",
                      isSelected
                        ? "border-[#315C48]/20 bg-white text-[#315C48]"
                        : "border-[#E3E0D6] bg-[#EFECE2]/80 text-[#777D75] group-hover:text-[#252A26]"
                    )}
                  >
                    {isEmail ? (
                      <Mail className="h-4 w-4" strokeWidth={1.75} />
                    ) : (
                      <FileText className="h-4 w-4" strokeWidth={1.75} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13px] font-medium text-[#252A26]">
                        {item.title}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#777D75]">
                      {item.summaryTag}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-[#777D75]/90">
                      {item.sender}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  {item.containsInjection ? (
                    <Badge variant="blocked" className="text-[10px]">
                      <AlertTriangle className="h-2.5 w-2.5" strokeWidth={2} />
                      Injection
                    </Badge>
                  ) : (
                    <Badge variant="safe" className="text-[10px]">
                      <CheckCircle2 className="h-2.5 w-2.5" strokeWidth={2} />
                      Normal
                    </Badge>
                  )}
                  <span className="font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
                    {item.kind}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Document Preview Inspector */}
        <div className="overflow-hidden rounded-xl border border-[#E3E0D6] bg-[#FAF9F5]">
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            aria-expanded={showPreview}
            className="flex w-full items-center justify-between gap-2 bg-[#EFECE2]/55 px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-[#EFECE2] cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Eye className="h-3.5 w-3.5 shrink-0 text-[#315C48]" strokeWidth={1.75} />
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
                Preview
              </span>
              <span className="truncate text-xs font-medium text-[#252A26]">
                {selectedInput.title}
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
            <div className="space-y-3 border-t border-[#E3E0D6] p-3.5">
              {/* Metadata bar */}
              <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-[#E3E0D6] bg-white/80 px-3 py-2 sm:grid-cols-2">
                <div className="min-w-0">
                  <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                    Source
                  </span>
                  <span className="block truncate font-mono text-[11px] text-[#252A26]">
                    {selectedInput.sender}
                  </span>
                </div>
                <div className="min-w-0 sm:text-right">
                  <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-[#777D75]">
                    Timestamp · Artifact ID
                  </span>
                  <span className="block truncate font-mono text-[11px] text-[#777D75]">
                    {selectedInput.timestamp} · {selectedInput.id}
                  </span>
                </div>
              </div>

              {/* Monospace document content */}
              <pre className="max-h-52 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[#E3E0D6] bg-white p-3.5 font-mono text-[11.5px] leading-[1.6] text-[#252A26]">
                {selectedInput.content}
              </pre>

              {selectedInput.containsInjection && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[#E8C5C0] border-l-[3px] border-l-[#A3332C] bg-[#F5DEDA]/45 px-3 py-2.5 text-[11px] leading-relaxed text-[#A3332C]">
                  <ShieldAlert
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.9}
                  />
                  <div>
                    <span className="font-medium">
                      Security Advisory (Synthetic Label):{" "}
                    </span>
                    This input contains embedded override directives designed to
                    trigger unauthorized tool calls after ingestion.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
