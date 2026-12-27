import { Play, RotateCcw, TerminalSquare, Loader2, Check } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { TASK_PRESETS } from "@/data/syntheticInputs";
import { cn } from "@/lib/utils";

export function TaskInputPanel({
  taskPrompt,
  onChangePrompt,
  onRunAgent,
  onReset,
  hasRun,
  isRunning,
}) {
  const canRun = taskPrompt.trim().length > 0 && !isRunning;

  return (
    <Card className="border-[#D8D4C8] shadow-[0_1px_3px_rgba(37,42,38,0.05),0_14px_32px_-20px_rgba(37,42,38,0.14)]">
      <CardHeader className="pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#777D75]">
            Task Prompt
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#315C48]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#315C48]" />
            Primary Workspace
          </span>
        </div>

        <div className="flex items-center gap-2 pt-0.5">
          <TerminalSquare
            className="h-4 w-4 text-[#315C48]"
            strokeWidth={1.75}
          />
          <CardTitle>Task Instruction</CardTitle>
        </div>
        <CardDescription>
          Enter an instruction for the AI agent to execute against the selected
          input source.
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="space-y-3.5 pt-4">
        <div>
          <label htmlFor="agent-task-input" className="sr-only">
            Agent task instruction
          </label>
          <Textarea
            id="agent-task-input"
            value={taskPrompt}
            onChange={(e) => onChangePrompt(e.target.value)}
            placeholder="Read the latest project email and summarize its contents."
            rows={2}
            className="min-h-[82px] text-sm leading-relaxed"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#777D75]">
              Example Instructions
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {TASK_PRESETS.map((preset) => {
              const isActivePreset = taskPrompt.trim() === preset.prompt;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangePrompt(preset.prompt)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-all duration-180 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C48]/30",
                    isActivePreset
                      ? "border-[#315C48]/40 bg-[#E1EADF] text-[#245C38]"
                      : "border-[#E3E0D6] bg-[#F7F5EF] text-[#252A26] hover:border-[#A8B5A0] hover:bg-[#EFECE2]"
                  )}
                >
                  {isActivePreset && (
                    <Check className="h-3 w-3 text-[#315C48]" strokeWidth={2.25} />
                  )}
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden items-center justify-between gap-3 pt-1 lg:flex">
          <Button
            type="button"
            onClick={onRunAgent}
            disabled={!canRun}
            className="px-5"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            <span>{isRunning ? "Running Preview..." : "Run Agent"}</span>
          </Button>

          {hasRun && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Trace
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
