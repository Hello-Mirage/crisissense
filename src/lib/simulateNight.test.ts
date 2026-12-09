import { describe, expect, it } from "vitest";
import { runTriageBatch } from "./pipeline/orchestrator";
import {
  evaluateSimulationResult,
  SIMULATE_NIGHT_MESSAGES,
} from "./simulateNight";

describe("simulateNight AI check", () => {
  it("verifies all 7 triage assertions against real pipeline output", async () => {
    const batch = await runTriageBatch(
      SIMULATE_NIGHT_MESSAGES.map((m) => m.text),
      [],
      { nowIso: "2026-12-10T01:30:00Z" }
    );

    const report = evaluateSimulationResult(batch.queue);
    expect(report.totalChecks).toBe(7);
    expect(report.passedChecks).toBe(7);
    expect(report.engineLabel).toBe("Deterministic Fallback");
  });
});
