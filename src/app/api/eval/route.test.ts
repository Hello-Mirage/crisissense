import { describe, expect, it, vi } from "vitest";
import * as evalDataset from "@/lib/evalDataset";
import { GET } from "./route";

describe("GET /api/eval", () => {
  it("returns 200 with evaluation metrics", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      totalCases: number;
      hallucinationRatePct: number;
    };
    expect(data.totalCases).toBeGreaterThanOrEqual(6);
    expect(data.hallucinationRatePct).toBe(0);
  });

  it("returns 500 when evaluation throws", async () => {
    vi.spyOn(evalDataset, "runTrustEvaluation").mockRejectedValueOnce(
      new Error("Eval failure")
    );
    const res = await GET();
    expect(res.status).toBe(500);
  });
});
