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

export function VerifiedMap({ locale, incidents }: VerifiedMapProps) {
  const strings = LOCALE_STRINGS[locale];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const layerGroupRef = useRef<LeafletTypes.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LeafletTypes | null>(null);
  const [plottedCount, setPlottedCount] = useState(0);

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

      const count = renderVerifiedIncidentMarkers(L, group, incidents);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      className="krisis-card space-y-2"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{strings.mapHeading}</h2>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
          {plottedCount} Verified
        </span>
      </div>
      <p className="text-xs text-slate-500">
        Plots only verified locations. Unlocated or unverified reports are excluded.
      </p>
      <div
        ref={containerRef}
        className="h-64 w-full rounded-lg border border-slate-200 dark:border-slate-700"
      />
    </section>
  );
}
