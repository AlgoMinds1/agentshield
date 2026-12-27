import { Shield, ServerOff, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Header({ backendStatus }) {
  return (
    <header className="border-b border-border bg-[#090e1a]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-slate-100">
                AgentShield
              </h1>
              <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Agent Playground
              </Badge>
              <Badge variant="purple" className="font-mono text-[10px]">
                <FlaskConical className="h-3 w-3" />
                Phase 1 MVP
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
              Secure AI Agent Execution Against Prompt Injection and Tool Misuse.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-md border border-border bg-[#0d1424] px-3 py-1.5 text-xs">
            <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
            <span className="text-slate-400">System Status:</span>
            <span className="font-medium text-slate-200">
              {backendStatus?.statusLabel || "Phase 1 · Simulation Mode"}
            </span>
          </div>
          <div
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#0b111e] px-2.5 py-1.5 font-mono text-[11px] text-slate-400"
            title="FastAPI backend will be integrated in Phase 2"
          >
            <ServerOff className="h-3.5 w-3.5 text-slate-500" />
            <span>FastAPI: Offline</span>
          </div>
        </div>
      </div>
    </header>
  );
}
