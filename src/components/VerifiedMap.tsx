"use client";

import type * as LeafletTypes from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { LOCALE_STRINGS } from "@/lib/constants";
import { renderVerifiedIncidentMarkers } from "@/lib/mapLayers";
import type { IncidentCard, SupportedLocale } from "@/lib/types";

interface VerifiedMapProps {
  locale: SupportedLocale;
  incidents: IncidentCard[];
}

/**
 * Interactive Leaflet map that plots only verified incidents with explicit coordinates.
 */
export function VerifiedMap({ locale, incidents }: VerifiedMapProps) {
  const strings = LOCALE_STRINGS[locale];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const layerGroupRef = useRef<LeafletTypes.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LeafletTypes | null>(null);
  const incidentsRef = useRef<IncidentCard[]>(incidents);
  incidentsRef.current = incidents;
  const [plottedCount, setPlottedCount] = useState(0);

  const activeCount = incidents.filter(
    (c) => c.verificationStatus !== "rejected"
  ).length;

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!isMounted || !containerRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current).setView([22.5726, 88.3639], 7);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      const count = renderVerifiedIncidentMarkers(
        L,
        group,
        incidentsRef.current
      );
      setPlottedCount(count);
    }

    void initMap();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (leafletRef.current && layerGroupRef.current) {
      const count = renderVerifiedIncidentMarkers(
        leafletRef.current,
        layerGroupRef.current,
        incidents
      );
      setPlottedCount(count);
    }
  }, [incidents]);

  return (
    <section
      role="region"
      aria-label={strings.mapHeading}
      className="border border-[var(--line)] bg-[var(--sheet)] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-[26px] font-semibold">{strings.mapHeading}</h2>
        <p className="m-0 text-sm text-[var(--mut)]">
          {plottedCount} of {activeCount} reports are verified and plotted. The
          rest stay off the map.
        </p>
      </div>
      <div
        ref={containerRef}
        className="h-[460px] w-full border border-[var(--line)]"
      />
    </section>
  );
}
