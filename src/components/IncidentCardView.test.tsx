import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { IncidentCard } from "@/lib/types";
import { IncidentCardView } from "./IncidentCardView";

const sampleCard: IncidentCard = {
  id: "inc-1",
  language: "Hindi (Romanized) / English",
  location: null,
  peopleCount: 4,
  injuries: null,
  resourcesNeeded: ["Rescue Boat"],
  urgency: "Critical",
  confidence: 0.55,
  reason: "People trapped in rising water.",
  maskedMessage: "4 log trapped",
  source: "fallback",
  modelUsed: null,
  verificationStatus: "needs_verification",
  verificationReasons: ["Missing explicit location", "Low confidence (55%)"],
  suggestedTeams: ["1. NDRF Swift-Water / Rescue Boat Unit"],
  duplicateCount: 1,
  mergedReportIds: [],
  coordinates: null,
  createdAtIso: "2026-12-10T01:00:00Z",
};

describe("IncidentCardView", () => {
  it("supports Confirm, Edit, and Reject actions", () => {
    const onConfirm = vi.fn();
    const onEdit = vi.fn();
    const onReject = vi.fn();

    render(
      <IncidentCardView
        card={sampleCard}
        locale="en"
        onConfirm={onConfirm}
        onEdit={onEdit}
        onReject={onReject}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      /Needs Human Verification/i
    );

    fireEvent.click(screen.getByRole("button", { name: /Confirm/i }));
    expect(onConfirm).toHaveBeenCalledWith("inc-1");

    fireEvent.click(screen.getByRole("button", { name: /Reject/i }));
    expect(onReject).toHaveBeenCalledWith("inc-1");

    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    fireEvent.change(screen.getByPlaceholderText(/Verified location/i), {
      target: { value: "Salt Lake" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "High" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onEdit).toHaveBeenCalledWith("inc-1", {
      location: "Salt Lake",
      urgency: "High",
    });

    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  });
});
