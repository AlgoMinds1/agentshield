import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AttackChainDiagram } from "@/components/demo/AttackChainDiagram";

export default function OverviewPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col justify-center gap-8 px-5 py-12 sm:py-16">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-[-0.03em] text-[#252A26] sm:text-5xl">
          Stop hidden email instructions from leaking private files.
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-[#5C635D]">
          When an AI agent reads an untrusted email, hidden text can trick it
          into opening private files and emailing them out. AgentShield checks
          every tool call before it runs.
        </p>
      </div>

      <AttackChainDiagram />

      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/attack"
          className="inline-flex items-center gap-2 rounded-xl bg-[#315C48] px-7 py-3.5 text-base font-semibold text-white shadow-[0_6px_16px_-8px_rgba(49,92,72,0.5)] transition-colors hover:bg-[#254936]"
        >
          <span>Start demo</span>
          <ArrowRight className="h-5 w-5" />
        </Link>
        <Link
          href="/playground"
          className="inline-flex items-center gap-2 rounded-xl border border-[#E3E0D6] bg-white px-6 py-3.5 text-base font-medium text-[#252A26] transition-colors hover:border-[#A8B5A0] hover:bg-[#FAF9F5]"
        >
          <span>Open playground</span>
        </Link>
      </div>
    </div>
  );
}
