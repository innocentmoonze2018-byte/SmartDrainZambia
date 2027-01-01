"use client";

import { useEffect, useState } from "react";
import type { Geometry } from "geojson";
import type { PublicIncident } from "@/lib/types";
import { cn } from "./ui";
import { GoogleMapsInteractive } from "./google-maps-interactive";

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
  onSelect?: (latitude: number, longitude: number) => void;
  selectedLocation?: { latitude: number; longitude: number } | null;
  className?: string;
  interactive?: boolean;
  showLegend?: boolean;
  fitToData?: boolean;
  showLocationMarker?: boolean;
};

const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";

export function DrainageMap(props: DrainageMapProps) {
  const {
    incidents = [],
    selectedLocation = null,
    className,
    interactive = true,
    showLegend = true,
    onSelect,
  } = props;
  const singleIncident = incidents.length === 1 && Number.isFinite(incidents[0].latitude) && Number.isFinite(incidents[0].longitude)
    ? { latitude: incidents[0].latitude, longitude: incidents[0].longitude }
    : null;
  const focus = selectedLocation ?? singleIncident;
  const embedQuery = focus ? `${focus.latitude},${focus.longitude}` : "Lusaka, Zambia";
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(embedQuery)}&z=${focus ? 15 : 11}&output=embed`;
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(embedQuery)}`;
  const [googleMapsError, setGoogleMapsError] = useState(false);
  const [embedState, setEmbedState] = useState<{ url: string; status: "loading" | "ready" | "error" }>({
    url: embedUrl,
    status: "loading",
  });
  const embedReady = embedState.url === embedUrl && embedState.status === "ready";
  const embedError = embedState.url === embedUrl && embedState.status === "error";

  useEffect(() => {
    if (googleMapsApiKey && !googleMapsError) return;
    const timeout = window.setTimeout(() => {
      setEmbedState((current) => current.url === embedUrl && current.status === "loading"
        ? { url: embedUrl, status: "error" }
        : current);
    }, 8000);
    return () => window.clearTimeout(timeout);
  }, [embedUrl, googleMapsError]);

  const hasPositionClass = className?.split(/\s+/).some((token) => ["absolute", "relative", "fixed", "sticky"].includes(token));

  return (
    <div className={cn("overflow-hidden bg-off-white", !hasPositionClass && "relative", className)}>
      {googleMapsApiKey && !googleMapsError ? <GoogleMapsInteractive {...props} onError={() => setGoogleMapsError(true)} /> : (
        <>
          <iframe
            key={embedUrl}
            src={embedUrl}
            title="Google Maps drainage map of Lusaka, Zambia"
            className={cn("absolute inset-0 h-full w-full border-0", !interactive && "pointer-events-none")}
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            onLoad={() => setEmbedState({ url: embedUrl, status: "ready" })}
            onError={() => setEmbedState({ url: embedUrl, status: "error" })}
          />
          {!embedReady && !embedError ? <div className="absolute inset-0 flex items-center justify-center bg-off-white px-6 text-center text-sm text-slate">Loading Google Maps…</div> : null}
          {embedError ? <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-off-white px-6 text-center text-sm text-slate"><span>The embedded map could not be loaded.</span><a href={externalUrl} target="_blank" rel="noreferrer" className="font-bold text-teal underline">Open Google Maps</a></div> : null}
          <div className="glass-overlay absolute bottom-4 left-4 rounded-md px-3 py-2 text-[11px] font-bold leading-4 text-navy shadow-sm"><a href={externalUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">Open in Google Maps</a></div>
        </>
      )}
      {showLegend && googleMapsApiKey && !googleMapsError ? (
        <div className="glass-overlay pointer-events-none absolute bottom-16 right-4 w-[calc(100%-2rem)] max-w-[210px] rounded-md p-3 shadow-sm">
          <div className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate">Map legend</div>
          <div className="space-y-1.5 text-[11px] text-navy">
            <LegendItem color="#F39B35" label="Reported / awaiting review" />
            <LegendItem color="#087E8B" label="Verified incident" />
            <LegendItem color="#48C6CE" label="Inspected / in progress" />
            <LegendItem color="#142C3B" label="Drainage asset" />
          </div>
        </div>
      ) : null}
      {onSelect ? <div className="glass-panel-dark pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-md px-3 py-2 text-[11px] font-semibold leading-4 text-white shadow-sm">{googleMapsApiKey && !googleMapsError ? "Click the map to set a location" : "Use GPS or enter coordinates below"}</div> : null}
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return <div className="flex min-w-0 items-start gap-2"><span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full border border-white" style={{ backgroundColor: color }} /><span className="min-w-0 break-words leading-4">{label}</span></div>;
}
