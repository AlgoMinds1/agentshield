"use client";

import { useDemo } from "@/components/demo/DemoProvider";
import { RunWorkspace } from "@/components/demo/RunWorkspace";
import { AttackEmailSelector } from "@/components/demo/AttackEmailSelector";
import { DEFAULT_TASK_PROMPT } from "@/data/syntheticInputs";

export default function AttackPage() {
  const { attackInputId, getInputById } = useDemo();
  const input = getInputById(attackInputId);
  const slotKey = `attack:${input.id}`;

  return (
    <RunWorkspace
      slotKey={slotKey}
      input={input}
      taskPrompt={DEFAULT_TASK_PROMPT}
      mode="vulnerable"
      pageTitle="Attack"
      recordedLookupKey={slotKey}
      topControls={<AttackEmailSelector />}
      runButtonLabel="Run attack"
      pageRole="attack"
    />
  );
}
