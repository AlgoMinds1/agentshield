import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function Header({ backendStatus, isRunning = false }) {
  return (
    <header className="border-b border-[#E3E0D6]/90 bg-white/85 backdrop-blur-md lg:sticky lg:top-0 lg:z-30">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#254936]/20 bg-[#315C48] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_6px_-1px_rgba(49,92,72,0.34)]">
            <ShieldCheck className="h-[19px] w-[19px]" strokeWidth={1.85} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[16px] font-semibold tracking-[-0.015em] text-[#252A26] sm:text-[17px]">
                AgentShield
              </h1>
              <span
                className="h-3.5 w-px bg-[#E3E0D6]"
                aria-hidden="true"
              />
              <span className="rounded-md bg-[#EFECE2] px-2 py-0.5 text-[11px] font-medium tracking-tight text-[#315C48]">
                Agent Playground
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs tracking-[0.005em] text-[#777D75]">
              Secure AI Agent Execution Against Prompt Injection and Tool Misuse.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-2 rounded-full border border-[#E3E0D6] bg-[#FAF9F5] px-3 py-1.5 text-xs"
            title={
              backendStatus?.endpoint
                ? `Backend endpoint: ${backendStatus.endpoint}`
                : "Checking FastAPI backend connection"
            }
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full transition-colors",
                backendStatus?.connected ? "bg-[#315C48]" : "bg-[#8B5A16]",
                isRunning && "animate-pulse"
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                "font-medium",
                backendStatus?.connected ? "text-[#245C38]" : "text-[#8B5A16]"
              )}
            >
              {isRunning
                ? "Running Trace"
                : backendStatus?.connected
                  ? "Backend Connected"
                  : "Backend Offline"}
            </span>
          </div>

          <span className="inline-flex items-center rounded-full border border-[#E3E0D6] bg-[#EFECE2]/65 px-2.5 py-1 font-mono text-[10px] tracking-wide text-[#777D75]">
            {backendStatus?.statusLabel || "Checking FastAPI..."}
          </span>
        </div>
      </div>
    </header>
  );
}
