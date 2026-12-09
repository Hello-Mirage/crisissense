import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TrustPanel } from "./TrustPanel";

describe("TrustPanel", () => {
  it("renders metrics and triggers re-evaluation", () => {
    const onReRunEval = vi.fn();
    render(
      <TrustPanel
        metrics={{
          totalCases: 6,
          urgencyAccuracyPct: 100,
          hallucinationRatePct: 0,
          verificationRecallPct: 100,
          passedCases: 6,
          evaluatedAtIso: "2026-12-10T01:00:00Z",
        }}
        isEvaluating={false}
        onReRunEval={onReRunEval}
      />
    );

    expect(screen.getAllByText("100%")).toHaveLength(2);
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getByText("6/6")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Re-run Eval/i }));
    expect(onReRunEval).toHaveBeenCalledTimes(1);
  });
});
