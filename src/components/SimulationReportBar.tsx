"use client";

import type { SimulationReport } from "@/lib/simulateNight";

interface SimulationReportBarProps {
  report: SimulationReport;
  onDismiss: () => void;
}

export function SimulationReportBar({
  report,
  onDismiss,
}: SimulationReportBarProps) {
  const allPassed = report.passedChecks === report.totalChecks;

  return (
    <section
      aria-label="AI Simulation Check"
      className="border-b border-[var(--line)] bg-[var(--sheet)] px-4 py-3 sm:px-7"
    >
      <div className="mx-auto max-w-5xl space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <span
              className={`rounded px-2 py-0.5 text-xs ${
                allPassed
                  ? "bg-[var(--mark)] text-[var(--ink)]"
                  : "bg-[#fee2e2] text-[#991b1b]"
              }`}
            >
              AI Simulation Check: {report.passedChecks}/{report.totalChecks}{" "}
              passed
            </span>
            <span className="text-xs font-normal text-[var(--mut)]">
              Engine: {report.engineLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss simulation check"
            className="krisis-btn !min-h-[30px] !px-2.5 !py-0.5 !text-xs"
          >
            Dismiss
          </button>
        </div>

        <ul className="m-0 flex list-none flex-wrap gap-2 p-0 text-xs">
          {report.checks.map((chk) => (
            <li
              key={chk.id}
              title={chk.actual}
              className={`rounded border px-2 py-1 ${
                chk.passed
                  ? "border-[var(--ml)] bg-[var(--bg)] text-[var(--ink)]"
                  : "border-[var(--Critical)] bg-[#fee2e2] text-[#991b1b]"
              }`}
            >
              <strong>{chk.passed ? "✓" : "✗"}</strong> {chk.label} (
              <span className="text-[var(--mut)]">{chk.actual}</span>)
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
