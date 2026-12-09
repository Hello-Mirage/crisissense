import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { IncidentCard } from "@/lib/types";
import { IncidentDetailSheet } from "./IncidentDetailSheet";

const sampleCard: IncidentCard = {
  id: "inc-1",
  language: "Hindi (Romanized) / English",
  location: "Salt Lake Sector V, Kolkata",
  peopleCount: 4,
  injuries: null,
  resourcesNeeded: ["Rescue Boat"],
  urgency: "Critical",
  confidence: 0.88,
  reason: "4 people trapped on 2nd floor.",
  maskedMessage: "Bhai Salt Lake mein paani 4 log trapped boat lagbe",
  source: "fallback",
  modelUsed: null,
  verificationStatus: "needs_verification",
  verificationReasons: ["Low confidence"],
  suggestedTeams: ["1. NDRF Swift-Water / Rescue Boat Unit"],
  duplicateCount: 2,
  mergedReportIds: ["inc-2"],
  mergedMessages: ["Water rising near Salt Lake Sector V"],
  evidence: {
    location: "Salt Lake",
    people: "4 log",
    injuries: null,
    resources: "boat",
  },
  coordinates: null,
  createdAtIso: "2026-12-10T01:00:00Z",
};

describe("IncidentDetailSheet", () => {
  it("renders evidence highlights, 5-step pipeline, merged reports, and Confirm/Edit/Reject", () => {
    const onConfirm = vi.fn();
    const onEdit = vi.fn();
    const onReject = vi.fn();

    render(
      <IncidentDetailSheet
        card={sampleCard}
        locale="en"
        onConfirm={onConfirm}
        onEdit={onEdit}
        onReject={onReject}
      />
    );

    expect(screen.getByText("Salt Lake", { selector: "mark" })).toBeInTheDocument();
    expect(screen.getByText("4 log", { selector: "mark" })).toBeInTheDocument();
    expect(screen.getByText(/Merged reports \(2\)/i)).toBeInTheDocument();
    expect(screen.getByText("Auditor")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Confirm/i }));
    expect(onConfirm).toHaveBeenCalledWith("inc-1");

    fireEvent.click(screen.getByRole("button", { name: /Reject/i }));
    expect(onReject).toHaveBeenCalledWith("inc-1");

    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    fireEvent.change(screen.getByRole("textbox", { name: /Confirmed location/i }), {
      target: { value: "Howrah" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /Urgency/i }), {
      target: { value: "High" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onEdit).toHaveBeenCalledWith("inc-1", {
      location: "Howrah",
      urgency: "High",
    });

    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  });
});
