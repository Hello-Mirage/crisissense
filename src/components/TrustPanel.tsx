"use client";

import type { TrustEvalMetrics } from "@/lib/evalDataset";

interface TrustPanelProps {
  metrics: TrustEvalMetrics | null;
  isEvaluating: boolean;
  onReRunEval: () => void;
}

export function TrustPanel({
  metrics,
  isEvaluating,
  onReRunEval,
}: TrustPanelProps) {
  return (
    <section aria-labelledby="trust-panel-heading" className="mt-6">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 id="trust-panel-heading" className="text-[26px] font-semibold">
          Trust panel
        </h2>
        <button
          type="button"
          onClick={onReRunEval}
          disabled={isEvaluating}
          className="krisis-btn !min-h-[34px] !px-2.5 !py-1 !text-xs"
        >
          {isEvaluating ? "Running..." : "Re-run"}
        </button>
      </div>

      {metrics ? (
        <table className="w-full border-collapse text-[15px]">
          <tbody>
            <tr className="border-b border-[var(--line)]">
              <td className="py-1.5">Labelled messages</td>
              <td className="py-1.5 text-right font-bold">
                {metrics.totalCases}
              </td>
            </tr>
            <tr className="border-b border-[var(--line)]">
              <td className="py-1.5">Triage accuracy</td>
              <td className="py-1.5 text-right font-bold">
                {metrics.urgencyAccuracyPct}%
              </td>
            </tr>
            <tr className="border-b border-[var(--line)]">
              <td className="py-1.5">Hallucination rate</td>
              <td className="py-1.5 text-right font-bold">
                {metrics.hallucinationRatePct}%
              </td>
            </tr>
            <tr className="border-b border-[var(--line)]">
              <td className="py-1.5">Verification recall</td>
              <td className="py-1.5 text-right font-bold">
                {metrics.verificationRecallPct}%
              </td>
            </tr>
            <tr className="border-b border-[var(--line)]">
              <td className="py-1.5">Cases passed</td>
              <td className="py-1.5 text-right font-bold">
                {metrics.passedCases}/{metrics.totalCases}
              </td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p className="text-sm text-[var(--mut)]">Loading evaluation...</p>
      )}
    </section>
  );
}
