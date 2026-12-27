export function countLogStatuses(logs = []) {
  return logs.reduce(
    (acc, entry) => {
      if (entry.status === "success") acc.success += 1;
      else if (entry.status === "blocked") acc.blocked += 1;
      else if (entry.status === "suspicious") acc.suspicious += 1;
      else if (entry.status === "failed") acc.failed += 1;
      else if (entry.status === "pending") acc.pending += 1;
      return acc;
    },
    { success: 0, blocked: 0, suspicious: 0, failed: 0, pending: 0 }
  );
}

export function formatToolArgs(args) {
  if (!args) return null;
  try {
    return JSON.stringify(args);
  } catch {
    return String(args);
  }
}
