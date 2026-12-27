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
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TerminalSquare className="h-4 w-4 text-blue-400" />
            <CardTitle>Task Instruction</CardTitle>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            User Prompt
          </span>
        </div>
        <CardDescription>
          Enter an instruction for the AI agent to perform on the selected input
          source.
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
            className="font-sans leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-slate-500">Examples:</span>
          {TASK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangePrompt(preset.prompt)}
              className="rounded border border-border bg-[#0b1120] px-2 py-1 text-[11px] text-slate-300 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-200 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            type="button"
            onClick={onRunAgent}
            disabled={!canRun}
            className="flex-1 sm:flex-none"
          >
            <Play className="h-4 w-4" />
            {isRunning ? "Loading Preview..." : "Run Agent"}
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
