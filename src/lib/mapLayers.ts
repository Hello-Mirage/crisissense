import type * as LeafletTypes from "leaflet";
import { URGENCY_CONFIG } from "./constants";
import { escapeHtml } from "./security";
import type { IncidentCard } from "./types";

/**
 * Renders ONLY verified incident cards that have explicit coordinates onto the Leaflet layer group.
 * Unverified or null-location cards are strictly excluded.
 */
export function renderVerifiedIncidentMarkers(
  L: typeof LeafletTypes,
  layerGroup: LeafletTypes.LayerGroup,
  incidents: IncidentCard[]
): number {
  layerGroup.clearLayers();

  const verifiedWithCoords = incidents.filter(
    (card) =>
      card.coordinates !== null &&
      (card.verificationStatus === "auto_verified" ||
        card.verificationStatus === "confirmed" ||
        card.verificationStatus === "edited")
  );

  for (const card of verifiedWithCoords) {
    if (!card.coordinates) continue;

    const color = URGENCY_CONFIG[card.urgency].accentColor;
    const safeLocation = escapeHtml(card.location ?? "Verified Location");
    const safeReason = escapeHtml(card.reason);
    const safeUrgency = escapeHtml(card.urgency);
    const safeService = escapeHtml(
      card.suggestedTeams[0] ?? "Field Assessment Team"
    );

    const marker = L.circleMarker([card.coordinates.lat, card.coordinates.lng], {
      radius: card.urgency === "Critical" ? 11 : 8,
      color,
      fillColor: color,
      fillOpacity: 0.75,
      weight: 2,
    });

    marker.bindPopup(
      `<div style="min-width:180px">
        <strong>${safeUrgency}</strong> — ${safeLocation}<br/>
        <small><strong>Service:</strong> ${safeService}</small><br/>
        <small>${safeReason}</small><br/>
        <small>Reports merged: ${card.duplicateCount}</small>
      </div>`
    );

    marker.addTo(layerGroup);
  }

  return verifiedWithCoords.length;
}
