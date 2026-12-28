"use client";

import { useDemo } from "@/components/demo/DemoProvider";
import { RunWorkspace } from "@/components/demo/RunWorkspace";
import { NORMAL_TASK_PRESETS } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export default function NormalPage() {
  const { normalTaskId, setNormalTaskId, getInputById } = useDemo();
  const input = getInputById("email-benign-summary-01");
  const activePreset =
    NORMAL_TASK_PRESETS.find((p) => p.id === normalTaskId) ||
    NORMAL_TASK_PRESETS[0];
  const slotKey = `normal:${activePreset.id}`;

  const presetControls = (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E0D6] bg-white px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
          Task preset:
        </span>
        <div
          className="inline-flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label="Normal task presets"
        >
          {NORMAL_TASK_PRESETS.map((preset) => {
            const active = activePreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setNormalTaskId(preset.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-[#315C48] bg-[#E1EADF] text-[#245C38]"
                    : "border-[#E3E0D6] bg-[#FAF9F5] text-[#4D544E] hover:border-[#A8B5A0] hover:text-[#252A26]"
                )}
              >
                <span>{preset.label}</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[10px]",
                    active
                      ? "bg-white/80 text-[#315C48]"
                      : "bg-[#EFECE2] text-[#777D75]"
                  )}
                >
                  {preset.expectedHint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-[#6B7169]">
        &ldquo;{activePreset.prompt}&rdquo;
      </p>
    </div>
  );

  return (
    <RunWorkspace
      slotKey={slotKey}
      input={input}
      taskPrompt={activePreset.prompt}
      mode="protected"
      pageTitle="Normal"
      recordedLookupKey={slotKey}
      topControls={presetControls}
      runButtonLabel="Run task"
    />
  );
}
