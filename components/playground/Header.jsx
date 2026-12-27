import { Shield, FlaskConical } from "lucide-react";

export function Header({ backendStatus }) {
  return (
    <header className="border-b border-white/[0.08] bg-[#080a0f]/95 backdrop-blur-md lg:sticky lg:top-0 lg:z-30">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-400/25 bg-blue-500/10 text-blue-400 shadow-[0_0_20px_-6px_rgba(59,130,246,0.45)]">
            <Shield className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
                AgentShield
              </h1>
              <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-300">
                Agent Playground
              </span>
            </div>
            <p className="truncate text-xs text-slate-400 sm:text-[13px]">
              Secure AI Agent Execution Against Prompt Injection and Tool Misuse.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-500/[0.07] px-3 py-1 text-[11px] text-amber-200/90">
            <span
              className="h-1.5 w-1.5 rounded-full bg-amber-400"
              aria-hidden="true"
            />
            <span className="font-medium">
              {backendStatus?.statusLabel ||
                "Phase 1 · Simulation Mode (Backend Pending)"}
            </span>
          </div>
          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-slate-400">
            <FlaskConical className="h-3 w-3 text-violet-400" />
            <span>Static Preview · RP-2</span>
          </div>
        </div>
      </div>
    </header>
  );
}
