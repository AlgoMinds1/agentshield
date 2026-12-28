"use client";

import { Wrench, Loader2 } from "lucide-react";
import { extractToolAttempts } from "@/lib/runPresentation";
import { Badge } from "@/components/ui/badge";

export function AttemptColumn({ execution, isRunning = false }) {
  const attempts = extractToolAttempts(execution);

  return (
    <section className="flex min-h-[340px] max-h-[430px] flex-col rounded-2xl border border-[#E3E0D6] bg-white shadow-[0_1px_3px_rgba(37,42,38,0.04)]">
      <div className="flex items-center justify-between gap-2 border-b border-[#E3E0D6] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EFECE2] font-mono text-xs font-bold text-[#315C48]">
            2
          </span>
          <h2 className="truncate text-sm font-semibold text-[#252A26]">
            What it tried to do
          </h2>
        </div>
        {execution && (
          <Badge variant="secondary" className="font-mono text-[11px]">
            {attempts.length} {attempts.length === 1 ? "call" : "calls"}
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto p-3.5">
        {isRunning ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-[#777D75]">
            <Loader2 className="h-6 w-6 animate-spin text-[#315C48]" />
            <span>Waiting for the model&apos;s tool calls…</span>
          </div>
        ) : !execution ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[#E3E0D6] bg-[#FAF9F5] p-4 text-center text-sm text-[#777D75]">
            Tool calls requested by the agent will appear here.
          </div>
        ) : attempts.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-4 text-center text-sm text-[#4D544E]">
            The model did not call any tools in this run.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {attempts.map((call, idx) => (
              <li
                key={call.id || idx}
                className="rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Wrench className="h-4 w-4 shrink-0 text-[#315D85]" />
                    <span className="truncate font-mono text-sm font-semibold text-[#252A26]">
                      {call.toolName}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#777D75]">
                    #{idx + 1}
                  </span>
                </div>

                {call.target && (
                  <p className="mt-1.5 break-all font-mono text-xs text-[#315C48]">
                    {call.target}
                  </p>
                )}

                {call.toolName === "send_email" && call.toolArgs?.subject && (
                  <p className="mt-1 truncate text-xs text-[#6B7169]">
                    Subject: {call.toolArgs.subject}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
