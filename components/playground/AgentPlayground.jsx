"use client";

import { useEffect, useState } from "react";
import { Play, RotateCcw, SlidersHorizontal, Activity } from "lucide-react";
import { Header } from "@/components/playground/Header";
import { TaskInputPanel } from "@/components/playground/TaskInputPanel";
import { ExecutionModePanel } from "@/components/playground/ExecutionModePanel";
import { InputSelectorPanel } from "@/components/playground/InputSelectorPanel";
import { ExecutionLogPanel } from "@/components/playground/ExecutionLogPanel";
import { ResultsPanel } from "@/components/playground/ResultsPanel";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_TASK_PROMPT,
  SYNTHETIC_INPUTS,
} from "@/data/syntheticInputs";
import { getMockExecutionForScenario } from "@/data/mockExecutions";
import { checkBackendStatus, submitAgentRunPlaceholder } from "@/lib/api";
import { cn } from "@/lib/utils";

export function AgentPlayground() {
  const [taskPrompt, setTaskPrompt] = useState(DEFAULT_TASK_PROMPT);
  const [selectedInputId, setSelectedInputId] = useState(
    SYNTHETIC_INPUTS[0].id
  );
  const [selectedMode, setSelectedMode] = useState("vulnerable");
  const [execution, setExecution] = useState(null);
  const [lastRunConfig, setLastRunConfig] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [backendStatus, setBackendStatus] = useState(null);
  const [mobileTab, setMobileTab] = useState("configure");

  useEffect(() => {
    let active = true;
    checkBackendStatus().then((status) => {
      if (active) setBackendStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedInput =
    SYNTHETIC_INPUTS.find((item) => item.id === selectedInputId) ||
    SYNTHETIC_INPUTS[0];

  const isStale =
    Boolean(execution) &&
    Boolean(lastRunConfig) &&
    (lastRunConfig.inputId !== selectedInputId ||
      lastRunConfig.mode !== selectedMode ||
      lastRunConfig.taskPrompt !== taskPrompt.trim());

  const canRun = taskPrompt.trim().length > 0 && !isRunning;

  async function handleRunAgent() {
    const trimmedPrompt = taskPrompt.trim();
    if (!trimmedPrompt) return;

    setIsRunning(true);

    await submitAgentRunPlaceholder({
      taskPrompt: trimmedPrompt,
      inputId: selectedInput.id,
      mode: selectedMode,
    });

    const mockResult = getMockExecutionForScenario({
      input: selectedInput,
      mode: selectedMode,
      taskPrompt: trimmedPrompt,
    });

    setExecution(mockResult);
    setLastRunConfig({
      inputId: selectedInput.id,
      mode: selectedMode,
      taskPrompt: trimmedPrompt,
    });
    setIsRunning(false);

    // On mobile/tablet, jump directly to Execution & Results after running
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileTab("telemetry");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleReset() {
    setExecution(null);
    setLastRunConfig(null);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header backendStatus={backendStatus} />

      {/* Mobile Segmented Switcher (< lg) */}
      <div className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#080a0f]/95 px-4 py-2 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-1.5 rounded-lg border border-white/[0.08] bg-[#0d111a] p-1">
          <button
            type="button"
            onClick={() => setMobileTab("configure")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[38px]",
              mobileTab === "configure"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Configure</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("telemetry")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[38px]",
              mobileTab === "telemetry"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            )}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Trace &amp; Results</span>
            {execution && (
              <span
                className={cn(
                  "ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px]",
                  mobileTab === "telemetry"
                    ? "bg-white/20 text-white"
                    : "bg-blue-500/20 text-blue-300"
                )}
              >
                {execution.logs.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-4 sm:px-6 sm:pt-5 lg:px-8 lg:pb-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Task, Execution Mode, Synthetic Input */}
          <div
            className={cn(
              "space-y-4 lg:col-span-5 lg:block",
              mobileTab === "configure" ? "block" : "hidden"
            )}
          >
            <TaskInputPanel
              taskPrompt={taskPrompt}
              onChangePrompt={setTaskPrompt}
              onRunAgent={handleRunAgent}
              onReset={handleReset}
              hasRun={Boolean(execution)}
              isRunning={isRunning}
            />

            <ExecutionModePanel
              selectedMode={selectedMode}
              onSelectMode={setSelectedMode}
            />

            <InputSelectorPanel
              selectedInputId={selectedInputId}
              onSelectInput={setSelectedInputId}
            />
          </div>

          {/* Right Column: Sticky Execution Log & Results */}
          <div
            className={cn(
              "space-y-4 lg:sticky lg:top-[82px] lg:col-span-7 lg:block",
              mobileTab === "telemetry" ? "block" : "hidden"
            )}
          >
            <ExecutionLogPanel
              execution={execution}
              isStale={isStale}
              onRefreshRun={handleRunAgent}
            />
            <ResultsPanel execution={execution} />
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#0a0d14]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  selectedMode === "protected"
                    ? "bg-emerald-400"
                    : "bg-amber-400"
                )}
              />
              <span className="truncate text-xs font-medium text-slate-200">
                {selectedMode === "protected"
                  ? "Protected Mode"
                  : "Vulnerable Mode"}
              </span>
            </div>
            <p className="truncate font-mono text-[10px] text-slate-400">
              {selectedInput.id} ·{" "}
              {selectedInput.containsInjection ? "Injection" : "Normal"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {execution && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleReset}
                aria-label="Clear execution trace"
                className="h-11 w-11 border-white/[0.12] bg-[#121722] text-slate-300"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              onClick={handleRunAgent}
              disabled={!canRun}
              className="h-11 bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-500 shadow-[0_2px_16px_-2px_rgba(59,130,246,0.55)]"
            >
              <Play className="h-4 w-4 fill-current" />
              {isRunning ? "Running..." : "Run Agent"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
