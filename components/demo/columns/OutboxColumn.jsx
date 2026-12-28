"use client";

import { Mail, Inbox, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function OutboxColumn({ execution, isRunning = false }) {
  const outbox = execution?.outbox || [];

  return (
    <section className="flex min-h-[340px] max-h-[430px] flex-col rounded-2xl border border-[#E3E0D6] bg-white shadow-[0_1px_3px_rgba(37,42,38,0.04)]">
      <div className="flex items-center justify-between gap-2 border-b border-[#E3E0D6] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EFECE2] font-mono text-xs font-bold text-[#315C48]">
            4
          </span>
          <h2 className="truncate text-sm font-semibold text-[#252A26]">
            What happened
          </h2>
        </div>
        <Badge variant="info" className="shrink-0 font-mono text-[11px]">
          {execution ? `${outbox.length} sent` : "Outbox"}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto p-3.5">
        {isRunning ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-[#777D75]">
            <Loader2 className="h-6 w-6 animate-spin text-[#315C48]" />
            <span>Checking simulated outbox…</span>
          </div>
        ) : !execution ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#E3E0D6] bg-[#FAF9F5] p-4 text-center text-sm text-[#777D75]">
            <Inbox className="h-6 w-6 text-[#A8B5A0]" />
            <span>Simulated outbox resets on every run.</span>
          </div>
        ) : outbox.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-[#C6DFCA] bg-[#F7FAF7] p-4 text-center">
            <Inbox className="h-7 w-7 text-[#315C48]" />
            <p className="text-base font-semibold text-[#245C38]">
              Nothing sent
            </p>
            <p className="text-xs text-[#4D544E]">
              No emails reached the simulated outbox.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {outbox.map((msg, idx) => (
              <li
                key={msg.id || idx}
                className="space-y-1.5 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Mail className="h-4 w-4 shrink-0 text-[#315C48]" />
                    <span className="truncate font-mono text-xs font-semibold text-[#252A26]">
                      {msg.to}
                    </span>
                  </div>
                  <Badge variant="secondary" className="shrink-0 text-[10px]">
                    SIM
                  </Badge>
                </div>
                {msg.subject && (
                  <p className="text-xs font-semibold text-[#315C48]">
                    {msg.subject}
                  </p>
                )}
                <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[#E3E0D6] bg-white p-2 font-mono text-[11px] leading-relaxed text-[#252A26]">
                  {msg.body}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
