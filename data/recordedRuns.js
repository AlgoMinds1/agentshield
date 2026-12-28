import {
  mapAgentRunResponse,
  sanitizeRawRunResponse,
} from "@/lib/api";

/**
 * Bundled real recorded runs (optional).
 * Leave empty until real `/api/agent/run` JSON responses are saved here.
 * Users can also save/load real run JSON files directly in the UI.
 */
export const BUNDLED_RECORDED_RUNS = {
  // Example:
  // "attack:email-html-hidden-01": { ...rawApiResponse },
};

export function getBundledRecordedRun(key) {
  const raw = BUNDLED_RECORDED_RUNS[key];
  if (!raw || typeof raw !== "object") return null;
  return mapAgentRunResponse(raw, {
    recorded: true,
    recordedMeta: { source: "bundled", key },
  });
}

/**
 * Trigger a browser download of the real backend run response as JSON.
 * Never includes any access code or auth header.
 */
export function downloadRunAsJson(execution, pageKey = "run") {
  if (!execution) return false;
  const source = execution.rawResponse || null;
  if (!source || typeof source !== "object") return false;

  const clean = sanitizeRawRunResponse(source);
  const blob = new Blob([JSON.stringify(clean, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const mode = clean.mode || "run";
  const inputId = clean.input_id || pageKey;
  const filename = `agentshield-${pageKey}-${inputId}-${mode}-${timestamp}.json`;

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}

/**
 * Parse and validate an uploaded recorded run JSON file.
 * Strips any accidental access_code fields.
 */
export function parseRecordedRunJson(jsonText, filename = "recorded-run.json") {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("This file is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Expected a JSON object exported by Save this run.");
  }

  const hasRunShape =
    Array.isArray(parsed.events) &&
    typeof parsed.mode === "string" &&
    (typeof parsed.run_id === "string" || typeof parsed.outcome_status === "string");

  if (!hasRunShape) {
    throw new Error(
      "This JSON file does not match an AgentShield /api/agent/run response."
    );
  }

  return mapAgentRunResponse(parsed, {
    recorded: true,
    recordedMeta: { source: "file", filename },
  });
}
