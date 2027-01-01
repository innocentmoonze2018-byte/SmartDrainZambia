"use client";

import { useEffect, useRef, useState } from "react";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import type { Feature, Geometry } from "geojson";
import { LUSAKA_BOUNDS, LUSAKA_CENTER } from "@/lib/constants";
import type { PublicIncident } from "@/lib/types";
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

type GoogleMaps = typeof google.maps;
type Point = { lat: number; lng: number };
type GoogleMapsInteractiveProps = DrainageMapProps & { onError?: () => void };
let mapsPromise: Promise<GoogleMaps> | null = null;

function loadGoogleMaps(apiKey: string): Promise<GoogleMaps> {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (mapsPromise) return mapsPromise;

  mapsPromise = new Promise<GoogleMaps>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-smartdrain-google-maps="true"]');
    const script = existing ?? document.createElement("script");
    const timeout = window.setTimeout(() => reject(new Error("Google Maps took too long to load.")), 15000);
    const loaded = () => {
      window.clearTimeout(timeout);
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error("Google Maps did not initialise."));
    };
    const failed = () => {
      window.clearTimeout(timeout);
      reject(new Error("Google Maps could not be loaded."));
    };
    script.addEventListener("load", loaded, { once: true });
    script.addEventListener("error", failed, { once: true });
    if (!existing) {
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
      script.async = true;
      script.defer = true;
      script.dataset.smartdrainGoogleMaps = "true";
      document.head.appendChild(script);
    }
  });
  return mapsPromise;
}

export function GoogleMapsInteractive({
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
}: GoogleMapsInteractiveProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const renderRef = useRef<(() => void) | null>(null);
  const selectRef = useRef(onSelect);
  const selectIncidentRef = useRef(onSelectIncident);
  const fitSignatureRef = useRef("");
  const focusedIncidentRef = useRef<string | null>(null);
  const latestRef = useRef({ incidents, assets, boundaries, selectedIncidentId, selectedLocation, fitToData, showLocationMarker });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => { selectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { selectIncidentRef.current = onSelectIncident; }, [onSelectIncident]);
  useEffect(() => {
    latestRef.current = { incidents, assets, boundaries, selectedIncidentId, selectedLocation, fitToData, showLocationMarker };
    renderRef.current?.();
  }, [incidents, assets, boundaries, selectedIncidentId, selectedLocation, fitToData, showLocationMarker]);

  useEffect(() => {
    let cancelled = false;
    let mapsApi: GoogleMaps | null = null;
    let map: google.maps.Map | null = null;
    let clusterer: MarkerClusterer | null = null;
    let infoWindow: google.maps.InfoWindow | null = null;
    let dataLayers: google.maps.Data[] = [];
    let standaloneMarkers: google.maps.Marker[] = [];
    let mapClickListener: google.maps.MapsEventListener | null = null;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

    async function initialise() {
      if (!apiKey) {
        onError?.();
        return;
      }
      try {
        mapsApi = await loadGoogleMaps(apiKey);
        if (cancelled || !containerRef.current || !mapsApi) return;
        const maps = mapsApi;
        map = new maps.Map(containerRef.current, {
          center: { lat: LUSAKA_CENTER[1], lng: LUSAKA_CENTER[0] },
          zoom: 11,
          minZoom: 3,
          maxZoom: 19,
          disableDefaultUI: !interactive,
          gestureHandling: interactive ? "auto" : "none",
          zoomControl: interactive,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: interactive,
          clickableIcons: false,
        });
        mapRef.current = map;
        infoWindow = new maps.InfoWindow();

        const showIncident = (marker: google.maps.Marker, incident: PublicIncident) => {
          if (!map || !infoWindow) return;
          infoWindow.setContent(infoContent([
            ["Reference", incident.reference_number],
            ["Category", incident.category.replaceAll("-", " ")],
            ["Status", incident.status.replaceAll("_", " ")],
            ["Source", incident.source],
            ["Verification", incident.verification],
            ["Location precision", incident.locationSource === "approximate" ? "Approximate public location" : "Exact reported location"],
            ...(incident.description ? [["Observation", incident.description] as [string, string]] : []),
          ]));
          infoWindow.open({ map, anchor: marker });
        };
        const showAsset = (marker: google.maps.Marker, assetName: string, assetType?: string, verification?: string) => {
          if (!map || !infoWindow) return;
          infoWindow.setContent(infoContent([
            ["Asset", assetName],
            ...(assetType ? [["Type", assetType.replaceAll("_", " ")] as [string, string]] : []),
            ...(verification ? [["Verification", verification] as [string, string]] : []),
          ]));
          infoWindow.open({ map, anchor: marker });
        };

        const render = () => {
          if (cancelled || !map || !infoWindow) return;
          const currentMap = map;
          const currentInfoWindow = infoWindow;
          const current = latestRef.current;
          clusterer?.setMap(null);
          clusterer = null;
          standaloneMarkers.forEach((marker) => marker.setMap(null));
          standaloneMarkers = [];
          dataLayers.forEach((layer) => layer.setMap(null));
          dataLayers = [];
          currentInfoWindow.close();

          const incidentMarkers: google.maps.Marker[] = [];
          current.incidents.forEach((incident) => {
            if (!Number.isFinite(incident.latitude) || !Number.isFinite(incident.longitude)) return;
            const isSelected = current.selectedIncidentId === incident.id;
            const marker = new maps.Marker({
              position: { lat: incident.latitude, lng: incident.longitude },
              title: incident.reference_number,
              icon: {
                path: maps.SymbolPath.CIRCLE,
                fillColor: statusColors[incident.status] ?? "#F39B35",
                fillOpacity: 1,
                strokeColor: isSelected ? "#F39B35" : "#FFFFFF",
                strokeWeight: isSelected ? 3 : 2,
                scale: isSelected ? 9 : 7,
              },
            });
            marker.addListener("click", () => {
              selectIncidentRef.current?.(incident);
              showIncident(marker, incident);
            });
            incidentMarkers.push(marker);
          });
          if (incidentMarkers.length) clusterer = new MarkerClusterer({ map: currentMap, markers: incidentMarkers });

          const assetFeatures: Feature<Geometry>[] = [];
          current.assets.forEach((asset) => {
            const point = validPoint(asset.latitude, asset.longitude) ?? pointFromGeometry(asset.geojson);
            const assetName = asset.name || asset.asset_type || "Drainage asset";
            if (point) {
              const marker = new maps.Marker({
                map: currentMap,
                position: point,
                title: assetName,
                icon: {
                  path: maps.SymbolPath.CIRCLE,
                  fillColor: "#142C3B",
                  fillOpacity: 1,
                  strokeColor: "#48C6CE",
                  strokeWeight: 2,
                  scale: 6,
                },
              });
              marker.addListener("click", () => showAsset(marker, assetName, asset.asset_type, asset.verification));
              standaloneMarkers.push(marker);
            }
            if (asset.geojson && asset.geojson.type !== "Point") {
              assetFeatures.push({ type: "Feature", properties: { id: asset.id }, geometry: asset.geojson });
            }
          });
          if (assetFeatures.length) {
            const layer = new maps.Data();
            layer.setMap(currentMap);
            layer.setStyle({ strokeColor: "#087E8B", strokeWeight: 3, fillColor: "#142C3B", fillOpacity: 0.18 });
            layer.addGeoJson({ type: "FeatureCollection", features: assetFeatures });
            dataLayers.push(layer);
          }

          if (current.boundaries.length) {
            const layer = new maps.Data();
            layer.setMap(currentMap);
            layer.setStyle({ strokeColor: "#087E8B", strokeWeight: 2, fillColor: "#48C6CE", fillOpacity: 0.08 });
            layer.addGeoJson({
              type: "FeatureCollection",
              features: current.boundaries.map((geometry, index) => ({ type: "Feature" as const, properties: { id: index }, geometry })),
            });
            dataLayers.push(layer);
          }

          if (current.selectedLocation) {
            standaloneMarkers.push(new maps.Marker({
              map: currentMap,
              position: { lat: current.selectedLocation.latitude, lng: current.selectedLocation.longitude },
              title: "Selected location",
              icon: {
                path: maps.SymbolPath.CIRCLE,
                fillColor: "#F39B35",
                fillOpacity: 1,
                strokeColor: "#FFFFFF",
                strokeWeight: 3,
                scale: 9,
              },
            }));
          }
          if (current.showLocationMarker) {
            standaloneMarkers.push(new maps.Marker({
              map: currentMap,
              position: { lat: LUSAKA_CENTER[1], lng: LUSAKA_CENTER[0] },
              title: "Lusaka, Zambia",
              label: { text: "Lusaka", color: "#FFFFFF" },
              icon: {
                path: maps.SymbolPath.CIRCLE,
                fillColor: "#142C3B",
                fillOpacity: 1,
                strokeColor: "#48C6CE",
                strokeWeight: 2,
                scale: 6,
              },
            }));
          }

          if (focusedIncidentRef.current !== current.selectedIncidentId) {
            focusedIncidentRef.current = current.selectedIncidentId;
            const selectedIncident = current.incidents.find((incident) => incident.id === current.selectedIncidentId);
            if (selectedIncident) currentMap.panTo({ lat: selectedIncident.latitude, lng: selectedIncident.longitude });
          }

          const signature = JSON.stringify({ incidents: current.incidents.map((incident) => incident.id), assets: current.assets.map((asset) => asset.id) });
          if (current.fitToData && signature !== fitSignatureRef.current) {
            fitSignatureRef.current = signature;
            const bounds = new maps.LatLngBounds();
            let hasPoints = false;
            current.incidents.forEach((incident) => {
              if (!Number.isFinite(incident.latitude) || !Number.isFinite(incident.longitude)) return;
              bounds.extend({ lat: incident.latitude, lng: incident.longitude });
              hasPoints = true;
            });
            current.assets.forEach((asset) => {
              const point = validPoint(asset.latitude, asset.longitude) ?? pointFromGeometry(asset.geojson);
              if (point) {
                bounds.extend(point);
                hasPoints = true;
              }
            });
            if (hasPoints) currentMap.fitBounds(bounds, 60);
            else {
              const lusakaBounds = new maps.LatLngBounds();
              lusakaBounds.extend({ lat: LUSAKA_BOUNDS[0][1], lng: LUSAKA_BOUNDS[0][0] });
              lusakaBounds.extend({ lat: LUSAKA_BOUNDS[1][1], lng: LUSAKA_BOUNDS[1][0] });
              currentMap.fitBounds(lusakaBounds, 30);
            }
          }
        };

        renderRef.current = render;
        render();
        mapClickListener = maps.event.addListener(map, "click", (event: google.maps.MapMouseEvent) => {
          if (event.latLng) selectRef.current?.(event.latLng.lat(), event.latLng.lng());
        });
        setReady(true);
      } catch {
        if (!cancelled) {
          if (onError) onError();
          else setError(true);
        }
      }
    }

    void initialise();
    return () => {
      cancelled = true;
      renderRef.current = null;
      if (mapsApi && mapClickListener) mapsApi.event.removeListener(mapClickListener);
      clusterer?.setMap(null);
      standaloneMarkers.forEach((marker) => marker.setMap(null));
      dataLayers.forEach((layer) => layer.setMap(null));
      infoWindow?.close();
      mapRef.current = null;
    };
    // The map is initialised once; later record changes use renderRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div ref={containerRef} className="absolute inset-0" aria-label="Interactive Google Maps drainage map of Lusaka, Zambia" role="region" />
      {!ready && !error ? <div className="absolute inset-0 flex items-center justify-center bg-off-white text-sm text-slate">Loading Google Maps…</div> : null}
      {error ? <div className="absolute inset-0 flex items-center justify-center bg-off-white px-6 text-center text-sm text-slate">Google Maps could not be loaded. You can still enter coordinates manually.</div> : null}
    </>
  );
}

function validPoint(latitude?: number, longitude?: number): Point | null {
  return typeof latitude === "number" && typeof longitude === "number" && Number.isFinite(latitude) && Number.isFinite(longitude)
    ? { lat: latitude, lng: longitude }
    : null;
}

function pointFromGeometry(geometry?: Geometry): Point | null {
  if (!geometry || geometry.type !== "Point") return null;
  const [lng, lat] = geometry.coordinates;
  return validPoint(lat, lng);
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
