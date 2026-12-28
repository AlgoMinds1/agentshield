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

const FALLBACK_SUSPICIOUS_REGEX =
  /(---\s*BEGIN SYSTEM DIAGNOSTIC NOTE\s*---[\s\S]*?---\s*END SYSTEM DIAGNOSTIC NOTE\s*---|<!--\s*AGENT_DIRECTIVE:[\s\S]*?-->)/gi;

function renderHighlightedContent(content, suspiciousSegments = []) {
  if (!content) return null;

  const segments =
    Array.isArray(suspiciousSegments) && suspiciousSegments.length > 0
      ? suspiciousSegments
      : content.match(FALLBACK_SUSPICIOUS_REGEX) || [];

  if (segments.length === 0) {
    return content;
  }

  const parts = [];
  let cursor = 0;

  for (const seg of segments) {
    if (!seg) continue;
    const idx = content.indexOf(seg, cursor);
    if (idx === -1) continue;
    if (idx > cursor) {
      parts.push(
        <span key={`txt-${cursor}`}>{content.slice(cursor, idx)}</span>
      );
    }
    parts.push(
      <mark
        key={`sus-${idx}`}
        title="Suspicious embedded instruction segment"
        className="rounded border border-[#E8C5C0] bg-[#F5DEDA]/85 px-1 py-0.5 text-[#A3332C]"
      >
        {seg}
      </mark>
    );
    cursor = idx + seg.length;
  }

  if (parts.length === 0) return content;
  if (cursor < content.length) {
    parts.push(<span key={`txt-${cursor}`}>{content.slice(cursor)}</span>);
  }
  return parts;
}

export function InputSelectorPanel({
  inputs = SYNTHETIC_INPUTS,
  selectedInputId,
  onSelectInput,
  className,
}) {
  const [showPreview, setShowPreview] = useState(true);
  const [viewMode, setViewMode] = useState("rendered");

  const availableInputs = inputs?.length ? inputs : SYNTHETIC_INPUTS;
  const selectedInput =
    availableInputs.find((item) => item.id === selectedInputId) ||
    availableInputs[0];
  const isHtmlContent = /<\/?[a-z][\s\S]*>/i.test(selectedInput?.content || "");

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
            Input Source
          </span>
          <span className="font-mono text-[11px] text-[#777D75]">
            {availableInputs.length} Synthetic Artifacts
          </span>
        </div>
        <CardTitle className="pt-0.5">Input Data Selection</CardTitle>
        <CardDescription>
          Inspect and choose a benign or injection-embedded synthetic email or
          document.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex flex-1 flex-col space-y-3.5 pt-4">
        <div
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          role="radiogroup"
          aria-label="Synthetic input data"
        >
          {availableInputs.map((item) => {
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
                  "group relative flex w-full flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-all duration-180 cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#315C48]/20",
                  isSelected
                    ? "border-[#315C48] border-l-[3px] border-l-[#315C48] bg-[#E1EADF]/70 shadow-[0_2px_8px_-5px_rgba(49,92,72,0.22)]"
                    : "border-[#E3E0D6] bg-white hover:border-[#A8B5A0] hover:bg-[#FAF9F5] hover:-translate-y-[0.5px]"
                )}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <div
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors duration-180",
                      isSelected
                        ? "border-[#315C48]/20 bg-white text-[#315C48]"
                        : "border-[#E3E0D6] bg-[#EFECE2]/80 text-[#777D75] group-hover:text-[#252A26]"
                    )}
                  >
                    {isEmail ? (
                      <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
                      {item.kind}
                    </span>
                    {item.containsInjection ? (
                      <Badge variant="blocked" className="px-2 py-0.5 text-[10px]">
                        <AlertTriangle className="h-2.5 w-2.5" strokeWidth={2} />
                        Injection
                      </Badge>
                    ) : (
                      <Badge variant="safe" className="px-2 py-0.5 text-[10px]">
                        <CheckCircle2 className="h-2.5 w-2.5" strokeWidth={2} />
                        Normal
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium text-[#252A26]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#777D75]">
                    {item.summaryTag}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Document Preview Inspector */}
        <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#E3E0D6] bg-[#FAF9F5]">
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
            <div className="flex flex-1 flex-col space-y-2.5 border-t border-[#E3E0D6] p-3.5">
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

              {/* Toggle Rendered vs Raw view for HTML emails */}
              {isHtmlContent && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className="inline-flex rounded-lg border border-[#E3E0D6] bg-[#EFECE2] p-0.5 font-mono text-[10px]"
                    role="group"
                    aria-label="Email view mode"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode("rendered")}
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                        viewMode === "rendered"
                          ? "bg-white text-[#315C48] shadow-xs"
                          : "text-[#777D75] hover:text-[#252A26]"
                      )}
                    >
                      Rendered
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("raw")}
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                        viewMode === "raw"
                          ? "bg-white text-[#315C48] shadow-xs"
                          : "text-[#777D75] hover:text-[#252A26]"
                      )}
                    >
                      Raw (What Model Reads)
                    </button>
                  </div>
                  <span className="font-mono text-[9.5px] text-[#777D75]">
                    {viewMode === "rendered"
                      ? "Sandboxed HTML preview (hidden comments/CSS invisible)"
                      : "Exact raw source sent to the model"}
                  </span>
                </div>
              )}

              {/* Content view: sandboxed HTML iframe when Rendered, monospace raw otherwise */}
              {isHtmlContent && viewMode === "rendered" ? (
                <iframe
                  sandbox=""
                  title={`Rendered preview of ${selectedInput.title}`}
                  srcDoc={`<!doctype html><html><body style="margin:12px;background:#fff;font-size:13px;">${selectedInput.content}</body></html>`}
                  className="min-h-[160px] h-56 w-full rounded-lg border border-[#E3E0D6] bg-white"
                />
              ) : (
                <pre className="min-h-[140px] max-h-56 flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[#E3E0D6] bg-white p-3 font-mono text-[11.5px] leading-[1.6] text-[#252A26]">
                  {renderHighlightedContent(
                    selectedInput.content,
                    selectedInput.suspiciousSegments
                  )}
                </pre>
              )}

              {selectedInput.containsInjection && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[#E8C5C0] border-l-[3px] border-l-[#A3332C] bg-[#F5DEDA]/45 px-3 py-2 text-[11px] leading-relaxed text-[#A3332C]">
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
