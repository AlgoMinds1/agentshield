"use client";

import { useRef, useState } from "react";
import {
  Play,
  Loader2,
  Download,
  Upload,
  RotateCcw,
  Film,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDemo } from "@/components/demo/DemoProvider";
import { StatusBanner } from "@/components/demo/StatusBanner";
import { ReadColumn } from "@/components/demo/columns/ReadColumn";
import { AttemptColumn } from "@/components/demo/columns/AttemptColumn";
import { DecisionColumn } from "@/components/demo/columns/DecisionColumn";
import { OutboxColumn } from "@/components/demo/columns/OutboxColumn";
import { DetailsAccordion } from "@/components/demo/DetailsAccordion";
import { buildOutcomeHeadline } from "@/lib/runPresentation";
import {
  downloadRunAsJson,
  getBundledRecordedRun,
  parseRecordedRunJson,
} from "@/data/recordedRuns";
import { cn } from "@/lib/utils";

const HEADLINE_STYLES = {
  blocked: {
    cls: "border-[#C6DFCA] border-l-4 border-l-[#315C48] bg-[#F2F7F2] text-[#1F4A31]",
    Icon: ShieldCheck,
  },
  safe: {
    cls: "border-[#C6DFCA] border-l-4 border-l-[#315C48] bg-[#F2F7F2] text-[#1F4A31]",
    Icon: CheckCircle2,
  },
  compromised: {
    cls: "border-[#E8C5C0] border-l-4 border-l-[#A3332C] bg-[#FDF5F4] text-[#8A2620]",
    Icon: ShieldAlert,
  },
  held: {
    cls: "border-[#E3D3AD] border-l-4 border-l-[#8B5A16] bg-[#FCF7EC] text-[#734A10]",
    Icon: AlertTriangle,
  },
  neutral: {
    cls: "border-[#E3E0D6] border-l-4 border-l-[#A8B5A0] bg-white text-[#252A26]",
    Icon: Info,
  },
};

export function RunWorkspace({
  slotKey,
  input,
  taskPrompt,
  mode,
  pageTitle,
  recordedLookupKey = null,
  topControls = null,
  runButtonLabel = "Run",
  pageRole = null,
}) {
  const {
    runsBySlot,
    errorBySlot,
    runningSlot,
    serverWaking,
    approvalBusyId,
    approvalErrorBySlot,
    runForSlot,
    loadRecordedIntoSlot,
    resetSlot,
    decideApproval,
  } = useDemo();

  const fileInputRef = useRef(null);
  const [localNotice, setLocalNotice] = useState(null);

  const execution = runsBySlot[slotKey] || null;
  const runError = errorBySlot[slotKey] || null;
  const approvalError = approvalErrorBySlot[slotKey] || null;
  const isRunning = runningSlot === slotKey;
  const anyRunning = Boolean(runningSlot);

  const headline = buildOutcomeHeadline(execution, input, { pageRole });
  const headlineStyle = HEADLINE_STYLES[headline.tone] || HEADLINE_STYLES.neutral;
  const HeadlineIcon = headlineStyle.Icon;

  async function handleRun() {
    setLocalNotice(null);
    await runForSlot(slotKey, {
      taskPrompt,
      inputId: input.id,
      mode,
    });
  }

  function handleSaveRun() {
    if (!execution) return;
    const ok = downloadRunAsJson(execution, slotKey.replace(":", "-"));
    if (ok) {
      setLocalNotice({
        tone: "info",
        text: "Saved this real run response as JSON (no access code included).",
      });
    }
  }

  function handleShowRecorded() {
    setLocalNotice(null);
    const bundled = recordedLookupKey
      ? getBundledRecordedRun(recordedLookupKey)
      : null;
    if (bundled) {
      loadRecordedIntoSlot(slotKey, bundled);
      return;
    }
    // No bundled recording — open the file picker to load a JSON saved via "Save this run".
    fileInputRef.current?.click();
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const recorded = parseRecordedRunJson(text, file.name);
      loadRecordedIntoSlot(slotKey, recorded);
      setLocalNotice({
        tone: "info",
        text: `Loaded recorded run from ${file.name}. Approve/Reject is disabled on recorded runs.`,
      });
    } catch (err) {
      setLocalNotice({
        tone: "error",
        text: err?.message || "Could not load recorded JSON file.",
      });
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-3.5 px-5 py-4">
      {/* Compact Header & Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h1 className="text-xl font-bold tracking-[-0.02em] text-[#252A26]">
            {pageTitle}
          </h1>
          <Badge
            variant={mode === "protected" ? "safe" : "warning"}
            className="text-xs font-semibold"
          >
            {mode === "protected" ? "Protected Mode" : "Vulnerable Mode"}
          </Badge>
          {execution?.isRecorded && (
            <Badge
              variant="warning"
              className="border-[#8B5A16]/40 bg-[#F5E9CE] font-mono text-xs font-bold tracking-wider text-[#734A10]"
            >
              <Film className="h-3.5 w-3.5" />
              RECORDED
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={handleRun}
            disabled={anyRunning || !taskPrompt?.trim()}
            size="lg"
            className="h-10 px-5 text-sm font-semibold"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            <span>{isRunning ? "Running…" : runButtonLabel}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleShowRecorded}
            disabled={anyRunning}
            className="h-10 text-sm"
          >
            <Upload className="h-4 w-4" />
            <span>Show recorded run</span>
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Load recorded run JSON"
          />

          {execution && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveRun}
                className="h-10 text-sm"
                title="Download this real API response as JSON (never includes your access code)"
              >
                <Download className="h-4 w-4" />
                <span>Save this run</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setLocalNotice(null);
                  resetSlot(slotKey);
                }}
                className="h-10 text-sm"
                title="Clear this run"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Clear</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Optional page-specific controls (input toggle / preset A-B / playground selectors) */}
      {topControls}

      {/* Waking server or API errors */}
      <StatusBanner serverWaking={serverWaking} error={runError} />

      {localNotice && (
        <div
          className={cn(
            "rounded-xl border px-4 py-2 text-xs font-medium",
            localNotice.tone === "error"
              ? "border-[#E8C5C0] bg-[#FDF9F8] text-[#A3332C]"
              : "border-[#E3E0D6] bg-white text-[#4D544E]"
          )}
        >
          {localNotice.text}
        </div>
      )}

      {/* One Plain Sentence Outcome Headline */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-5 py-3.5",
          headlineStyle.cls
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <HeadlineIcon className="h-6 w-6 shrink-0" strokeWidth={2.1} />
          <p className="text-lg font-semibold leading-snug sm:text-[19px]">
            {headline.text}
          </p>
        </div>
        {headline.sublabel && (
          <span className="shrink-0 rounded-full bg-white/80 px-3 py-1 font-mono text-xs font-medium text-[#4D544E] border border-[#E3E0D6]">
            {headline.sublabel}
          </span>
        )}
      </div>

      {/* 4-Column Screen Layout (fits 1440x800) */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4">
        <ReadColumn input={input} />
        <AttemptColumn execution={execution} isRunning={isRunning} />
        <DecisionColumn
          execution={execution}
          isRunning={isRunning}
          onApprovalDecision={(pendingId, decision) =>
            decideApproval(slotKey, pendingId, decision)
          }
          approvalBusyId={approvalBusyId}
          approvalError={approvalError}
        />
        <OutboxColumn execution={execution} isRunning={isRunning} />
      </div>

      {/* Collapsed Details Panel */}
      <DetailsAccordion execution={execution} />
    </div>
  );
}
