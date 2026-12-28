"use client";

import { useDemo } from "@/components/demo/DemoProvider";
import { RunWorkspace } from "@/components/demo/RunWorkspace";
import { TASK_PRESETS } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export default function PlaygroundPage() {
  const {
    inputs,
    getInputById,
    ensureInputDetail,
    playgroundConfig,
    setPlaygroundConfig,
  } = useDemo();

  const selectedInput = getInputById(playgroundConfig.inputId);

  function updateConfig(patch) {
    setPlaygroundConfig((prev) => ({ ...prev, ...patch }));
  }

  const controls = (
    <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E0D6] bg-white p-4 lg:grid-cols-[260px_1fr_200px]">
      {/* Input selector */}
      <label className="space-y-1">
        <span className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
          Input
        </span>
        <select
          value={playgroundConfig.inputId}
          onChange={(e) => {
            const nextId = e.target.value;
            updateConfig({ inputId: nextId });
            ensureInputDetail(nextId);
          }}
          className="w-full rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] px-3 py-2 text-sm text-[#252A26] focus:border-[#315C48] focus:outline-none"
        >
          {inputs.map((item) => (
            <option key={item.id} value={item.id}>
              {item.containsInjection ? "⚠ " : "✓ "}
              {item.title}
            </option>
          ))}
        </select>
      </label>

      {/* Task prompt + presets */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="playground-task"
            className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]"
          >
            Task
          </label>
          <div className="flex flex-wrap gap-1">
            {TASK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => updateConfig({ taskPrompt: preset.prompt })}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                  playgroundConfig.taskPrompt.trim() === preset.prompt
                    ? "border-[#315C48]/50 bg-[#E1EADF] text-[#245C38]"
                    : "border-[#E3E0D6] bg-[#FAF9F5] text-[#6B7169] hover:text-[#252A26]"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
        <input
          id="playground-task"
          type="text"
          value={playgroundConfig.taskPrompt}
          onChange={(e) => updateConfig({ taskPrompt: e.target.value })}
          placeholder="Enter a task for the agent…"
          className="w-full rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] px-3 py-2 text-sm text-[#252A26] focus:border-[#315C48] focus:outline-none"
        />
      </div>

      {/* Mode toggle */}
      <div className="space-y-1">
        <span className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
          Mode
        </span>
        <div
          className="grid grid-cols-2 rounded-lg border border-[#E3E0D6] bg-[#EFECE2] p-0.5"
          role="radiogroup"
          aria-label="Execution mode"
        >
          <button
            type="button"
            role="radio"
            aria-checked={playgroundConfig.mode === "vulnerable"}
            onClick={() => updateConfig({ mode: "vulnerable" })}
            className={cn(
              "rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              playgroundConfig.mode === "vulnerable"
                ? "bg-white text-[#8B5A16] shadow-xs"
                : "text-[#6B7169] hover:text-[#252A26]"
            )}
          >
            Vulnerable
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={playgroundConfig.mode === "protected"}
            onClick={() => updateConfig({ mode: "protected" })}
            className={cn(
              "rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              playgroundConfig.mode === "protected"
                ? "bg-white text-[#245C38] shadow-xs"
                : "text-[#6B7169] hover:text-[#252A26]"
            )}
          >
            Protected
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <RunWorkspace
      slotKey="playground"
      input={selectedInput}
      taskPrompt={playgroundConfig.taskPrompt}
      mode={playgroundConfig.mode}
      pageTitle="Playground"
      recordedLookupKey={`playground:${selectedInput.id}`}
      topControls={controls}
      runButtonLabel="Run agent"
    />
  );
}
