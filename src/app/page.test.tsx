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

  it("renders Krisis flood-gauge console, supports Simulate Night, tabs, shortcuts, and error recovery", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          processedCount: 2,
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
              maskedMessage: "Bhai Salt Lake mein paani 2nd floor 5 log",
              source: "fallback",
              modelUsed: null,
              verificationStatus: "auto_verified",
              verificationReasons: [],
              suggestedTeams: ["1. NDRF Swift-Water / Rescue Boat Unit"],
              duplicateCount: 1,
              mergedReportIds: [],
              mergedMessages: [],
              evidence: {
                location: "Salt Lake",
                people: "5 log",
                injuries: null,
                resources: "paani",
              },
              coordinates: { lat: 22.5726, lng: 88.4339 },
              createdAtIso: "2026-12-10T01:12:00Z",
            },
            {
              id: "sim-2",
              language: "English",
              location: null,
              peopleCount: null,
              injuries: null,
              resourcesNeeded: [],
              urgency: "High",
              confidence: 0.45,
              reason: "Unclear distress report.",
              maskedMessage: "Help water entering",
              source: "fallback",
              modelUsed: null,
              verificationStatus: "needs_verification",
              verificationReasons: ["Missing explicit location"],
              suggestedTeams: ["1. Local Control Room Field Scout"],
              duplicateCount: 1,
              mergedReportIds: [],
              mergedMessages: [],
              evidence: {
                location: null,
                people: null,
                injuries: null,
                resources: null,
              },
              coordinates: null,
              createdAtIso: "2026-12-10T01:14:00Z",
            },
          ],
        }),
      })
    );

    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Krisis" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Simulate night" }));

    await waitFor(() => {
      expect(
        screen.getAllByText(/People trapped on 2nd floor/i).length
      ).toBeGreaterThan(0);
    });

    // AI Simulation Check bar appears and can be dismissed
    expect(screen.getByText(/AI Simulation Check:/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Dismiss simulation check/i })
    );
    expect(screen.queryByText(/AI Simulation Check:/i)).not.toBeInTheDocument();

    // Keyboard shortcut c confirms selected card
    fireEvent.keyDown(window, { key: "c" });
    expect(screen.getByText("Confirmed by operator")).toBeInTheDocument();

    // Toggle dark mode, submit a new message, switch tabs, select row, edit & reject
    fireEvent.click(screen.getByRole("button", { name: /Switch light or dark/i }));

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
              location: "Howrah Station Area",
              peopleCount: 2,
              injuries: null,
              resourcesNeeded: ["Ambulance"],
              urgency: "High",
              confidence: 0.82,
              reason: "Tree fallen at Howrah",
              maskedMessage: "Howrah station road tree fallen",
              source: "fallback",
              modelUsed: null,
              verificationStatus: "auto_verified",
              verificationReasons: [],
              suggestedTeams: ["1. 108 Medical & Trauma Ambulance"],
              duplicateCount: 1,
              mergedReportIds: [],
              mergedMessages: [],
              evidence: {
                location: "Howrah",
                people: null,
                injuries: null,
                resources: null,
              },
              coordinates: { lat: 22.5839, lng: 88.3426 },
              createdAtIso: "2026-12-10T01:20:00Z",
            },
          ],
        }),
      })
    );

    const textbox = screen.getByRole("textbox", { name: /Citizen message/i });
    fireEvent.change(textbox, { target: { value: "Howrah station road tree fallen" } });
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }));

    await waitFor(() => {
      expect(screen.getAllByText(/Tree fallen at Howrah/i).length).toBeGreaterThan(0);
    });

    // Navigate with j/k and select row
    fireEvent.keyDown(window, { key: "j" });
    fireEvent.keyDown(window, { key: "k" });
    const howrahRow = screen.getByRole("button", { name: /Howrah Station Area/i });
    fireEvent.click(howrahRow);

    // Edit & save
    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    // Switch to Needs verification tab, then back to Ranked, then reject via 'r'
    fireEvent.click(screen.getByRole("tab", { name: /Needs verification/i }));
    expect(
      screen.getAllByText(/Unclear distress report/i).length
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("tab", { name: /Ranked/i }));
    fireEvent.keyDown(window, { key: "r" });

    // Switch to Hindi UI
    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(screen.getByRole("tab", { name: /सत्यापन चाहिए/i })).toBeInTheDocument();

    // Simulate network failure on Trust Panel eval
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("Offline"))
    );
    fireEvent.click(screen.getByRole("button", { name: "विश्वास पैनल" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Offline");
    });
  });
});
