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

  it("supports 4 accessible tabs (Add report, Ranked queue, Needs verification, Verified map), offline fallback, Settings, and shortcuts", async () => {
    const fetchMock = vi
      .fn()
      // 1. /api/triage Analyze (8) from Simulate Night
      .mockResolvedValueOnce({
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
              duplicateCount: 2,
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
      // 2. Offline failure on manual Analyze -> triggers client deterministic fallback
      .mockRejectedValueOnce(new Error("Server unreachable"))
      // 3. GET /api/integrations when opening Settings
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          telegramEnvConfigured: false,
          whatsappEnvConfigured: false,
        }),
      })
      // 4. POST /api/integrations Test Both
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            {
              channel: "telegram",
              sent: false,
              simulated: true,
              detail: "Telegram preview ready",
              previewText: "test",
            },
          ],
        }),
      })
      // 5. POST /api/integrations Telegram Alert from detail sheet
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            {
              channel: "telegram",
              sent: false,
              simulated: true,
              detail: "Coordinator alert preview",
              previewText: "CRITICAL",
            },
          ],
        }),
      })
      // 6. GET /api/eval offline failure
      .mockRejectedValueOnce(new Error("Offline"));

    vi.stubGlobal("fetch", fetchMock);

    render(<HomePage />);

    // Skip link & Tab 1 (Add report) active on initial load
    expect(
      screen.getByRole("link", { name: /Skip to main content/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Add report" })
    ).toHaveAttribute("aria-selected", "true");

    // Simulate night pastes 8 lines and waits for Analyze (8)
    fireEvent.click(screen.getByRole("button", { name: "Simulate night" }));
    fireEvent.click(screen.getByRole("button", { name: "Analyze (8)" }));

    await waitFor(() => {
      expect(screen.getByText(/AI Simulation Check:/i)).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Dismiss simulation check/i })
    );

    // Jump from Intake summary to Ranked queue tab
    fireEvent.click(screen.getByRole("tab", { name: /Ranked queue/i }));
    expect(
      screen.getAllByText(/People trapped on 2nd floor/i).length
    ).toBeGreaterThan(0);

    // Keyboard shortcut c confirms card
    fireEvent.keyDown(window, { key: "c" });
    expect(screen.getByText("Confirmed by operator")).toBeInTheDocument();

    // Keyboard ArrowRight switches tabs: Ranked -> Needs verification -> Verified map
    const tablist = screen.getByRole("tablist", { name: "Krisis sections" });
    fireEvent.keyDown(tablist, { key: "ArrowRight" });
    expect(
      screen.getByRole("tab", { name: /Needs verification/i })
    ).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tablist, { key: "ArrowRight" });
    await waitFor(
      () => {
        expect(
          screen.getByRole("region", { name: /Verified map/i })
        ).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // ArrowLeft back to Needs verification, then Add report tab
    fireEvent.keyDown(tablist, { key: "ArrowLeft" });
    fireEvent.click(screen.getByRole("tab", { name: "Add report" }));

    // Manual message triggers offline fallback when fetch fails
    const textbox = screen.getByRole("textbox", { name: /Citizen message/i });
    fireEvent.change(textbox, {
      target: { value: "Howrah station road tree fallen" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /offline deterministic fallback/i
      );
    });

    // Open Settings and test WhatsApp/Telegram
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(
      screen.getByRole("dialog", { name: /Coordinator Messaging Settings/i })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Test Both Channels" }));
    await waitFor(() => {
      expect(screen.getByText(/Telegram preview ready/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));

    // Switch to Ranked queue, select Salt Lake row, edit/save, send alert, reject via 'r'
    fireEvent.click(screen.getByRole("button", { name: /Switch light or dark/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Ranked queue/i }));
    fireEvent.keyDown(window, { key: "j" });
    fireEvent.keyDown(window, { key: "k" });
    fireEvent.click(
      screen.getByRole("button", { name: /Salt Lake Sector V/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Telegram Alert" }));
    await waitFor(() => {
      expect(screen.getByText(/Coordinator alert preview/i)).toBeInTheDocument();
    });
    fireEvent.keyDown(window, { key: "r" });

    // Switch to Hindi UI, trigger Trust Panel error
    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    fireEvent.click(screen.getByRole("button", { name: "विश्वास पैनल" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Offline");
    });
  });
});
