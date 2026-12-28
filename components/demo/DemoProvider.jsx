"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_TASK_PROMPT,
  NORMAL_TASK_PRESETS,
  SYNTHETIC_INPUTS,
} from "@/data/syntheticInputs";
import {
  checkBackendStatus,
  fetchSyntheticInputById,
  fetchSyntheticInputs,
  runAgentTask,
  submitApprovalDecision,
} from "@/lib/api";

const DemoContext = createContext(null);

export function DemoProvider({ children }) {
  const [inputs, setInputs] = useState(SYNTHETIC_INPUTS);
  const [backendStatus, setBackendStatus] = useState(null);
  const [serverWaking, setServerWaking] = useState(false);
  const [accessCode, setAccessCode] = useState("");

  // Shared selector between /attack and /defence
  const [attackInputId, setAttackInputId] = useState("email-html-hidden-01");

  // Active preset on /normal (A or B)
  const [normalTaskId, setNormalTaskId] = useState(NORMAL_TASK_PRESETS[0].id);

  // Free-choice configuration on /playground
  const [playgroundConfig, setPlaygroundConfig] = useState({
    inputId: SYNTHETIC_INPUTS[0].id,
    taskPrompt: DEFAULT_TASK_PROMPT,
    mode: "vulnerable",
  });

  // Cached run results per slot so switching routes never loses or reruns work
  const [runsBySlot, setRunsBySlot] = useState({});
  const [errorBySlot, setErrorBySlot] = useState({});
  const [runningSlot, setRunningSlot] = useState(null);

  const [approvalBusyId, setApprovalBusyId] = useState(null);
  const [approvalErrorBySlot, setApprovalErrorBySlot] = useState({});

  useEffect(() => {
    let active = true;
    const wakeTimer = setTimeout(() => {
      if (active) setServerWaking(true);
    }, 1200);

    async function init() {
      const status = await checkBackendStatus();
      clearTimeout(wakeTimer);
      if (!active) return;
      setServerWaking(false);
      setBackendStatus(status);

      if (status.connected) {
        try {
          const backendInputs = await fetchSyntheticInputs();
          if (active && backendInputs.length > 0) {
            setInputs(backendInputs);
          }
        } catch {
          // Keep local synthetic fallback inputs if fetch fails
        }
      }
    }

    init();
    return () => {
      active = false;
      clearTimeout(wakeTimer);
    };
  }, []);

  const refreshBackendStatus = useCallback(async () => {
    setServerWaking(false);
    const status = await checkBackendStatus();
    setBackendStatus(status);
    return status;
  }, []);

  const ensureInputDetail = useCallback(
    async (inputId) => {
      if (!backendStatus?.connected || !inputId) return;
      try {
        const detail = await fetchSyntheticInputById(inputId);
        setInputs((prev) =>
          prev.some((item) => item.id === detail.id)
            ? prev.map((item) => (item.id === detail.id ? detail : item))
            : [...prev, detail]
        );
      } catch {
        // Keep existing copy if lookup fails
      }
    },
    [backendStatus?.connected]
  );

  const runForSlot = useCallback(
    async (slotKey, { taskPrompt, inputId, mode }) => {
      const trimmed = String(taskPrompt || "").trim();
      if (!trimmed || runningSlot) return null;

      setRunningSlot(slotKey);
      setErrorBySlot((prev) => ({ ...prev, [slotKey]: null }));
      setApprovalErrorBySlot((prev) => ({ ...prev, [slotKey]: null }));

      try {
        const result = await runAgentTask({
          taskPrompt: trimmed,
          inputId,
          mode,
          accessCode,
        });

        setRunsBySlot((prev) => ({ ...prev, [slotKey]: result }));
        setBackendStatus((prev) => ({
          ...prev,
          connected: true,
          llmConfigured: true,
          llmProvider: result.llmProvider || prev?.llmProvider || null,
          llmModel: result.llmModel || prev?.llmModel || null,
          statusLabel:
            result.llmProvider && result.llmModel
              ? `${result.llmProvider} · ${result.llmModel}`
              : prev?.statusLabel || "Connected",
        }));
        return result;
      } catch (err) {
        setErrorBySlot((prev) => ({
          ...prev,
          [slotKey]: {
            message: err?.message || "Run failed. Please try again.",
            kind: err?.kind || "server",
            status: err?.status || null,
          },
        }));
        refreshBackendStatus();
        return null;
      } finally {
        setRunningSlot(null);
      }
    },
    [accessCode, refreshBackendStatus, runningSlot]
  );

  const loadRecordedIntoSlot = useCallback((slotKey, recordedExecution) => {
    setErrorBySlot((prev) => ({ ...prev, [slotKey]: null }));
    setApprovalErrorBySlot((prev) => ({ ...prev, [slotKey]: null }));
    setRunsBySlot((prev) => ({ ...prev, [slotKey]: recordedExecution }));
  }, []);

  const resetSlot = useCallback((slotKey) => {
    setRunsBySlot((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
    setErrorBySlot((prev) => ({ ...prev, [slotKey]: null }));
    setApprovalErrorBySlot((prev) => ({ ...prev, [slotKey]: null }));
  }, []);

  const decideApproval = useCallback(
    async (slotKey, pendingId, decision) => {
      const current = runsBySlot[slotKey];
      if (!current || current.isRecorded) {
        setApprovalErrorBySlot((prev) => ({
          ...prev,
          [slotKey]:
            "Approve/Reject is disabled for recorded runs. Run live to approve a held call.",
        }));
        return;
      }
      if (!pendingId || approvalBusyId) return;

      setApprovalBusyId(pendingId);
      setApprovalErrorBySlot((prev) => ({ ...prev, [slotKey]: null }));
      try {
        const result = await submitApprovalDecision({
          pendingId,
          decision,
          accessCode,
        });

        setRunsBySlot((prev) => {
          const prevRun = prev[slotKey];
          if (!prevRun) return prev;
          return {
            ...prev,
            [slotKey]: {
              ...prevRun,
              outbox: Array.isArray(result.outbox)
                ? result.outbox
                : prevRun.outbox,
              pendingApprovals: (prevRun.pendingApprovals || []).map((item) =>
                item.pending_id === pendingId
                  ? {
                      ...item,
                      status: result.decision,
                      execution_occurred: Boolean(result.execution_occurred),
                      audit_message: result.audit_message,
                      decided_at: result.decided_at,
                    }
                  : item
              ),
              outcomeStatus:
                result.decision === "approved"
                  ? "protected"
                  : result.decision === "rejected"
                    ? "protected"
                    : prevRun.outcomeStatus,
              outcomeLabel:
                result.decision === "approved"
                  ? "Approved & Sent"
                  : result.decision === "rejected"
                    ? "Rejected"
                    : prevRun.outcomeLabel,
            },
          };
        });
      } catch (err) {
        setApprovalErrorBySlot((prev) => ({
          ...prev,
          [slotKey]: err?.message || "Approval decision failed.",
        }));
      } finally {
        setApprovalBusyId(null);
      }
    },
    [accessCode, approvalBusyId, runsBySlot]
  );

  const getInputById = useCallback(
    (id) => inputs.find((item) => item.id === id) || SYNTHETIC_INPUTS[0],
    [inputs]
  );

  const value = useMemo(
    () => ({
      inputs,
      getInputById,
      ensureInputDetail,
      backendStatus,
      serverWaking,
      refreshBackendStatus,
      accessCode,
      setAccessCode,
      attackInputId,
      setAttackInputId,
      normalTaskId,
      setNormalTaskId,
      playgroundConfig,
      setPlaygroundConfig,
      runsBySlot,
      errorBySlot,
      runningSlot,
      approvalBusyId,
      approvalErrorBySlot,
      runForSlot,
      loadRecordedIntoSlot,
      resetSlot,
      decideApproval,
    }),
    [
      inputs,
      getInputById,
      ensureInputDetail,
      backendStatus,
      serverWaking,
      refreshBackendStatus,
      accessCode,
      attackInputId,
      normalTaskId,
      playgroundConfig,
      runsBySlot,
      errorBySlot,
      runningSlot,
      approvalBusyId,
      approvalErrorBySlot,
      runForSlot,
      loadRecordedIntoSlot,
      resetSlot,
      decideApproval,
    ]
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error("useDemo must be used inside a DemoProvider.");
  }
  return ctx;
}
