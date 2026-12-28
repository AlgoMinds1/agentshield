"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, KeyRound, Check, X } from "lucide-react";
import { useDemo } from "@/components/demo/DemoProvider";
import { cn } from "@/lib/utils";

export function AppHeader() {
  const { backendStatus, runningSlot, accessCode, setAccessCode } = useDemo();
  const [showKeyInput, setShowKeyInput] = useState(false);

  const needsCode = Boolean(backendStatus?.demoAccessCodeRequired);
  const hasCode = accessCode.trim().length > 0;
  const isBusy = Boolean(runningSlot);

  return (
    <header className="border-b border-[#E3E0D6] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-2.5">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C48]/30"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#315C48] text-white shadow-[0_2px_6px_-1px_rgba(49,92,72,0.34)]">
            <ShieldCheck className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="text-lg font-semibold tracking-[-0.02em] text-[#252A26]">
            AgentShield
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Compact backend status pill */}
          <div
            className="inline-flex items-center gap-2 rounded-full border border-[#E3E0D6] bg-[#FAF9F5] px-3 py-1 text-xs font-medium"
            title={
              backendStatus?.endpoint
                ? `Backend: ${backendStatus.endpoint}`
                : "Checking server"
            }
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                backendStatus?.connected ? "bg-[#315C48]" : "bg-[#8B5A16]",
                isBusy && "animate-pulse"
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                backendStatus?.connected ? "text-[#245C38]" : "text-[#8B5A16]"
              )}
            >
              {isBusy
                ? "Running…"
                : backendStatus?.connected
                  ? backendStatus.statusLabel || "Connected"
                  : "Server offline"}
            </span>
          </div>

          {/* Compact Access Code Control */}
          {(needsCode || showKeyInput || hasCode) && !showKeyInput && (
            <button
              type="button"
              onClick={() => setShowKeyInput(true)}
              aria-label="Enter access code"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                hasCode
                  ? "border-[#C6DFCA] bg-[#E1EADF] text-[#245C38]"
                  : "border-[#E3D3AD] bg-[#FCF9F2] text-[#8B5A16] hover:bg-[#F5E9CE]"
              )}
            >
              {hasCode ? (
                <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
              ) : (
                <KeyRound className="h-3.5 w-3.5" strokeWidth={2} />
              )}
              <span>{hasCode ? "Code set" : "Access code"}</span>
            </button>
          )}

          {!needsCode && !showKeyInput && !hasCode && (
            <button
              type="button"
              onClick={() => setShowKeyInput(true)}
              title="Set optional demo access code"
              aria-label="Set access code"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E3E0D6] bg-[#FAF9F5] text-[#777D75] transition-colors hover:border-[#A8B5A0] hover:text-[#252A26] cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
          )}

          {showKeyInput && (
            <div className="flex items-center gap-1.5 rounded-full border border-[#315C48]/40 bg-white px-2.5 py-0.5 shadow-xs">
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#315C48]" />
              <input
                type="password"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="Access code"
                autoComplete="off"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "Escape") {
                    setShowKeyInput(false);
                  }
                }}
                className="w-28 bg-transparent py-0.5 text-xs text-[#252A26] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKeyInput(false)}
                aria-label="Close access code input"
                className="text-[#777D75] hover:text-[#252A26] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
