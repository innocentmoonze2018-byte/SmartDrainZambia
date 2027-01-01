"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, MapGeoJSONFeature, Marker as MapLibreMarker } from "maplibre-gl";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { LUSAKA_BOUNDS, LUSAKA_CENTER } from "@/lib/constants";
import type { PublicIncident } from "@/lib/types";
import { cn } from "./ui";

export type MapAsset = {
  id: string;
  name?: string;
  asset_type?: string;
  latitude?: number;
  longitude?: number;
  geojson?: Geometry;
  verification?: string;
};

type DrainageMapProps = {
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

const statusColors: Record<string, string> = {
  submitted: "#F39B35",
  under_review: "#F39B35",
  verified: "#087E8B",
  inspection_assigned: "#F39B35",
  inspected: "#48C6CE",
  maintenance_recommended: "#F39B35",
  action_in_progress: "#F39B35",
  resolution_review: "#48C6CE",
  resolved: "#3B9C69",
  rejected: "#A43B32",
  duplicate: "#526675",
};

export function DrainageMap({
  incidents = [],
  assets = [],
  boundaries = [],
  onSelect,
  selectedLocation = null,
  className,
  interactive = true,
  showLegend = true,
  fitToData = false,
  showLocationMarker = true,
}: DrainageMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const selectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;
    let locationMarker: MapLibreMarker | null = null;

    async function initialiseMap() {
      if (!containerRef.current) return;
      try {
        const maplibregl = await import("maplibre-gl");
        if (cancelled || !containerRef.current) return;
        map = new maplibregl.Map({
          container: containerRef.current,
          style: {
            version: 8,
            sources: {
              osm: {
                type: "raster",
                tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
                tileSize: 256,
                attribution: "© OpenStreetMap contributors",
                maxzoom: 19,
              },
            },
            layers: [
              { id: "background", type: "background", paint: { "background-color": "#eaf0f1" } },
              { id: "osm", type: "raster", source: "osm", paint: { "raster-opacity": 0.88 } },
            ],
          },
          center: LUSAKA_CENTER,
          zoom: 11,
          minZoom: 3,
          maxZoom: 18,
          attributionControl: { compact: true },
        });
        mapRef.current = map;
        if (interactive) {
          map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
          map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
        }
        if (showLocationMarker) {
          const locationMarkerElement = document.createElement("div");
          locationMarkerElement.textContent = "Lusaka, Zambia";
          locationMarkerElement.setAttribute("aria-label", "Lusaka, Zambia");
          locationMarkerElement.style.cssText = [
            "background:#142C3B",
            "border:1px solid #48C6CE",
            "border-radius:4px",
            "box-shadow:0 2px 8px rgba(20,44,59,.2)",
            "color:#FFFFFF",
            "font:700 11px Inter,system-ui,sans-serif",
            "padding:6px 9px",
            "max-width:120px",
            "line-height:1.4",
            "text-align:center",
            "pointer-events:none",
            "white-space:normal",
          ].join(";");
          locationMarker = new maplibregl.Marker({ element: locationMarkerElement, anchor: "center" })
            .setLngLat(LUSAKA_CENTER)
            .addTo(map);
        }
        map.on("load", () => {
          const currentMap = map;
          if (cancelled || !currentMap) return;
          currentMap.addSource("smartdrain-boundaries", {
            type: "geojson",
            data: boundaryCollection(boundaries),
          });
          currentMap.addLayer({
            id: "administrative-boundaries",
            type: "line",
            source: "smartdrain-boundaries",
            paint: { "line-color": "#087E8B", "line-width": 2, "line-dasharray": [2, 2] },
          });
          currentMap.addSource("smartdrain-incidents", { type: "geojson", data: incidentCollection(incidents) });
          currentMap.addLayer({
            id: "incident-points",
            type: "circle",
            source: "smartdrain-incidents",
            paint: {
              "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 5, 14, 9],
              "circle-color": ["get", "color"],
              "circle-stroke-color": "#FFFFFF",
              "circle-stroke-width": 2,
              "circle-opacity": 0.95,
            },
          });
          currentMap.addSource("smartdrain-assets", { type: "geojson", data: assetCollection(assets) });
          currentMap.addLayer({
            id: "asset-lines",
            type: "line",
            source: "smartdrain-assets",
            filter: ["==", ["geometry-type"], "LineString"],
            paint: { "line-color": "#087E8B", "line-width": 3, "line-opacity": 0.75 },
          });
          currentMap.addLayer({
            id: "asset-points",
            type: "circle",
            source: "smartdrain-assets",
            filter: ["==", ["geometry-type"], "Point"],
            paint: { "circle-radius": 5, "circle-color": "#142C3B", "circle-stroke-color": "#48C6CE", "circle-stroke-width": 2 },
          });
          currentMap.addSource("smartdrain-selection", { type: "geojson", data: selectionCollection(selectedLocation) });
          currentMap.addLayer({
            id: "selection-point",
            type: "circle",
            source: "smartdrain-selection",
            paint: { "circle-radius": 9, "circle-color": "#F39B35", "circle-stroke-color": "#FFFFFF", "circle-stroke-width": 3 },
          });

          const showIncident = (features: MapGeoJSONFeature[]) => {
            const feature = features[0];
            if (!feature || feature.geometry.type !== "Point") return;
            const [longitude, latitude] = feature.geometry.coordinates;
            const properties = feature.properties ?? {};
            const content = document.createElement("div");
            const popupWidth = Math.max(160, Math.min(280, (containerRef.current?.clientWidth ?? 280) - 32));
            content.style.minWidth = `${Math.min(190, popupWidth - 24)}px`;
            content.style.maxWidth = `${popupWidth - 24}px`;
            content.style.overflowWrap = "anywhere";
            const reference = document.createElement("div");
            reference.style.cssText = "font:700 12px system-ui;color:#087E8B;margin-bottom:6px";
            reference.textContent = String(properties.reference_number ?? "Drainage observation");
            const category = document.createElement("div");
            category.style.cssText = "font:600 13px system-ui;color:#142C3B";
            category.textContent = String(properties.category ?? "Drainage observation");
            const status = document.createElement("div");
            status.style.cssText = "font:11px system-ui;color:#526675;margin-top:7px";
            status.textContent = `${String(properties.status ?? "submitted").replaceAll("_", " ")} · ${String(properties.source ?? "community")}`;
            content.append(reference, category, status);
            new maplibregl.Popup({ closeButton: true, maxWidth: `${popupWidth}px` })
              .setLngLat([longitude, latitude])
              .setDOMContent(content)
              .addTo(currentMap);
          };

          currentMap.on("click", (event) => {
            const features = currentMap.queryRenderedFeatures(event.point, { layers: ["incident-points"] });
            if (features.length > 0) {
              showIncident(features);
              return;
            }
            selectRef.current?.(event.lngLat.lat, event.lngLat.lng);
          });
          currentMap.on("mouseenter", "incident-points", () => { currentMap.getCanvas().style.cursor = "pointer"; });
          currentMap.on("mouseleave", "incident-points", () => { currentMap.getCanvas().style.cursor = ""; });

          if (fitToData && incidents.length > 0) {
            const bounds = new maplibregl.LngLatBounds();
            incidents.forEach((incident) => bounds.extend([incident.longitude, incident.latitude]));
            currentMap.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 0 });
          } else if (fitToData && assets.length === 0) {
            currentMap.fitBounds(LUSAKA_BOUNDS, { padding: 30, duration: 0 });
          }
          setReady(true);
        });
        // Raster tile failures are non-fatal: keep the map, controls and any
        // loaded GeoJSON usable instead of replacing them with an error overlay.
      } catch {
        if (!cancelled) setError(true);
      }
    }

    void initialiseMap();
    return () => {
      cancelled = true;
      locationMarker?.remove();
      map?.remove();
      mapRef.current = null;
    };
    // Initialise once. Source updates are handled by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const incidentsSource = map.getSource("smartdrain-incidents") as GeoJSONSource | undefined;
    incidentsSource?.setData(incidentCollection(incidents));
    const selectionSource = map.getSource("smartdrain-selection") as GeoJSONSource | undefined;
    selectionSource?.setData(selectionCollection(selectedLocation));
    const assetsSource = map.getSource("smartdrain-assets") as GeoJSONSource | undefined;
    assetsSource?.setData(assetCollection(assets));
    const boundariesSource = map.getSource("smartdrain-boundaries") as GeoJSONSource | undefined;
    boundariesSource?.setData(boundaryCollection(boundaries));
  }, [incidents, assets, boundaries, selectedLocation, ready]);

  const hasPositionClass = className?.split(/\s+/).some((token) => ["absolute", "relative", "fixed", "sticky"].includes(token));

  return (
    <div className={cn("overflow-hidden bg-off-white", !hasPositionClass && "relative", className)}>
      <div ref={containerRef} className="absolute inset-0" aria-label="Interactive drainage map of Lusaka, Zambia" role="application" />
      {!ready && !error ? <div className="absolute inset-0 flex items-center justify-center bg-off-white text-sm text-slate">Loading map…</div> : null}
      {error ? <div className="absolute inset-0 flex items-center justify-center bg-off-white px-6 text-center text-sm text-slate">The map could not be loaded. You can still enter coordinates manually.</div> : null}
      {showLegend ? (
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
      {onSelect ? <div className="glass-panel-dark pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-md px-3 py-2 text-[11px] font-semibold leading-4 text-white shadow-sm">Click the map to set a location</div> : null}
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return <div className="flex min-w-0 items-start gap-2"><span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full border border-white" style={{ backgroundColor: color }} /><span className="min-w-0 break-words leading-4">{label}</span></div>;
}

function incidentCollection(incidents: PublicIncident[]): FeatureCollection<Geometry> {
  const features: Feature<Geometry>[] = incidents
    .filter((incident) => Number.isFinite(incident.latitude) && Number.isFinite(incident.longitude))
    .map((incident) => ({
      type: "Feature",
      properties: {
        reference_number: incident.reference_number,
        category: incident.category,
        status: incident.status,
        source: incident.source,
        color: statusColors[incident.status] ?? "#F39B35",
      },
      geometry: { type: "Point", coordinates: [incident.longitude, incident.latitude] },
    }));
  return { type: "FeatureCollection", features };
}

function assetCollection(assets: MapAsset[]): FeatureCollection<Geometry> {
  const features: Feature<Geometry>[] = [];
  assets.forEach((asset) => {
    if (asset.geojson) {
      features.push({ type: "Feature", properties: { name: asset.name }, geometry: asset.geojson });
    } else if (asset.latitude !== undefined && asset.longitude !== undefined) {
      features.push({ type: "Feature", properties: { name: asset.name }, geometry: { type: "Point", coordinates: [asset.longitude, asset.latitude] } });
    }
  });
  return { type: "FeatureCollection", features };
}

function boundaryCollection(boundaries: Geometry[]): FeatureCollection<Geometry> {
  return { type: "FeatureCollection", features: boundaries.map((boundary, index) => ({ type: "Feature", properties: { id: index }, geometry: boundary })) };
}

function selectionCollection(location: { latitude: number; longitude: number } | null): FeatureCollection<Geometry> {
  return {
    type: "FeatureCollection",
    features: location ? [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [location.longitude, location.latitude] } }] : [],
  };
}
