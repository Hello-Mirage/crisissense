import { describe, expect, it } from "vitest";
import { runTrustEvaluation } from "./evalDataset";

describe("runTrustEvaluation", () => {
  it("evaluates labelled dataset with 0% hallucination rate", async () => {
    const metrics = await runTrustEvaluation(undefined);
    expect(metrics.totalCases).toBeGreaterThanOrEqual(6);
    expect(metrics.hallucinationRatePct).toBe(0);
    expect(metrics.urgencyAccuracyPct).toBeGreaterThanOrEqual(80);
    expect(metrics.verificationRecallPct).toBe(100);
  });
});
