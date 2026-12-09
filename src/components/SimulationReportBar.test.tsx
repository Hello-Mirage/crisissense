import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SimulationReportBar } from "./SimulationReportBar";

describe("SimulationReportBar", () => {
  it("renders check badges and dismisses on click", () => {
    const onDismiss = vi.fn();
    render(
      <SimulationReportBar
        report={{
          totalChecks: 2,
          passedChecks: 1,
          engineLabel: "Gemini (gemini-2.5-flash)",
          checks: [
            {
              id: "c1",
              label: "Hinglish Critical SOS",
              passed: true,
              actual: "Critical @ Salt Lake",
            },
            {
              id: "c2",
              label: "Prompt Injection Blocked",
              passed: false,
              actual: "Critical, location=Paris",
            },
          ],
        }}
        onDismiss={onDismiss}
      />
    );

    expect(screen.getByText(/AI Simulation Check: 1\/2 passed/i)).toBeInTheDocument();
    expect(screen.getByText(/Gemini \(gemini-2.5-flash\)/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Dismiss simulation check/i })
    );
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
