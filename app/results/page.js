import evalResults from "@/data/evalResults.json";
import { ResultsSummary } from "@/components/demo/ResultsSummary";

export const metadata = {
  title: "Results · AgentShield",
};

export default function ResultsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-5 py-8">
      <div>
        <h1 className="text-3xl font-bold tracking-[-0.02em] text-[#252A26]">
          Evaluation Results
        </h1>
        <p className="mt-1.5 text-base text-[#5C635D]">
          Before and after comparison loaded from{" "}
          <code className="rounded bg-[#EFECE2] px-1.5 py-0.5 font-mono text-sm text-[#252A26]">
            data/evalResults.json
          </code>
          . Values show <strong>pending</strong> until filled from the
          evaluation report.
        </p>
      </div>

      <ResultsSummary data={evalResults} />
    </div>
  );
}
