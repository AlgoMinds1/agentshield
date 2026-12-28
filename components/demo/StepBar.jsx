"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDemo } from "@/components/demo/DemoProvider";
import { cn } from "@/lib/utils";

export const DEMO_STEPS = [
  { href: "/", label: "Overview", shortLabel: "Overview" },
  { href: "/attack", label: "Attack", shortLabel: "Attack" },
  { href: "/defence", label: "Defence", shortLabel: "Defence" },
  { href: "/normal", label: "Normal", shortLabel: "Normal" },
  { href: "/results", label: "Results", shortLabel: "Results" },
  { href: "/playground", label: "Playground", shortLabel: "Playground" },
];

export function StepBar() {
  const pathname = usePathname();
  const { runsBySlot } = useDemo();

  const currentIdx = Math.max(
    0,
    DEMO_STEPS.findIndex((step) => step.href === pathname)
  );
  const prevStep = currentIdx > 0 ? DEMO_STEPS[currentIdx - 1] : null;
  const nextStep =
    currentIdx < DEMO_STEPS.length - 1 ? DEMO_STEPS[currentIdx + 1] : null;

  function hasSavedRun(href) {
    const keys = Object.keys(runsBySlot || {});
    if (href === "/attack") return keys.some((k) => k.startsWith("attack:"));
    if (href === "/defence") return keys.some((k) => k.startsWith("defence:"));
    if (href === "/normal") return keys.some((k) => k.startsWith("normal:"));
    if (href === "/playground") return Boolean(runsBySlot?.playground);
    return false;
  }

  return (
    <nav
      aria-label="Demo steps"
      className="border-b border-[#E3E0D6] bg-[#EFECE2]/65"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-5 py-2">
        <ol className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {DEMO_STEPS.map((step, idx) => {
            const isActive = step.href === pathname;
            const hasRun = hasSavedRun(step.href);

            return (
              <li key={step.href} className="flex shrink-0 items-center">
                <Link
                  href={step.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap",
                    isActive
                      ? "bg-[#315C48] text-white shadow-xs"
                      : "text-[#4D544E] hover:bg-white/80 hover:text-[#252A26]"
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-semibold",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white text-[#777D75] border border-[#E3E0D6]"
                    )}
                  >
                    {idx + 1}
                  </span>
                  <span>{step.label}</span>
                  {hasRun && !isActive && (
                    <span
                      className="h-2 w-2 rounded-full bg-[#315C48]"
                      title="Has cached run result"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ol>

        <div className="flex shrink-0 items-center gap-2">
          {prevStep ? (
            <Link
              href={prevStep.href}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E3E0D6] bg-white px-3 py-1.5 text-sm font-medium text-[#252A26] transition-colors hover:border-[#A8B5A0] hover:bg-[#FAF9F5]"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#E3E0D6]/60 bg-white/40 px-3 py-1.5 text-sm font-medium text-[#A1A69F]">
              <ChevronLeft className="h-4 w-4" />
              <span>Back</span>
            </span>
          )}

          {nextStep ? (
            <Link
              href={nextStep.href}
              className="inline-flex items-center gap-1 rounded-lg bg-[#315C48] px-3.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#254936]"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#E3E0D6]/60 bg-white/40 px-3.5 py-1.5 text-sm font-medium text-[#A1A69F]">
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}
