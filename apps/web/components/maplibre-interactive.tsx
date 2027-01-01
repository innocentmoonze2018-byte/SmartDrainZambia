"use client";

import { useEffect, useRef, useState } from "react";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { LUSAKA_BOUNDS, LUSAKA_CENTER } from "@/lib/constants";
import { isTileErrorEvent } from "@/lib/map-error-utils";
import type { DrainageMapProps } from "./drainage-map";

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

type MapLibreInteractiveProps = DrainageMapProps & { onError?: () => void };
type MapLibreModule = typeof import("maplibre-gl");
type MapLibreMap = import("maplibre-gl").Map;
type MapLibreMarker = import("maplibre-gl").Marker;
type MapLibrePopup = import("maplibre-gl").Popup;

const emptyFeatures: FeatureCollection<Geometry> = { type: "FeatureCollection", features: [] };

export function MapLibreInteractive({
  incidents = [],
  assets = [],
  boundaries = [],
  onSelect,
  onSelectIncident,
  selectedIncidentId = null,
  selectedLocation = null,
  interactive = true,
  fitToData = false,
  showLocationMarker = true,
  onError,
}: MapLibreInteractiveProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreModule | null>(null);
  const mapInstanceRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const popupRef = useRef<MapLibrePopup | null>(null);
  const renderRef = useRef<(() => void) | null>(null);
  const selectRef = useRef(onSelect);
  const selectIncidentRef = useRef(onSelectIncident);
  const fitSignatureRef = useRef("");
  const focusedIncidentRef = useRef<string | null>(null);
  const latestRef = useRef({ incidents, assets, boundaries, selectedIncidentId, selectedLocation, fitToData, showLocationMarker });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [tileWarning, setTileWarning] = useState(false);

  useEffect(() => { selectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { selectIncidentRef.current = onSelectIncident; }, [onSelectIncident]);
  useEffect(() => {
    latestRef.current = { incidents, assets, boundaries, selectedIncidentId, selectedLocation, fitToData, showLocationMarker };
    renderRef.current?.();
  }, [incidents, assets, boundaries, selectedIncidentId, selectedLocation, fitToData, showLocationMarker]);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;
    let loaded = false;
    let dataInitialised = false;

    async function initialise() {
      if (!containerRef.current) return;
      try {
        const maplibreModule = await import("maplibre-gl");
        const maplibre = maplibreModule.default ?? maplibreModule;
        if (cancelled || !containerRef.current) return;
        mapRef.current = maplibre;
        map = new maplibre.Map({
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
              { id: "smartdrain-background", type: "background", paint: { "background-color": "#F4F7F8" } },
              { id: "osm", type: "raster", source: "osm" },
            ],
          },
          center: LUSAKA_CENTER,
          zoom: 11,
          minZoom: 3,
          maxZoom: 19,
          interactive,
          attributionControl: false,
          fadeDuration: 0,
        });
        mapInstanceRef.current = map;
        map.addControl(new maplibre.AttributionControl({ compact: true }), "bottom-right");
        const initialiseData = () => {
          if (cancelled || !map || dataInitialised) return;
          try {
            dataInitialised = true;
            loaded = true;
            addDataLayers(maplibre, map);
            renderRef.current?.();
            setReady(true);
          } catch {
            if (!cancelled) {
              setError(true);
              onError?.();
            }
          }
        };
        map.on("style.load", initialiseData);
        map.on("load", initialiseData);
        if (map.isStyleLoaded()) initialiseData();
        map.on("click", (event) => {
          if (interactive) selectRef.current?.(event.lngLat.lat, event.lngLat.lng);
        });
        map.on("error", (event) => {
          if (cancelled) return;
          if (isTileErrorEvent(event)) {
            setTileWarning(true);
            return;
          }
          // Style and initialisation failures still need the fatal fallback.
          if (!loaded) {
            setError(true);
            onError?.();
          }
        });
      } catch {
        if (!cancelled) {
          setError(true);
          onError?.();
        }
      }
    }

    function addDataLayers(maplibre: MapLibreModule, target: MapLibreMap) {
      target.addSource("smartdrain-assets", { type: "geojson", data: emptyFeatures });
      target.addLayer({
        id: "smartdrain-assets-line",
        type: "line",
        source: "smartdrain-assets",
        filter: ["==", ["geometry-type"], "LineString"],
        paint: { "line-color": "#087E8B", "line-width": 3 },
      });
      target.addLayer({
        id: "smartdrain-assets-fill",
        type: "fill",
        source: "smartdrain-assets",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: { "fill-color": "#142C3B", "fill-opacity": 0.18, "fill-outline-color": "#087E8B" },
      });
      target.addLayer({
        id: "smartdrain-assets-points",
        type: "circle",
        source: "smartdrain-assets",
        filter: ["==", ["geometry-type"], "Point"],
        paint: { "circle-color": "#142C3B", "circle-radius": 6, "circle-stroke-color": "#48C6CE", "circle-stroke-width": 2 },
      });
      target.addSource("smartdrain-boundaries", { type: "geojson", data: emptyFeatures });
      target.addLayer({
        id: "smartdrain-boundaries-fill",
        type: "fill",
        source: "smartdrain-boundaries",
        paint: { "fill-color": "#48C6CE", "fill-opacity": 0.08 },
      });
      target.addLayer({
        id: "smartdrain-boundaries-line",
        type: "line",
        source: "smartdrain-boundaries",
        paint: { "line-color": "#087E8B", "line-width": 2 },
      });
      target.on("click", "smartdrain-assets-points", (event) => {
        const feature = event.features?.[0];
        if (!feature || !maplibre || !target) return;
        const properties = feature.properties ?? {};
        popupRef.current?.remove();
        popupRef.current = new maplibre.Popup({ offset: 18, maxWidth: "280px" })
          .setLngLat(event.lngLat)
          .setDOMContent(infoContent([
            ["Asset", String(properties.name || properties.asset_type || "Drainage asset")],
            ...(properties.asset_type ? [["Type", String(properties.asset_type).replaceAll("_", " ")] as [string, string]] : []),
            ...(properties.verification ? [["Verification", String(properties.verification)] as [string, string]] : []),
          ]))
          .addTo(target);
      });
      target.on("mouseenter", "smartdrain-assets-points", () => { target.getCanvas().style.cursor = "pointer"; });
      target.on("mouseleave", "smartdrain-assets-points", () => { target.getCanvas().style.cursor = ""; });
    }

    function render() {
      const maplibre = mapRef.current;
      const target = mapInstanceRef.current;
      if (!maplibre || !target || !loaded || cancelled) return;
      const current = latestRef.current;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      popupRef.current?.remove();

      current.incidents.forEach((incident) => {
        if (!Number.isFinite(incident.latitude) || !Number.isFinite(incident.longitude)) return;
        const element = document.createElement("button");
        element.type = "button";
        element.className = `smartdrain-map-marker${current.selectedIncidentId === incident.id ? " smartdrain-map-marker-active" : ""}`;
        element.style.backgroundColor = statusColors[incident.status] ?? "#F39B35";
        element.setAttribute("aria-label", `${incident.reference_number}, ${incident.status.replaceAll("_", " ")}${current.selectedIncidentId === incident.id ? ", selected" : ""}`);
        element.addEventListener("click", () => selectIncidentRef.current?.(incident));
        const marker = new maplibre.Marker({ element })
          .setLngLat([incident.longitude, incident.latitude])
          .setPopup(new maplibre.Popup({ offset: 18, maxWidth: "280px" }).setDOMContent(infoContent([
            ["Reference", incident.reference_number],
            ["Category", incident.category.replaceAll("-", " ")],
            ["Status", incident.status.replaceAll("_", " ")],
            ["Source", incident.source],
            ["Verification", incident.verification],
            ["Location precision", incident.locationSource === "approximate" ? "Approximate public location" : "Exact reported location"],
            ...(incident.description ? [["Observation", incident.description] as [string, string]] : []),
          ])))
          .addTo(target);
        markersRef.current.push(marker);
      });

      const assetFeatures: Feature<Geometry>[] = current.assets.flatMap((asset) => {
        const geometry = asset.geojson ?? (typeof asset.latitude === "number" && typeof asset.longitude === "number"
          ? { type: "Point" as const, coordinates: [asset.longitude, asset.latitude] as [number, number] }
          : null);
        if (!geometry) return [];
        return [{ type: "Feature" as const, properties: { id: asset.id, name: asset.name, asset_type: asset.asset_type, verification: asset.verification }, geometry }];
      });
      const boundaryFeatures: Feature<Geometry>[] = current.boundaries.map((geometry, index) => ({
        type: "Feature", properties: { id: index }, geometry,
      }));
      const assetSource = target.getSource("smartdrain-assets") as import("maplibre-gl").GeoJSONSource | undefined;
      const boundarySource = target.getSource("smartdrain-boundaries") as import("maplibre-gl").GeoJSONSource | undefined;
      assetSource?.setData({ type: "FeatureCollection", features: assetFeatures });
      boundarySource?.setData({ type: "FeatureCollection", features: boundaryFeatures });

      if (current.selectedLocation) {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "smartdrain-map-marker smartdrain-map-marker-selected";
        element.setAttribute("aria-label", "Selected report location");
        markersRef.current.push(new maplibre.Marker({ element })
          .setLngLat([current.selectedLocation.longitude, current.selectedLocation.latitude])
          .addTo(target));
      }
      if (current.showLocationMarker) {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "smartdrain-map-marker smartdrain-map-marker-city";
        element.setAttribute("aria-label", "Lusaka pilot area map centre, not an incident");
        markersRef.current.push(new maplibre.Marker({ element })
          .setLngLat(LUSAKA_CENTER)
          .setPopup(new maplibre.Popup({ offset: 18 }).setDOMContent(infoContent([
            ["Map centre", "Lusaka pilot area"],
            ["Note", "This is a map reference point, not an incident record."],
          ])))
          .addTo(target));
      }

      if (focusedIncidentRef.current !== current.selectedIncidentId) {
        focusedIncidentRef.current = current.selectedIncidentId;
        const selectedIncident = current.incidents.find((incident) => incident.id === current.selectedIncidentId);
        if (selectedIncident) {
          target.panTo([selectedIncident.longitude, selectedIncident.latitude], { duration: 0 });
        }
      }

      const signature = JSON.stringify({ incidents: current.incidents.map((incident) => incident.id), assets: current.assets.map((asset) => asset.id) });
      if (current.fitToData && signature !== fitSignatureRef.current) {
        fitSignatureRef.current = signature;
        const points: Array<[number, number]> = current.incidents
          .filter((incident) => Number.isFinite(incident.latitude) && Number.isFinite(incident.longitude))
          .map((incident) => [incident.longitude, incident.latitude]);
        current.assets.forEach((asset) => {
          if (typeof asset.latitude === "number" && typeof asset.longitude === "number") points.push([asset.longitude, asset.latitude]);
          if (asset.geojson?.type === "Point") points.push([asset.geojson.coordinates[0], asset.geojson.coordinates[1]]);
        });
        if (points.length) {
          const bounds = new maplibre.LngLatBounds();
          points.forEach((point) => bounds.extend(point));
          target.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 0 });
        } else {
          target.fitBounds([[LUSAKA_BOUNDS[0][0], LUSAKA_BOUNDS[0][1]], [LUSAKA_BOUNDS[1][0], LUSAKA_BOUNDS[1][1]]], { padding: 30, duration: 0 });
        }
      }
    }

    renderRef.current = render;
    void initialise();
    return () => {
      cancelled = true;
      renderRef.current = null;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      popupRef.current?.remove();
      mapInstanceRef.current = null;
      mapRef.current = null;
      map?.remove();
    };
    // MapLibre is initialised once; record changes use renderRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>
    <div ref={containerRef} className="h-full w-full" style={{ position: "absolute", inset: 0 }} aria-label="Interactive OpenStreetMap drainage map of Lusaka, Zambia" role="region" />
    {!ready && !error ? <div className="absolute inset-0 flex items-center justify-center bg-off-white px-6 text-center text-sm text-slate">Loading interactive map…</div> : null}
    {tileWarning && ready && !error ? <div role="status" className="pointer-events-none absolute left-4 top-16 z-10 max-w-[calc(100%-2rem)] rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate shadow-sm">Base tiles unavailable. Markers and manual coordinates still work.</div> : null}
    {error ? <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-off-white px-6 text-center text-sm text-slate"><span>The interactive map could not be loaded.</span><a href="https://www.openstreetmap.org/#map=11/-15.3875/28.2891" target="_blank" rel="noreferrer" className="font-bold text-teal underline">Open OpenStreetMap</a><span>You can still enter coordinates manually.</span></div> : null}
  </>;
}

function infoContent(rows: Array<[string, string]>): HTMLElement {
  const content = document.createElement("div");
  content.style.cssText = "min-width:180px;max-width:260px;overflow-wrap:anywhere;font:12px/1.5 Inter,system-ui,sans-serif;color:#142C3B";
  rows.forEach(([label, value], index) => {
    const row = document.createElement("div");
    row.style.cssText = index === 0 ? "font-weight:700;color:#087E8B;margin-bottom:6px" : "margin-top:4px;color:#526675";
    row.textContent = `${label}: ${value}`;
    content.appendChild(row);
  });
  return content;
}
