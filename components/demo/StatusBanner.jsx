"use client";

import { AlertTriangle, Loader2, Clock, KeyRound, WifiOff } from "lucide-react";

export function StatusBanner({ serverWaking = false, error = null }) {
  if (!serverWaking && !error) return null;

  if (error) {
    const kind = error.kind || "server";
    const Icon =
      kind === "rate_limit"
        ? Clock
        : kind === "unauthorized"
          ? KeyRound
          : kind === "network"
            ? WifiOff
            : AlertTriangle;

    const title =
      kind === "rate_limit"
        ? "Too many requests (429)"
        : kind === "unauthorized"
          ? "Access code required"
          : kind === "timeout"
            ? "Request timed out"
            : kind === "network"
              ? "Server unreachable"
              : "Something went wrong";

    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-[#E8C5C0] border-l-4 border-l-[#A3332C] bg-[#FDF9F8] px-4 py-3 text-sm text-[#A3332C]"
      >
        <Icon className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
        <div>
          <span className="font-semibold">{title}: </span>
          <span>{typeof error === "string" ? error : error.message}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-xl border border-[#E3D3AD] bg-[#FCF9F2] px-4 py-2.5 text-sm text-[#8B5A16]"
    >
      <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
      <span>
        Waking up the server… Free-tier hosting can take 30–60 seconds on first load.
      </span>
    </div>
  );
}
