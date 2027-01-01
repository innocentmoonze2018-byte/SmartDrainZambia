"use client";

import { useEffect, useRef, useState } from "react";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import type { Feature, Geometry } from "geojson";
import { LUSAKA_BOUNDS, LUSAKA_CENTER } from "@/lib/constants";
import { geometryBounds, geometryCenter, locationSourceLabel, type OperationalLayerItem } from "@/lib/map-utils";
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
  layers = [],
  onSelect,
  onSelectIncident,
  onSelectLayer,
  selectedIncidentId = null,
  selectedLayerId = null,
  selectedLocation = null,
  interactive = true,
  fitToData = false,
  showLocationMarker = true,
  locationContext = "public",
  onError,
}: GoogleMapsInteractiveProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const renderRef = useRef<(() => void) | null>(null);
  const incidentMarkersRef = useRef(new Map<string, google.maps.Marker>());
  const selectRef = useRef(onSelect);
  const selectIncidentRef = useRef(onSelectIncident);
  const selectLayerRef = useRef(onSelectLayer);
  const fitSignatureRef = useRef("");
  const focusedIncidentRef = useRef<string | null>(null);
  const focusedLayerRef = useRef<string | null>(null);
  const latestRef = useRef({ incidents, assets, boundaries, layers, selectedIncidentId, selectedLayerId, selectedLocation, fitToData, showLocationMarker, locationContext });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  useEffect(() => { selectRef.current = onSelect; }, [onSelect]);
  useEffect(() => { selectIncidentRef.current = onSelectIncident; }, [onSelectIncident]);
  useEffect(() => { selectLayerRef.current = onSelectLayer; }, [onSelectLayer]);
  useEffect(() => {
    latestRef.current = { incidents, assets, boundaries, layers, selectedIncidentId, selectedLayerId, selectedLocation, fitToData, showLocationMarker, locationContext };
    renderRef.current?.();
  }, [incidents, assets, boundaries, layers, selectedIncidentId, selectedLayerId, selectedLocation, fitToData, showLocationMarker, locationContext]);

  useEffect(() => {
    let cancelled = false;
    let mapsApi: GoogleMaps | null = null;
    let map: google.maps.Map | null = null;
    let clusterer: MarkerClusterer | null = null;
    let infoWindow: google.maps.InfoWindow | null = null;
    let dataLayers: google.maps.Data[] = [];
    let standaloneMarkers: google.maps.Marker[] = [];
    let mapClickListener: google.maps.MapsEventListener | null = null;
    let locateButton: HTMLButtonElement | null = null;
    const markersByIncident = incidentMarkersRef.current;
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

        locateButton = document.createElement("button");
        locateButton.type = "button";
        locateButton.textContent = "◎";
        locateButton.title = "Find my location";
        locateButton.setAttribute("aria-label", "Find my location on the map");
        locateButton.style.cssText = "width:44px;height:44px;margin:10px;border:1px solid #d7e1e5;border-radius:6px;background:#fff;color:#087E8B;font:700 24px/1 Inter,system-ui,sans-serif;box-shadow:0 3px 12px rgba(20,44,59,.16);cursor:pointer";
        locateButton.addEventListener("click", () => {
          if (!navigator.geolocation) {
            setLocationMessage("GPS is not supported by this browser. Use the map controls instead.");
            return;
          }
          setLocationMessage("Requesting your GPS location…");
          navigator.geolocation.getCurrentPosition((position) => {
            if (cancelled || !map) return;
            const point = { lat: position.coords.latitude, lng: position.coords.longitude };
            map.panTo(point);
            map.setZoom(14);
            standaloneMarkers.push(new maps.Marker({
              map,
              position: point,
              title: "Your GPS location, not an incident",
              icon: { path: maps.SymbolPath.CIRCLE, fillColor: "#48C6CE", fillOpacity: 1, strokeColor: "#FFFFFF", strokeWeight: 3, scale: 8 },
            }));
            setLocationMessage("Map centred on your GPS location. This is not an incident record.");
          }, () => { if (!cancelled) setLocationMessage("Location permission was not granted. You can still use the map controls."); }, {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0,
          });
        });
        map.controls[maps.ControlPosition.RIGHT_TOP].push(locateButton);

        const showIncident = (marker: google.maps.Marker, incident: PublicIncident) => {
          if (!map || !infoWindow) return;
          infoWindow.setContent(infoContent([
            ["Reference", incident.reference_number],
            ["Category", incident.category.replaceAll("-", " ")],
            ["Status", incident.status.replaceAll("_", " ")],
            ["Source", incident.source],
            ["Verification", incident.verification],
            ["Location precision", locationSourceLabel(incident.locationSource, latestRef.current.locationContext)],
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
          markersByIncident.clear();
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
            markersByIncident.set(incident.id, marker);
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

          if (current.layers.length) {
            const layer = new maps.Data();
            layer.setMap(currentMap);
            layer.setStyle((feature) => {
              const color = operationalColorForLayer(String(feature.getProperty("layer") ?? ""));
              const selected = feature.getProperty("itemId") === current.selectedLayerId;
              const geometryType = feature.getGeometry()?.getType();
              const point = geometryType === "Point" || geometryType === "MultiPoint";
              return {
                strokeColor: color,
                strokeWeight: selected ? 4 : 2,
                fillColor: color,
                fillOpacity: selected ? 0.28 : 0.16,
                ...(point ? { icon: { path: maps.SymbolPath.CIRCLE, fillColor: color, fillOpacity: 1, strokeColor: "#FFFFFF", strokeWeight: 2, scale: selected ? 9 : 7 } } : {}),
              };
            });
            layer.addGeoJson({
              type: "FeatureCollection",
              features: current.layers.map((item) => ({
                type: "Feature" as const,
                properties: { itemId: item.id, layer: item.layer, name: item.name, status: item.status, verification: item.verification },
                geometry: item.geometry,
              })),
            });
            layer.addListener("click", (event: google.maps.Data.MouseEvent) => {
              const item = current.layers.find((candidate) => candidate.id === String(event.feature.getProperty("itemId")));
              if (!item) return;
              selectLayerRef.current?.(item);
              if (!event.latLng || !currentInfoWindow) return;
              currentInfoWindow.setContent(infoContent(operationalInfoRows(item)));
              currentInfoWindow.setPosition(event.latLng);
              currentInfoWindow.open(currentMap);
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
          if (focusedLayerRef.current !== current.selectedLayerId) {
            focusedLayerRef.current = current.selectedLayerId;
            const selectedLayer = current.layers.find((item) => item.id === current.selectedLayerId);
            const center = geometryCenter(selectedLayer?.geometry);
            if (center) currentMap.panTo({ lat: center[1], lng: center[0] });
          }

          // The selection render closes the previous InfoWindow. Reopen the
          // selected feature so marker and operational popups remain usable.
          const popupIncident = current.incidents.find((incident) => incident.id === current.selectedIncidentId);
          const popupMarker = popupIncident ? incidentMarkersRef.current.get(popupIncident.id) : null;
          if (popupIncident && popupMarker) {
            showIncident(popupMarker, popupIncident);
          } else {
            const popupLayer = current.layers.find((item) => item.id === current.selectedLayerId);
            const center = geometryCenter(popupLayer?.geometry);
            if (popupLayer && center) {
              currentInfoWindow.setContent(infoContent(operationalInfoRows(popupLayer)));
              currentInfoWindow.setPosition({ lat: center[1], lng: center[0] });
              currentInfoWindow.open(currentMap);
            }
          }

          const signature = JSON.stringify({
            incidents: current.incidents.map((incident) => incident.id),
            assets: current.assets.map((asset) => asset.id),
            layers: current.layers.map((item) => item.id),
          });
          if (current.fitToData && signature !== fitSignatureRef.current) {
            fitSignatureRef.current = signature;
            const bounds = new maps.LatLngBounds();
            let hasGeometry = false;
            const extendGeometry = (geometry: Geometry | null | undefined) => {
              const next = geometryBounds(geometry);
              if (!next) return;
              hasGeometry = true;
              bounds.extend({ lat: next[0][1], lng: next[0][0] });
              bounds.extend({ lat: next[1][1], lng: next[1][0] });
            };
            current.incidents.forEach((incident) => {
              if (Number.isFinite(incident.latitude) && Number.isFinite(incident.longitude)) {
                extendGeometry({ type: "Point", coordinates: [incident.longitude, incident.latitude] });
              }
            });
            current.assets.forEach((asset) => {
              const point = validPoint(asset.latitude, asset.longitude) ?? pointFromGeometry(asset.geojson);
              if (point) extendGeometry({ type: "Point", coordinates: [point.lng, point.lat] });
              extendGeometry(asset.geojson);
            });
            current.boundaries.forEach(extendGeometry);
            current.layers.forEach((item) => extendGeometry(item.geometry));
            if (hasGeometry) currentMap.fitBounds(bounds, 60);
            else {
              // No data is a viewport state, never a fabricated map record.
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
      markersByIncident.clear();
      clusterer?.setMap(null);
      standaloneMarkers.forEach((marker) => marker.setMap(null));
      dataLayers.forEach((layer) => layer.setMap(null));
      infoWindow?.close();
      locateButton?.remove();
      locateButton = null;
      mapRef.current = null;
    };
    // The map is initialised once; later record changes use renderRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div ref={containerRef} className="absolute inset-0" aria-label="Interactive Google Maps drainage map of Lusaka, Zambia" role="region" />
      {!ready && !error ? <div className="absolute inset-0 flex items-center justify-center bg-off-white text-sm text-slate">Loading Google Maps…</div> : null}
      {locationMessage && ready && !error ? <div role="status" className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-[calc(100%-2rem)] rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate shadow-sm">{locationMessage}</div> : null}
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

function operationalColorForLayer(layer: string): string {
  if (layer === "assets") return "#142C3B";
  if (layer === "boundaries") return "#087E8B";
  if (layer === "inspections") return "#48C6CE";
  if (layer === "maintenance") return "#F39B35";
  if (layer === "rainfall") return "#526675";
  return "#087E8B";
}

function operationalInfoRows(item: OperationalLayerItem): Array<[string, string]> {
  const rows: Array<[string, string]> = [["Record", item.name]];
  if (item.referenceNumber) rows.push(["Reference", item.referenceNumber]);
  if (item.categoryName) rows.push(["Category", item.categoryName]);
  if (item.status) rows.push(["Status", item.status.replaceAll("_", " ")]);
  if (item.verification) rows.push(["Verification", item.verification]);
  if (item.quality) rows.push(["Data quality", item.quality]);
  if (item.rainfallMm !== undefined) rows.push(["Rainfall", `${item.rainfallMm} mm`]);
  if (item.source?.attribution) rows.push(["Source", item.source.attribution]);
  if (item.observedAt) rows.push(["Observed", formatMapDate(item.observedAt)]);
  if (item.dueDate) rows.push(["Due", formatMapDate(item.dueDate)]);
  return rows;
}

function formatMapDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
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
