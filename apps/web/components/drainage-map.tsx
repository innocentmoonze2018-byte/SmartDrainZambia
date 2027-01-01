"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Geometry } from "geojson";
import type { PublicIncident } from "@/lib/types";
import type { OperationalLayerItem } from "@/lib/map-utils";
import { cn } from "./ui";
import { GoogleMapsInteractive } from "./google-maps-interactive";

const MapLibreInteractive = dynamic(
  () => import("./maplibre-interactive").then((module) => module.MapLibreInteractive),
  {
    ssr: false,
    loading: () => <div className="absolute inset-0 flex items-center justify-center bg-off-white px-6 text-center text-sm text-slate">Loading interactive map…</div>,
  },
);

export type MapAsset = {
  id: string;
  name?: string;
  asset_type?: string;
  latitude?: number;
  longitude?: number;
  geojson?: Geometry;
  verification?: string;
};

export type DrainageMapProps = {
  incidents?: PublicIncident[];
  assets?: MapAsset[];
  boundaries?: Geometry[];
  /** Normalized real PostGIS features. Empty layers are never rendered. */
  layers?: OperationalLayerItem[];
  onSelect?: (latitude: number, longitude: number) => void;
  onSelectIncident?: (incident: PublicIncident) => void;
  onSelectLayer?: (item: OperationalLayerItem) => void;
  selectedIncidentId?: string | null;
  selectedLayerId?: string | null;
  selectedLocation?: { latitude: number; longitude: number } | null;
  className?: string;
  interactive?: boolean;
  showLegend?: boolean;
  fitToData?: boolean;
  showLocationMarker?: boolean;
  /** Public publication and private operational points have different provenance. */
  locationContext?: "public" | "operational";
};

const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";

export function DrainageMap(props: DrainageMapProps) {
  const { className, interactive = true, showLegend = true, onSelect } = props;
  const [googleMapsError, setGoogleMapsError] = useState(false);
  const usingGoogle = Boolean(googleMapsApiKey) && !googleMapsError;
  const hasPositionClass = className?.split(/\s+/).some((token) => ["absolute", "relative", "fixed", "sticky"].includes(token));

  return (
    <div className={cn("overflow-hidden bg-off-white", !hasPositionClass && "relative", className)}>
      {usingGoogle ? (
        <GoogleMapsInteractive {...props} onError={() => setGoogleMapsError(true)} />
      ) : (
        <MapLibreInteractive {...props} />
      )}
      {showLegend ? (
        <div className="glass-overlay pointer-events-none absolute bottom-16 right-4 w-[calc(100%-2rem)] max-w-[230px] rounded-lg p-3 shadow-sm">
          <div className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate">Map legend</div>
          <div className="space-y-1.5 text-[11px] text-navy">
            <LegendItem color="#F39B35" label="Reported / awaiting review" />
            <LegendItem color="#087E8B" label="Verified incident" />
            <LegendItem color="#48C6CE" label="Inspected / in progress" />
            <LegendItem color="#142C3B" label="Drainage asset" />
          </div>
          <div className="mt-2 border-t border-light-grey pt-2 text-[9px] leading-4 text-slate">
            Base map: {usingGoogle ? "Google Maps" : "OpenStreetMap · MapLibre"}
          </div>
        </div>
      ) : null}
      {onSelect ? (
        <div className="glass-panel-dark pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-lg px-3 py-2 text-[11px] font-semibold leading-4 text-white shadow-sm">
          {usingGoogle ? "Click the map to set a location" : "Click the map or enter coordinates below"}
        </div>
      ) : null}
      <span className="sr-only">{interactive ? "Interactive map" : "Read-only map"}</span>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full border border-white" style={{ backgroundColor: color }} />
      <span className="min-w-0 break-words leading-4">{label}</span>
    </div>
  );
}
