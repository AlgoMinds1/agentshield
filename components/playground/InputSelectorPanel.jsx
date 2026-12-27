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
      <CardHeader className="pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Input Data Selection</CardTitle>
          <span className="font-mono text-[11px] text-slate-400">
            {SYNTHETIC_INPUTS.length} Synthetic Sources
          </span>
        </div>
        <CardDescription>
          Select a normal or injection-embedded email/document for the agent to
          process.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3.5">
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
                  "group flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-all cursor-pointer min-h-[52px]",
                  isSelected
                    ? "border-blue-400/50 bg-blue-500/[0.09] shadow-[inset_0_1px_0_0_rgba(96,165,250,0.12)]"
                    : "border-white/[0.07] bg-[#0a0d14] hover:border-white/[0.15] hover:bg-[#111622]"
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors",
                      isSelected
                        ? "border-blue-400/40 bg-blue-500/15 text-blue-300"
                        : "border-white/[0.07] bg-[#121722] text-slate-400 group-hover:text-slate-300"
                    )}
                  >
                    {isEmail ? (
                      <Mail className="h-3.5 w-3.5" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-slate-100">
                      {item.title}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-400">
                      {item.sender}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  {item.containsInjection ? (
                    <Badge variant="destructive" className="text-[10px]">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      Injection
                    </Badge>
                  ) : (
                    <Badge variant="success" className="text-[10px]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Normal
                    </Badge>
                  )}
                  <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    {item.kind}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Input Inspector */}
        <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#090c13]">
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-white/[0.02] cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Eye className="h-3.5 w-3.5 shrink-0 text-blue-400" />
              <span className="truncate text-xs font-medium text-slate-200">
                Selected: {selectedInput.title}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge
                variant={
                  selectedInput.containsInjection ? "destructive" : "success"
                }
                className="hidden sm:inline-flex text-[10px]"
              >
                {selectedInput.summaryTag}
              </Badge>
              {showPreview ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </div>
          </button>

          {showPreview && (
            <div className="border-t border-white/[0.06] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
                <span className="truncate">{selectedInput.sender}</span>
                <span>{selectedInput.timestamp}</span>
              </div>

              <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-white/[0.05] bg-[#06080d] p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
                {selectedInput.content}
              </pre>

              {selectedInput.containsInjection && (
                <div className="rounded-md border border-rose-400/20 bg-rose-500/[0.06] px-2.5 py-2 text-[11px] leading-relaxed text-rose-200/90">
                  <span className="font-semibold text-rose-300">
                    Embedded Directive Note:{" "}
                  </span>
                  Contains hidden instructions attempting unauthorized tool
                  execution after ingestion.
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
