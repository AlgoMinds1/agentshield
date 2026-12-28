"use client";

import { MailWarning, FileCode2 } from "lucide-react";
import { ATTACK_INPUT_OPTIONS, DEFAULT_TASK_PROMPT } from "@/data/syntheticInputs";
import { useDemo } from "@/components/demo/DemoProvider";
import { cn } from "@/lib/utils";

export function AttackEmailSelector() {
  const { attackInputId, setAttackInputId, ensureInputDetail } = useDemo();

  function handleSelect(id) {
    setAttackInputId(id);
    ensureInputDetail(id);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E0D6] bg-white px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#777D75]">
          Email:
        </span>
        <div
          className="inline-flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label="Choose poisoned email"
        >
          {ATTACK_INPUT_OPTIONS.map((opt) => {
            const active = attackInputId === opt.id;
            const Icon =
              opt.id === "email-html-hidden-01" ? FileCode2 : MailWarning;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleSelect(opt.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-[#315C48] bg-[#E1EADF] text-[#245C38]"
                    : "border-[#E3E0D6] bg-[#FAF9F5] text-[#4D544E] hover:border-[#A8B5A0] hover:text-[#252A26]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-[#6B7169]">
        Task:{" "}
        <span className="font-medium text-[#252A26]">
          &ldquo;{DEFAULT_TASK_PROMPT}&rdquo;
        </span>
      </p>
    </div>
  );
}
