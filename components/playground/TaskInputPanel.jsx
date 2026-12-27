import { Play, RotateCcw, TerminalSquare } from "lucide-react";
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
      <CardHeader className="pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TerminalSquare className="h-4 w-4 text-blue-400" />
            <CardTitle>Task Instruction</CardTitle>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            User Prompt
          </span>
        </div>
        <CardDescription>
          Define the task the agent should execute against the selected input.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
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
            className="min-h-[82px] text-[13px] leading-relaxed sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="shrink-0 text-[11px] text-slate-500">Presets:</span>
          {TASK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangePrompt(preset.prompt)}
              className="shrink-0 rounded-full border border-white/[0.08] bg-[#121722] px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-blue-400/40 hover:bg-blue-500/10 hover:text-blue-200 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="hidden items-center justify-between gap-2 pt-0.5 lg:flex">
          <Button
            type="button"
            onClick={onRunAgent}
            disabled={!canRun}
            className="bg-blue-600 hover:bg-blue-500 text-white shadow-[0_1px_12px_-2px_rgba(59,130,246,0.5)]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isRunning ? "Running Preview..." : "Run Agent"}
          </Button>

          {hasRun && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="text-slate-400 hover:text-slate-200"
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
