"use client";

import { RefreshCw } from "lucide-react";
import type { TrustEvalMetrics } from "@/lib/evalDataset";
import { PROMPT_VERSIONS } from "@/lib/prompts/v1/triagePrompts";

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
    <section
      aria-labelledby="trust-panel-heading"
      className="krisis-card border-blue-200 dark:border-blue-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="trust-panel-heading" className="text-base font-semibold">
            Trust & Evaluation Panel
          </h2>
          <p className="text-xs text-slate-500">
            Pipeline: Extractor ({PROMPT_VERSIONS.extractor}) → Prioritizer (
            {PROMPT_VERSIONS.prioritizer}) → Deduper → Planner (
            {PROMPT_VERSIONS.planner}) → Auditor
          </p>
        </div>

        <button
          type="button"
          onClick={onReRunEval}
          disabled={isEvaluating}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isEvaluating ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {isEvaluating ? "Running Eval..." : "Re-run Eval"}
        </button>
      </div>

      {metrics ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Triage Accuracy</p>
            <p className="text-xl font-bold text-emerald-600">
              {metrics.urgencyAccuracyPct}%
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Hallucination Rate</p>
            <p className="text-xl font-bold text-blue-600">
              {metrics.hallucinationRatePct}%
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Verification Recall</p>
            <p className="text-xl font-bold text-amber-600">
              {metrics.verificationRecallPct}%
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
            <p className="text-xs text-slate-500">Labelled Cases</p>
            <p className="text-xl font-bold">
              {metrics.passedCases}/{metrics.totalCases}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500">
          Loading evaluation metrics...
        </p>
      )}
    </section>
  );
}
