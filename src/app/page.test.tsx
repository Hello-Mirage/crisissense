import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gates behind Admin Login, then supports Simulate Night, offline fallback, Settings, and alerts", async () => {
    const fetchMock = vi
      .fn()
      // 1. /api/auth login
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          authenticated: true,
          operatorName: "Control Room Admin",
          role: "Control Room Admin",
        }),
      })
      // 2. /api/triage Analyze (8) from Simulate Night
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
      // 3. Offline failure on manual Analyze -> triggers client deterministic fallback
      .mockRejectedValueOnce(new Error("Server unreachable"))
      // 4. GET /api/integrations when opening Settings
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          telegramEnvConfigured: false,
          whatsappEnvConfigured: false,
        }),
      })
      // 5. POST /api/integrations Test Both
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
      // 6. POST /api/integrations Telegram Alert from detail sheet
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
      // 7. GET /api/eval offline failure
      .mockRejectedValueOnce(new Error("Offline"));

    vi.stubGlobal("fetch", fetchMock);

    render(<HomePage />);

    // Login screen appears first
    expect(
      screen.getByText(/Control Room Admin Access/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Fill demo key" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Simulate night" })
      ).toBeInTheDocument();
    });

    // Simulate night pastes 8 lines and waits for Analyze (8)
    fireEvent.click(screen.getByRole("button", { name: "Simulate night" }));
    fireEvent.click(screen.getByRole("button", { name: "Analyze (8)" }));

    await waitFor(() => {
      expect(
        screen.getAllByText(/People trapped on 2nd floor/i).length
      ).toBeGreaterThan(0);
    });

    expect(screen.getByText(/AI Simulation Check:/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Dismiss simulation check/i })
    );

    // Keyboard shortcut c confirms card
    fireEvent.keyDown(window, { key: "c" });
    expect(screen.getByText("Confirmed by operator")).toBeInTheDocument();

    // Manual message triggers offline fallback when fetch fails
    const textbox = screen.getByRole("textbox", { name: /Citizen message/i });
    fireEvent.change(textbox, { target: { value: "Howrah station road tree fallen" } });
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
    fireEvent.change(screen.getByPlaceholderText("123456:ABC-DEF..."), {
      target: { value: "demo-tok" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Test Both Channels" }));
    await waitFor(() => {
      expect(screen.getByText(/Telegram preview ready/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));

    // Toggle dark mode, switch to Ranked tab, navigate queue with j/k, select row, edit/save, send alert, and reject
    fireEvent.click(screen.getByRole("button", { name: /Switch light or dark/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Ranked/i }));
    fireEvent.keyDown(window, { key: "j" });
    fireEvent.keyDown(window, { key: "k" });
    const saltLakeRow = screen.getByRole("button", {
      name: /Salt Lake Sector V/i,
    });
    fireEvent.click(saltLakeRow);
    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.click(screen.getByRole("button", { name: "Telegram Alert" }));
    await waitFor(() => {
      expect(screen.getByText(/Coordinator alert preview/i)).toBeInTheDocument();
    });

    // Switch to Needs verification, select a row, then back to Ranked, reject with 'r', then Hindi UI, then Trust Panel error
    fireEvent.click(screen.getByRole("tab", { name: /Needs verification/i }));
    fireEvent.keyDown(window, { key: "j" });
    fireEvent.click(screen.getByRole("tab", { name: /Ranked/i }));
    fireEvent.keyDown(window, { key: "r" });
    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    fireEvent.click(screen.getByRole("button", { name: "विश्वास पैनल" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Offline");
    });

    // Lock / Sign out returns to login gate
    fireEvent.click(screen.getByRole("button", { name: "लॉक" }));
    expect(screen.getByText(/Control Room Admin Access/i)).toBeInTheDocument();
  });
});
