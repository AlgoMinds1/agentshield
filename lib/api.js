/**
 * Phase 1 Frontend API Client Stub
 * Prepared for Phase 2 Python FastAPI backend integration.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export function getBackendConfig() {
  return {
    baseUrl: API_BASE_URL,
    connected: false,
    phase: "Phase 1 (Static Frontend MVP)",
  };
}

/**
 * Placeholder health check for future FastAPI service.
 * Returns offline status in Phase 1 without throwing errors.
 */
export async function checkBackendStatus() {
  return {
    connected: false,
    statusLabel: "Phase 1 · Simulation Mode (Backend Pending)",
    endpoint: `${API_BASE_URL}/health`,
  };
}

/**
 * Future endpoint signature for running an agent task through FastAPI.
 */
export async function submitAgentRunPlaceholder(payload) {
  return {
    simulated: true,
    receivedPayload: payload,
    message:
      "FastAPI backend is not connected in Phase 1. Using static synthetic trace preview.",
  };
}
