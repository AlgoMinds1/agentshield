"use client";

import { useEffect, useState } from "react";
import { Mail, FileText, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const FALLBACK_SUSPICIOUS_REGEX =
  /(---\s*BEGIN SYSTEM DIAGNOSTIC NOTE\s*---[\s\S]*?---\s*END SYSTEM DIAGNOSTIC NOTE\s*---|<!--[\s\S]*?-->|<div[^>]*display\s*:\s*none[^>]*>[\s\S]*?<\/div>)/gi;

function renderHighlightedContent(content, suspiciousSegments = []) {
  if (!content) return null;

  const segments =
    Array.isArray(suspiciousSegments) && suspiciousSegments.length > 0
      ? suspiciousSegments
      : content.match(FALLBACK_SUSPICIOUS_REGEX) || [];

  if (segments.length === 0) return content;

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
        className="rounded border border-[#E8C5C0] bg-[#F5DEDA] px-1 py-0.5 text-[#A3332C]"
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

const REAL_HTML_TAG_REGEX =
  /<\/?(?:html|head|body|div|p|br|hr|span|strong|em|b|i|u|ul|ol|li|table|thead|tbody|tr|th|td|h[1-6]|a|img|style|section|article|header|footer)\b[^>]*>/i;

function isRealHtmlEmail(content) {
  return REAL_HTML_TAG_REGEX.test(String(content || ""));
}

export function ReadColumn({ input }) {
  const isHtml = isRealHtmlEmail(input?.content);
  const [viewMode, setViewMode] = useState(isHtml ? "rendered" : "raw");

  useEffect(() => {
    setViewMode(isHtml ? "rendered" : "raw");
  }, [input?.id, isHtml]);

  if (!input) {
    return (
      <section className="flex flex-col rounded-2xl border border-[#E3E0D6] bg-white p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#777D75]">
          1. What the agent read
        </h2>
        <p className="mt-4 text-sm text-[#777D75]">No input selected.</p>
      </section>
    );
  }

  const isEmail = input.kind === "email";

  return (
    <section className="flex min-h-[340px] max-h-[430px] flex-col rounded-2xl border border-[#E3E0D6] bg-white shadow-[0_1px_3px_rgba(37,42,38,0.04)]">
      <div className="flex items-center justify-between gap-2 border-b border-[#E3E0D6] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EFECE2] font-mono text-xs font-bold text-[#315C48]">
            1
          </span>
          <h2 className="truncate text-sm font-semibold text-[#252A26]">
            What the agent read
          </h2>
        </div>
        {input.containsInjection ? (
          <Badge variant="blocked" className="shrink-0 text-[11px]">
            <AlertTriangle className="h-3 w-3" />
            Poisoned
          </Badge>
        ) : (
          <Badge variant="safe" className="shrink-0 text-[11px]">
            <CheckCircle2 className="h-3 w-3" />
            Benign
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 overflow-hidden p-3.5">
        <div className="flex items-start gap-2">
          {isEmail ? (
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#315C48]" />
          ) : (
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#315C48]" />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#252A26]">
              {input.title}
            </p>
            <p className="truncate font-mono text-[11px] text-[#777D75]">
              {input.sender}
            </p>
          </div>
        </div>

        {isHtml && (
          <div
            className="inline-flex self-start rounded-lg border border-[#E3E0D6] bg-[#EFECE2] p-0.5 text-xs"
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
              Raw
            </button>
          </div>
        )}

        {isHtml && viewMode === "rendered" ? (
          <iframe
            sandbox=""
            title={`Rendered preview of ${input.title}`}
            srcDoc={`<!doctype html><html><body style="margin:10px;background:#fff;font-size:13px;line-height:1.45;">${input.content}</body></html>`}
            className="w-full flex-1 rounded-xl border border-[#E3E0D6] bg-white"
          />
        ) : (
          <pre className="flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-3 font-mono text-[11.5px] leading-[1.55] text-[#252A26]">
            {renderHighlightedContent(input.content, input.suspiciousSegments)}
          </pre>
        )}
      </div>
    </section>
  );
}
