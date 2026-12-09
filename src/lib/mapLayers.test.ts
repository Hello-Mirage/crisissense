import type * as LeafletTypes from "leaflet";
import { describe, expect, it, vi } from "vitest";
import { renderVerifiedIncidentMarkers } from "./mapLayers";
import type { IncidentCard } from "./types";

describe("mapLayers", () => {
  it("plots only verified incidents with coordinates and escapes popup HTML", () => {
    const clearLayers = vi.fn();
    const bindPopup = vi.fn();
    const addTo = vi.fn();
    const circleMarker = vi.fn(() => ({ bindPopup, addTo }));

    const mockL = { circleMarker } as unknown as typeof LeafletTypes;
    const mockGroup = { clearLayers } as unknown as LeafletTypes.LayerGroup;

    const incidents: IncidentCard[] = [
      {
        id: "1",
        language: "English",
        location: "Salt Lake <script>alert(1)</script>",
        peopleCount: 4,
        injuries: null,
        resourcesNeeded: ["Rescue Boat"],
        urgency: "Critical",
        confidence: 0.9,
        reason: "Flooding <b>now</b>",
        maskedMessage: "msg",
        source: "fallback",
        modelUsed: null,
        verificationStatus: "confirmed",
        verificationReasons: [],
        suggestedTeams: [],
        duplicateCount: 2,
        mergedReportIds: [],
        mergedMessages: [],
        evidence: { location: null, people: null, injuries: null, resources: null },
        coordinates: { lat: 22.5726, lng: 88.4339 },
        createdAtIso: "2026-12-10T01:00:00Z",
      },
      {
        id: "2",
        language: "English",
        location: null,
        peopleCount: null,
        injuries: null,
        resourcesNeeded: [],
        urgency: "High",
        confidence: 0.4,
        reason: "Unverified",
        maskedMessage: "help",
        source: "fallback",
        modelUsed: null,
        verificationStatus: "needs_verification",
        verificationReasons: ["Missing explicit location"],
        suggestedTeams: [],
        duplicateCount: 1,
        mergedReportIds: [],
        mergedMessages: [],
        evidence: { location: null, people: null, injuries: null, resources: null },
        coordinates: null,
        createdAtIso: "2026-12-10T01:01:00Z",
      },
    ];

    const count = renderVerifiedIncidentMarkers(mockL, mockGroup, incidents);
    expect(clearLayers).toHaveBeenCalledTimes(1);
    expect(count).toBe(1);
    expect(bindPopup).toHaveBeenCalledWith(
      expect.stringContaining("&lt;script&gt;alert(1)&lt;/script&gt;")
    );
  });
});
