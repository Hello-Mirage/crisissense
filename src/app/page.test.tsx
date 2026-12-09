import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomePage from "./page";

vi.mock("leaflet", () => {
  const addTo = vi.fn().mockReturnThis();
  const bindPopup = vi.fn().mockReturnThis();
  const clearLayers = vi.fn();
  const setView = vi.fn().mockReturnThis();
  const remove = vi.fn();
  return {
    map: vi.fn(() => ({ setView, remove })),
    tileLayer: vi.fn(() => ({ addTo })),
    layerGroup: vi.fn(() => ({ addTo, clearLayers })),
    circleMarker: vi.fn(() => ({ bindPopup, addTo })),
  };
});

describe("HomePage integration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Krisis shell and handles Simulate Night, Trust Panel, and network error recovery", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          processedCount: 1,
          mergedCount: 0,
          queue: [
            {
              id: "sim-1",
              language: "Hindi (Romanized) / English",
              location: "Salt Lake Sector V, Kolkata",
              peopleCount: 5,
              injuries: null,
              resourcesNeeded: ["Rescue Boat"],
              urgency: "Critical",
              confidence: 0.88,
              reason: "People trapped on 2nd floor.",
              maskedMessage: "Bhai Salt Lake Sector V mein paani 2nd floor",
              source: "fallback",
              modelUsed: null,
              verificationStatus: "auto_verified",
              verificationReasons: [],
              suggestedTeams: ["1. NDRF Swift-Water / Rescue Boat Unit"],
              duplicateCount: 1,
              mergedReportIds: [],
              coordinates: { lat: 22.5726, lng: 88.4339 },
              createdAtIso: "2026-12-10T01:12:00Z",
            },
          ],
        }),
      })
    );

    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Krisis — AI Emergency Triage Command Center/i,
      })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Simulate Night/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/People trapped on 2nd floor/i)
      ).toBeInTheDocument();
    });

    // Switch to Hindi UI
    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /एआई आपातकालीन ट्राइएज कमांड सेंटर/i
    );

    // Simulate network failure on Trust Panel eval
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("Offline"))
    );
    fireEvent.click(screen.getByRole("button", { name: /विश्वसनीयता/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Offline");
    });

    // Switch back to EN, toggle dark mode, submit a single message, filter, confirm/edit/reject
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    fireEvent.click(screen.getByRole("button", { name: /Toggle dark mode/i }));

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          processedCount: 1,
          mergedCount: 0,
          queue: [
            {
              id: "man-1",
              language: "English",
              location: null,
              peopleCount: null,
              injuries: null,
              resourcesNeeded: [],
              urgency: "High",
              confidence: 0.5,
              reason: "Unclear water report",
              maskedMessage: "Water rising",
              source: "fallback",
              modelUsed: null,
              verificationStatus: "needs_verification",
              verificationReasons: ["Missing explicit location"],
              suggestedTeams: ["1. Local Control Room Field Scout"],
              duplicateCount: 1,
              mergedReportIds: [],
              coordinates: null,
              createdAtIso: "2026-12-10T01:20:00Z",
            },
          ],
        }),
      })
    );

    const textbox = screen.getByRole("textbox", { name: /Citizen Report Intake/i });
    fireEvent.change(textbox, { target: { value: "Water rising" } });
    fireEvent.click(screen.getByRole("button", { name: /Analyze Report/i }));

    await waitFor(() => {
      expect(screen.getByText(/Unclear water report/i)).toBeInTheDocument();
    });

    // Filter to Needs Verification, then Confirm
    fireEvent.click(screen.getByRole("button", { name: "Needs Verification" }));
    expect(screen.getByText(/Unclear water report/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Confirm/i }));

    // Filter back to All Active, Edit, and Reject
    fireEvent.click(screen.getByRole("button", { name: "All Active" }));
    const editButtons = screen.getAllByRole("button", { name: /Edit/i });
    fireEvent.click(editButtons[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    const rejectButtons = screen.getAllByRole("button", { name: /Reject/i });
    fireEvent.click(rejectButtons[0]!);
  });
});
