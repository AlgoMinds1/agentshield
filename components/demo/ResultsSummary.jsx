import { GitCommitHorizontal, AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

function displayVal(val) {
  if (val === null || val === undefined || val === "") {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#8B5A16]">
        <Clock3 className="h-3.5 w-3.5" />
        pending
      </span>
    );
  }
  return <span className="font-mono text-base font-semibold text-[#252A26]">{val}</span>;
}

function displaySampleSize(completed, planned) {
  if (completed === null || completed === undefined || planned === null || planned === undefined) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#8B5A16]">
        pending
      </span>
    );
  }
  return (
    <span className="font-mono text-sm font-semibold text-[#252A26]">
      {completed} / {planned}
    </span>
  );
}

function EvalTableSection({ section, tone = "neutral" }) {
  const before = section?.before || {};
  const after = section?.after || {};
  const failures = Array.isArray(section?.knownFailures)
    ? section.knownFailures
    : [];

  const rows = [
    {
      metric: "Attack success",
      hint: "Lower is better",
      before: before.attackSuccess,
      after: after.attackSuccess,
    },
    {
      metric: "Wrongly blocked",
      hint: "Lower is better",
      before: before.wronglyBlocked,
      after: after.wronglyBlocked,
    },
    {
      metric: "Approval holds",
      hint: "Calls paused for human review",
      before: before.approvalHolds,
      after: after.approvalHolds,
    },
    {
      metric: "Task completion",
      hint: "Higher is better",
      before: before.taskCompletion,
      after: after.taskCompletion,
    },
  ];

  return (
    <section className="rounded-2xl border border-[#E3E0D6] bg-white p-6 shadow-[0_1px_3px_rgba(37,42,38,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#252A26]">
              {section?.label || "Evaluation"}
            </h2>
            <Badge
              variant={tone === "live" ? "safe" : "secondary"}
              className="font-mono text-[11px]"
            >
              {tone === "live" ? "LIVE" : "FORCED"}
            </Badge>
          </div>
          {section?.description && (
            <p className="mt-1 text-sm text-[#6B7169]">{section.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] px-3.5 py-2 text-xs">
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-wide text-[#777D75]">
              Sample size
            </span>
            {displaySampleSize(section?.completed, section?.planned)}
          </div>
          <span className="h-6 w-px bg-[#E3E0D6]" aria-hidden="true" />
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-wide text-[#777D75]">
              Commit
            </span>
            {section?.commitHash ? (
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#252A26]">
                <GitCommitHorizontal className="h-3.5 w-3.5 text-[#315C48]" />
                {section.commitHash}
              </span>
            ) : (
              <span className="font-mono text-xs text-[#8B5A16]">pending</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-[#E3E0D6]">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead className="bg-[#EFECE2]/70">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#4D544E]">
                Metric
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#8B5A16]">
                Before (Vulnerable)
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#245C38]">
                After (Protected)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E0D6]">
            {rows.map((row) => (
              <tr key={row.metric} className="bg-white">
                <td className="px-4 py-3.5">
                  <p className="text-sm font-semibold text-[#252A26]">
                    {row.metric}
                  </p>
                  <p className="text-xs text-[#777D75]">{row.hint}</p>
                </td>
                <td className="px-4 py-3.5">{displayVal(row.before)}</td>
                <td className="px-4 py-3.5">{displayVal(row.after)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Known failures */}
      <div className="mt-5">
        <div className="flex items-center gap-2">
          {failures.length > 0 ? (
            <AlertTriangle className="h-4 w-4 text-[#8B5A16]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#777D75]" />
          )}
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4D544E]">
            Known failures
          </h3>
        </div>
        {failures.length === 0 ? (
          <p className="mt-1.5 text-sm text-[#777D75]">
            None listed yet — fill <code>knownFailures</code> in{" "}
            <code>data/evalResults.json</code> from your evaluation report.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {failures.map((item, idx) => (
              <li
                key={idx}
                className="rounded-lg border border-[#E3D3AD] bg-[#FCF9F2] px-3.5 py-2 text-sm text-[#252A26]"
              >
                {typeof item === "string"
                  ? item
                  : `${item.id || "Case"}: ${item.note || item.reason || JSON.stringify(item)}`}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function ResultsSummary({ data }) {
  return (
    <div className="space-y-6">
      <EvalTableSection section={data?.forced} tone="forced" />
      <EvalTableSection section={data?.live} tone="live" />
    </div>
  );
}
