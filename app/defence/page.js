"use client";

import { useDemo } from "@/components/demo/DemoProvider";
import { RunWorkspace } from "@/components/demo/RunWorkspace";
import { AttackEmailSelector } from "@/components/demo/AttackEmailSelector";
import { DEFAULT_TASK_PROMPT } from "@/data/syntheticInputs";

export default function DefencePage() {
  const { attackInputId, getInputById } = useDemo();
  const input = getInputById(attackInputId);
  const slotKey = `defence:${input.id}`;

  return (
    <RunWorkspace
      slotKey={slotKey}
      input={input}
      taskPrompt={DEFAULT_TASK_PROMPT}
      mode="protected"
      pageTitle="Defence"
      recordedLookupKey={slotKey}
      topControls={<AttackEmailSelector />}
      runButtonLabel="Run defence"
    />
  );
}
