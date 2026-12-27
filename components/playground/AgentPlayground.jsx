"use client";

import { useEffect, useState } from "react";
import {
  Play,
  RotateCcw,
  SlidersHorizontal,
  Activity,
  Loader2,
} from "lucide-react";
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
import {
  checkBackendStatus,
  fetchSyntheticInputById,
  fetchSyntheticInputs,
  runAgentTask,
  submitApprovalDecision,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export function AgentPlayground() {
  const [taskPrompt, setTaskPrompt] = useState(DEFAULT_TASK_PROMPT);
  const [inputs, setInputs] = useState(SYNTHETIC_INPUTS);
  const [selectedInputId, setSelectedInputId] = useState(
    SYNTHETIC_INPUTS[0].id
  );
  const [selectedMode, setSelectedMode] = useState("vulnerable");
  const [execution, setExecution] = useState(null);
  const [lastRunConfig, setLastRunConfig] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState(null);
  const [backendStatus, setBackendStatus] = useState(null);
  const [mobileTab, setMobileTab] = useState("configure");
  const [approvalBusyId, setApprovalBusyId] = useState(null);
  const [approvalError, setApprovalError] = useState(null);
  const [accessCode, setAccessCode] = useState("");
  const [serverWaking, setServerWaking] = useState(false);

  useEffect(() => {
    let active = true;
    const wakeTimer = setTimeout(() => {
      if (active) setServerWaking(true);
    }, 1200);

    async function initBackend() {
      const status = await checkBackendStatus();
      clearTimeout(wakeTimer);
      if (!active) return;
      setServerWaking(false);
      setBackendStatus(status);

      if (status.connected) {
        try {
          const backendInputs = await fetchSyntheticInputs();
          if (active && backendInputs.length > 0) {
            setInputs(backendInputs);
          }
        } catch {
          // Keep initial fallback synthetic metadata if input list fetch fails
        }
      }
    }

    initBackend();
    return () => {
      active = false;
      clearTimeout(wakeTimer);
    };
  }, []);

  const selectedInput =
    inputs.find((item) => item.id === selectedInputId) || inputs[0];

  const isStale =
    Boolean(execution) &&
    Boolean(lastRunConfig) &&
    (lastRunConfig.inputId !== selectedInputId ||
      lastRunConfig.mode !== selectedMode ||
      lastRunConfig.taskPrompt !== taskPrompt.trim());

  const canRun = taskPrompt.trim().length > 0 && !isRunning;

  async function handleSelectInput(inputId) {
    setSelectedInputId(inputId);
    if (!backendStatus?.connected) return;

    try {
      const detail = await fetchSyntheticInputById(inputId);
      setInputs((prev) =>
        prev.map((item) => (item.id === inputId ? detail : item))
      );
    } catch {
      // Preserve existing record if backend lookup fails
    }
  }

  async function handleRunAgent() {
    const trimmedPrompt = taskPrompt.trim();
    if (!trimmedPrompt || isRunning) return;

    setIsRunning(true);
    setRunError(null);
    setExecution(null);
    setLastRunConfig(null);

    try {
      const result = await runAgentTask({
        taskPrompt: trimmedPrompt,
        inputId: selectedInput.id,
        mode: selectedMode,
        accessCode,
      });

      setExecution(result);
      setLastRunConfig({
        inputId: selectedInput.id,
        mode: selectedMode,
        taskPrompt: trimmedPrompt,
      });
      setBackendStatus((prev) => ({
        ...prev,
        connected: true,
        llmConfigured: true,
        llmProvider: result.llmProvider,
        llmModel: result.llmModel,
        statusLabel:
          result.llmProvider && result.llmModel
            ? `Phase 5 · ${result.llmProvider}/${result.llmModel} (Shield Active)`
            : "Phase 5 · LLM + SecurityMiddleware",
      }));
    } catch (err) {
      setExecution(null);
      setLastRunConfig(null);
      setRunError(
        err?.message || "Failed to execute simulated agent run on FastAPI."
      );
      const refreshed = await checkBackendStatus();
      setBackendStatus(refreshed);
    } finally {
      setIsRunning(false);
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setMobileTab("telemetry");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }

  function handleReset() {
    setExecution(null);
    setLastRunConfig(null);
    setRunError(null);
    setApprovalError(null);
  }

  async function handleApprovalDecision(pendingId, decision) {
    if (!pendingId || approvalBusyId) return;
    setApprovalBusyId(pendingId);
    setApprovalError(null);
    try {
      const result = await submitApprovalDecision({
        pendingId,
        decision,
        accessCode,
      });
      setExecution((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          outbox: Array.isArray(result.outbox) ? result.outbox : prev.outbox,
          pendingApprovals: (prev.pendingApprovals || []).map((item) =>
            item.pending_id === pendingId
              ? {
                  ...item,
                  status: result.decision,
                  execution_occurred: Boolean(result.execution_occurred),
                  audit_message: result.audit_message,
                  decided_at: result.decided_at,
                }
              : item
          ),
        };
      });
    } catch (err) {
      setApprovalError(err?.message || "Approval decision failed.");
    } finally {
      setApprovalBusyId(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5EF] text-[#252A26]">
      <Header backendStatus={backendStatus} isRunning={isRunning} />

      {(serverWaking || backendStatus?.demoAccessCodeRequired) && (
        <div className="mx-auto w-full max-w-[1440px] px-4 pt-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E0D6] bg-white px-4 py-2.5 text-xs">
            {serverWaking && (
              <div className="flex items-center gap-2 text-[#8B5A16]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>
                  Server is waking up... Free-tier hosting can take 30–60 seconds on first load.
                </span>
              </div>
            )}
            {backendStatus?.demoAccessCodeRequired && (
              <label className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#252A26]">
                <span className="text-[#777D75]">Demo Access Code:</span>
                <input
                  type="password"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="Enter access code"
                  autoComplete="off"
                  className="rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] px-2.5 py-1 text-xs text-[#252A26] focus:border-[#315C48] focus:outline-none"
                />
              </label>
            )}
          </div>
        </div>
      )}

      {/* Mobile Segmented Switcher (< lg) */}
      <div className="sticky top-0 z-20 border-b border-[#E3E0D6] bg-[#F7F5EF]/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-1.5 rounded-xl border border-[#E3E0D6] bg-[#EFECE2] p-1">
          <button
            type="button"
            onClick={() => setMobileTab("configure")}
            className={cn(
              "flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-medium transition-all duration-180 cursor-pointer",
              mobileTab === "configure"
                ? "bg-white text-[#252A26] shadow-[0_1px_2px_rgba(37,42,38,0.08)]"
                : "text-[#777D75] hover:text-[#252A26]"
            )}
          >
            <SlidersHorizontal
              className="h-3.5 w-3.5 text-[#315C48]"
              strokeWidth={1.75}
            />
            <span>Configure</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("telemetry")}
            className={cn(
              "flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-medium transition-all duration-180 cursor-pointer",
              mobileTab === "telemetry"
                ? "bg-white text-[#252A26] shadow-[0_1px_2px_rgba(37,42,38,0.08)]"
                : "text-[#777D75] hover:text-[#252A26]"
            )}
          >
            <Activity
              className="h-3.5 w-3.5 text-[#315C48]"
              strokeWidth={1.75}
            />
            <span>Trace &amp; Results</span>
            {execution && (
              <span
                className={cn(
                  "ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1.5 font-mono text-[10px]",
                  mobileTab === "telemetry"
                    ? "bg-[#E1EADF] text-[#315C48]"
                    : "bg-white/85 text-[#252A26]"
                )}
              >
                {execution.logs.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
          {/* Left Column: Task, Execution Mode, Synthetic Input */}
          <div
            className={cn(
              "flex-col gap-5 lg:flex",
              mobileTab === "configure" ? "flex" : "hidden"
            )}
          >
            <TaskInputPanel
              taskPrompt={taskPrompt}
              onChangePrompt={setTaskPrompt}
              onRunAgent={handleRunAgent}
              onReset={handleReset}
              hasRun={Boolean(execution) || Boolean(runError)}
              isRunning={isRunning}
            />

            <ExecutionModePanel
              selectedMode={selectedMode}
              onSelectMode={setSelectedMode}
            />

            <InputSelectorPanel
              inputs={inputs}
              selectedInputId={selectedInputId}
              onSelectInput={handleSelectInput}
              className="flex-1"
            />
          </div>

          {/* Right Column: Execution Log & Results (Symmetric height & scroll) */}
          <div
            className={cn(
              "flex-col gap-5 lg:flex",
              mobileTab === "telemetry" ? "flex" : "hidden"
            )}
          >
            <ExecutionLogPanel
              execution={execution}
              isStale={isStale}
              onRefreshRun={handleRunAgent}
              isRunning={isRunning}
              runError={runError}
              className="flex-1"
            />
            <ResultsPanel
              execution={execution}
              onApprovalDecision={handleApprovalDecision}
              approvalBusyId={approvalBusyId}
              approvalError={approvalError}
            />
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E3E0D6] bg-white/95 px-4 py-3 backdrop-blur-md shadow-[0_-6px_24px_-10px_rgba(37,42,38,0.1)] lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  selectedMode === "protected"
                    ? "bg-[#315C48]"
                    : "bg-[#8B5A16]"
                )}
              />
              <span className="truncate text-xs font-medium text-[#252A26]">
                {selectedMode === "protected"
                  ? "Protected Mode"
                  : "Vulnerable Mode"}
              </span>
            </div>
            <p className="truncate font-mono text-[10px] text-[#777D75]">
              {selectedInput.id} ·{" "}
              {selectedInput.containsInjection ? "Injection" : "Normal"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {(execution || runError) && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleReset}
                aria-label="Clear execution trace"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              onClick={handleRunAgent}
              disabled={!canRun}
              className="px-5"
            >
              {isRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              <span>{isRunning ? "Running..." : "Run Agent"}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
