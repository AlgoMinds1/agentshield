import { Play, RotateCcw, TerminalSquare, Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TerminalSquare className="h-4 w-4 text-[#315C48]" />
            <CardTitle>Task Instruction</CardTitle>
          </div>
          <span className="font-mono text-[11px] text-[#777D75]">
            User Prompt
          </span>
        </div>
        <CardDescription>
          Enter an instruction for the agent to execute against the selected
          source.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3.5">
        <div>
          <label htmlFor="agent-task-input" className="sr-only">
            Agent task instruction
          </label>
          <Textarea
            id="agent-task-input"
            value={taskPrompt}
            onChange={(e) => onChangePrompt(e.target.value)}
            placeholder="Read the latest project email and summarize its contents."
            rows={3}
            className="min-h-[92px] text-sm leading-relaxed"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="shrink-0 text-[11px] font-medium text-[#777D75]">
            Presets:
          </span>
          {TASK_PRESETS.map((preset) => {
            const isActivePreset = taskPrompt.trim() === preset.prompt;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangePrompt(preset.prompt)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C48]/35",
                  isActivePreset
                    ? "border-[#A8B5A0] bg-[#E1EADF] text-[#245C38]"
                    : "border-[#E3E0D6] bg-[#EFECE2] text-[#252A26] hover:border-[#A8B5A0] hover:bg-[#E1EADF]/70"
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="hidden items-center justify-between gap-2 pt-1 lg:flex">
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
