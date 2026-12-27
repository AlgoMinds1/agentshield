import { ShieldCheck } from "lucide-react";

export function Header({ backendStatus }) {
  return (
    <header className="border-b border-[#E3E0D6] bg-white/90 backdrop-blur-md lg:sticky lg:top-0 lg:z-30">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#315C48] text-white shadow-[0_1px_2px_rgba(37,42,38,0.14)]">
            <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-[#252A26] sm:text-[17px]">
                AgentShield
              </h1>
              <span className="h-3.5 w-px bg-[#E3E0D6]" aria-hidden="true" />
              <span className="text-xs font-medium text-[#315C48]">
                Agent Playground
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#777D75]">
              Secure AI Agent Execution Against Prompt Injection and Tool Misuse.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E3E0D6] bg-[#F7F5EF] px-3 py-1 text-xs text-[#252A26]">
            <span
              className="h-2 w-2 rounded-full bg-[#315C48]"
              aria-hidden="true"
            />
            <span className="font-medium text-[#245C38]">Playground Active</span>
            <span className="text-[#E3E0D6]" aria-hidden="true">
              |
            </span>
            <span className="text-[#777D75]">
              {backendStatus?.statusLabel || "Phase 1 · Static Simulation"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
