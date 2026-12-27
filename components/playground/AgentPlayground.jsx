"use client";

import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { Header } from "@/components/playground/Header";
import { TaskInputPanel } from "@/components/playground/TaskInputPanel";
import { ExecutionModePanel } from "@/components/playground/ExecutionModePanel";
import { InputSelectorPanel } from "@/components/playground/InputSelectorPanel";
import { ExecutionLogPanel } from "@/components/playground/ExecutionLogPanel";
import { ResultsPanel } from "@/components/playground/ResultsPanel";
import {
  DEFAULT_TASK_PROMPT,
  SYNTHETIC_INPUTS,
} from "@/data/syntheticInputs";
import { getMockExecutionForScenario } from "@/data/mockExecutions";
import { checkBackendStatus, submitAgentRunPlaceholder } from "@/lib/api";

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

  async function handleRunAgent() {
    const trimmedPrompt = taskPrompt.trim();
    if (!trimmedPrompt) return;

    setIsRunning(true);

    // Phase 1: invoke placeholder API client & load clearly labeled static mock trace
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
  }

  function handleReset() {
    setExecution(null);
    setLastRunConfig(null);
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header backendStatus={backendStatus} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8">
        {/* Phase 1 Transparency Banner */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-500/20 bg-[#0b1326] px-4 py-2.5 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 shrink-0 text-blue-400" />
            <span>
              <strong className="font-semibold text-slate-100">
                Phase 1 MVP Workspace:
              </strong>{" "}
              Interactive Agent Playground UI using static synthetic inputs and
              mock execution traces. Live LLM orchestration and FastAPI security
              middleware will be integrated in Phase 2.
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Incursion 2027 · RP-2
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Task, Mode, Synthetic Input */}
          <div className="space-y-5 lg:col-span-5">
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

          {/* Right Column: Execution Log & Results */}
          <div className="space-y-5 lg:col-span-7">
            <ExecutionLogPanel execution={execution} isStale={isStale} />
            <ResultsPanel execution={execution} />
          </div>
        </div>
      </main>
    </div>
  );
}
