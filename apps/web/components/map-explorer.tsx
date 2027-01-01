"use client";

import { useEffect, useMemo, useState } from "react";
import type { Geometry } from "geojson";
import {
  Database,
  Filter,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { DrainageMap, type MapAsset } from "./drainage-map";
import { EmptyState, StatusBadge, cn } from "./ui";
import { categoryBySlug, formatStatus } from "@/lib/constants";
import {
  emptyMapOperationResponse,
  filterMapRecords,
  filterOperationalItems,
  locationSourceLabel,
  normalizeOperationalLayers,
  pointFromGeometry,
  validCoordinatePair,
  type MapDataSource,
  type MapOperationResponse,
  type MapVerification,
  type OperationalLayerItem,
  type OperationalLayerKey,
} from "@/lib/map-utils";
import type { PublicIncident } from "@/lib/types";

type MapResponse = {
  incidents?: PublicIncident[];
  layers?: Partial<Record<OperationalLayerKey, OperationalLayerItem[]>>;
  assets?: MapAsset[];
  boundaries?: Geometry[];
  availableLayers?: OperationalLayerKey[];
  sources?: MapDataSource[];
  total?: number;
  attribution?: string;
  unavailable?: boolean;
  error?: string;
};

const operationalKeys: OperationalLayerKey[] = ["assets", "boundaries", "inspections", "maintenance", "rainfall"];
const layerMeta: Record<OperationalLayerKey, { label: string; color: string; description: string }> = {
  assets: { label: "Assets", color: "#142C3B", description: "Drainage infrastructure" },
  boundaries: { label: "Boundaries", color: "#087E8B", description: "Administrative areas" },
  inspections: { label: "Inspections", color: "#48C6CE", description: "Authorised field inspections" },
  maintenance: { label: "Maintenance", color: "#F39B35", description: "Authorised work actions" },
  rainfall: { label: "Rainfall", color: "#526675", description: "Observed rainfall" },
};
const initialVisibility: Record<OperationalLayerKey, boolean> = { assets: true, boundaries: true, inspections: true, maintenance: true, rainfall: true };

function operationsFromResponse(data: MapResponse): MapOperationResponse {
  const base = emptyMapOperationResponse();
  if (data.layers) {
    const layers = { ...base.layers };
    operationalKeys.forEach((key) => { layers[key] = data.layers?.[key] ?? []; });
    const availableLayers = operationalKeys.filter((key) => layers[key].length > 0);
    return {
      ...base,
      layers,
      availableLayers,
      sources: data.sources ?? [],
      total: operationalKeys.reduce((total, key) => total + layers[key].length, 0),
      attribution: data.attribution ?? base.attribution,
    };
  }

  // Compatibility with the original dashboard response shape.
  const records: Parameters<typeof normalizeOperationalLayers>[0] = [
    ...(data.assets ?? []).map((asset) => ({
      id: asset.id,
      layer: "assets" as const,
      name: asset.name || asset.asset_type || "Drainage asset",
      geometry: asset.geojson ?? (validCoordinatePair(asset.latitude, asset.longitude) ? { type: "Point" as const, coordinates: [asset.longitude, asset.latitude] as [number, number] } : null),
      category: asset.asset_type,
      categoryName: asset.asset_type?.replaceAll("_", " "),
      verification: asset.verification,
    })),
    ...(data.boundaries ?? []).map((geometry, index) => ({
      id: `boundary-${index}`,
      layer: "boundaries" as const,
      name: `Administrative area ${index + 1}`,
      geometry,
    })),
  ];
  return normalizeOperationalLayers(records);
}

export function MapExplorer({ endpoint = "/api/public/map", privateView = false }: { endpoint?: string; privateView?: boolean }) {
  const [incidents, setIncidents] = useState<PublicIncident[]>([]);
  const [operations, setOperations] = useState<MapOperationResponse>(() => emptyMapOperationResponse());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [controlsOpen, setControlsOpen] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [verification, setVerification] = useState<MapVerification | "all">("all");
  const [showIncidents, setShowIncidents] = useState(true);
  const [visibleLayers, setVisibleLayers] = useState<Record<OperationalLayerKey, boolean>>(initialVisibility);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError("");
      setSelectedKey(null);
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = await response.json().catch(() => null) as MapResponse | null;
        if (!response.ok || data?.unavailable) throw new Error(data?.error || "Map records are temporarily unavailable.");
        if (!data || !Array.isArray(data.incidents)) throw new Error("The map response was incomplete. No spatial records were assumed.");
        if (data.layers && operationalKeys.some((key) => data.layers?.[key] !== undefined && !Array.isArray(data.layers[key]))) {
          throw new Error("The map response contained an invalid layer. No spatial records were assumed.");
        }
        if (cancelled) return;
        const nextIncidents = data.incidents;
        const nextOperations = operationsFromResponse(data);
        setIncidents(nextIncidents);
        setOperations(nextOperations);
        setVisibleLayers((current) => {
          const next = { ...current };
          operationalKeys.forEach((key) => { next[key] = current[key] ?? true; });
          return next;
        });
      } catch (error) {
        if (!cancelled) {
          setIncidents([]);
          setOperations(emptyMapOperationResponse());
          setLoadError(error instanceof Error ? error.message : "Map records are temporarily unavailable.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [endpoint]);

  const filters = useMemo(() => ({ query, category, status, verification }), [query, category, status, verification]);
  const allOperationalItems = useMemo(() => operationalKeys.flatMap((key) => operations.layers[key]), [operations]);
  const availableKeys = useMemo(() => operationalKeys.filter((key) => operations.layers[key].length > 0), [operations]);
  const filteredIncidents = useMemo(() => showIncidents ? filterMapRecords(incidents, filters) : [], [incidents, filters, showIncidents]);
  const filteredOperational = useMemo(() => filterOperationalItems(allOperationalItems, filters).filter((item) => visibleLayers[item.layer]), [allOperationalItems, filters, visibleLayers]);

  const categoryOptions = useMemo(() => {
    const options = new Map<string, string>();
    incidents.forEach((incident) => options.set(incident.category, categoryBySlug(incident.category)?.name ?? incident.category.replaceAll("-", " ")));
    allOperationalItems.forEach((item) => {
      const key = item.category || item.categoryName || item.layer;
      options.set(key, item.categoryName || categoryBySlug(key)?.name || key.replaceAll("_", " "));
    });
    return Array.from(options, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [incidents, allOperationalItems]);
  const statusOptions = useMemo(() => Array.from(new Set([
    ...incidents.map((incident) => incident.status),
    ...allOperationalItems.flatMap((item) => item.status ? [item.status] : []),
  ])).sort(), [incidents, allOperationalItems]);

  const selectedIncident = filteredIncidents.find((incident) => incident.id === selectedKey) ?? null;
  const selectedLayer = filteredOperational.find((item) => item.id === selectedKey) ?? null;
  const hasFilters = Boolean(query || category !== "all" || status !== "all" || verification !== "all");
  const visibleCount = filteredIncidents.length + filteredOperational.length;
  const confirmedCount = incidents.length + allOperationalItems.length;

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setStatus("all");
    setVerification("all");
    setSelectedKey(null);
  }

  function changeCategory(value: string) {
    setCategory(value);
    setSelectedKey(null);
  }

  function changeStatus(value: string) {
    setStatus(value);
    setSelectedKey(null);
  }

  function changeVerification(value: MapVerification | "all") {
    setVerification(value);
    setSelectedKey(null);
  }

  function toggleIncidents(checked: boolean) {
    setShowIncidents(checked);
    if (!checked) setSelectedKey((current) => incidents.some((incident) => incident.id === current) ? null : current);
  }

  function toggleLayer(key: OperationalLayerKey, checked: boolean) {
    setVisibleLayers((current) => ({ ...current, [key]: checked }));
    if (!checked) setSelectedKey((current) => operations.layers[key].some((item) => item.id === current) ? null : current);
  }

  return (
    <div className="map-explorer">
      <div className="map-explorer__topbar">
        <div className="min-w-0">
          <div className="section-kicker">{privateView ? "Authorised geospatial workspace" : "THE LIVING CITY / live public GIS"}</div>
          <h2 className="font-display font-bold">{privateView ? "Operations atlas" : "The living drainage network"}</h2>
        </div>
        <div className="map-explorer__source" aria-label="Map data provenance">
          <span>{privateView ? "Role-scoped Supabase records" : "Administrator-approved records"}</span>
          <span>{confirmedCount} confirmed feature{confirmedCount === 1 ? "" : "s"}</span>
          <span>{operations.sources.length ? `${operations.sources.length} attributed source${operations.sources.length === 1 ? "" : "s"}` : "Source quality shown per record"}</span>
          <button type="button" onClick={() => setControlsOpen((open) => !open)} className="map-explorer__controls-toggle" aria-expanded={controlsOpen} aria-controls="map-controls-panel">
            {controlsOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            {controlsOpen ? "Hide controls" : "Show controls"}
          </button>
        </div>
      </div>

      <div className={cn("map-explorer__grid map-explorer__workspace", !controlsOpen && "controls-collapsed")}>
        {controlsOpen ? (
          <aside id="map-controls-panel" className="map-explorer__controls" aria-label="Map filters and layers">
            <div className="map-explorer__controls-heading">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-teal"><Filter className="h-4 w-4" />Explore records</div>
              <button type="button" onClick={() => setControlsOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-md text-slate hover:bg-off-white hover:text-navy" aria-label="Hide map controls"><X className="h-4 w-4" /></button>
            </div>
            <div className="map-explorer__controls-body dashboard-scroll">
              <div>
                <label className="label" htmlFor="map-search">Search</label>
                <div className="relative mt-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                  <input id="map-search" className="field field-icon" value={query} onChange={(event) => { setQuery(event.target.value); setSelectedKey(null); }} placeholder="Reference, place or observation" aria-label="Search map records" />
                </div>
              </div>
              <div className="mt-4 grid gap-3">
                <label className="min-w-0"><span className="label">Category</span><select className="field mt-2" value={category} onChange={(event) => changeCategory(event.target.value)}><option value="all">All categories</option>{categoryOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
                <label className="min-w-0"><span className="label">Status</span><select className="field mt-2" value={status} onChange={(event) => changeStatus(event.target.value)}><option value="all">All statuses</option>{statusOptions.map((item) => <option key={item} value={item}>{formatStatus(item)}</option>)}</select></label>
                <label className="min-w-0"><span className="label">Verification</span><select className="field mt-2" value={verification} onChange={(event) => changeVerification(event.target.value as MapVerification | "all")}><option value="all">Any verification</option><option value="reported">Reported</option><option value="verified">Verified</option><option value="inspected">Inspected</option></select></label>
              </div>
              {hasFilters ? <button type="button" onClick={resetFilters} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-slate hover:border-teal hover:text-teal"><RotateCcw className="h-3.5 w-3.5" />Reset filters</button> : null}

              <div className="mt-6 border-t border-light-grey pt-5">
                <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate">Visible layers</h3><span className="text-[10px] font-bold text-teal">{availableKeys.length + (incidents.length ? 1 : 0)} active</span></div>
                <div className="space-y-2">
                  {incidents.length > 0 ? <LayerToggle label="Reports" count={incidents.length} checked={showIncidents} onChange={toggleIncidents} /> : null}
                  {availableKeys.map((key) => <LayerToggle key={key} label={layerMeta[key].label} count={operations.layers[key].length} checked={visibleLayers[key]} onChange={(checked) => toggleLayer(key, checked)} />)}
                </div>
                {incidents.length === 0 && availableKeys.length === 0 ? <p className="mt-3 rounded-md bg-off-white p-3 text-[11px] leading-5 text-slate">No spatial layers are available yet. Empty tables are not presented as map data.</p> : null}
              </div>

              <div className="mt-6 rounded-lg border border-light-grey bg-off-white p-4">
                <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy"><Database className="h-4 w-4 text-teal" />Source & quality</div>
                <p className="mt-2 text-[11px] leading-5 text-slate">{privateView ? "Only records visible to your authorised role are included. Inspection and maintenance layers stay private." : "Only approved public fields and anonymously readable spatial records are included."}</p>
                {operations.sources.length ? <ul className="mt-3 space-y-2">{operations.sources.slice(0, 4).map((source) => <li key={`${source.name}-${source.attribution}`} className="border-t border-light-grey pt-2 text-[10px] leading-4 text-slate"><strong className="block text-navy">{source.name}</strong>{source.attribution}{source.verificationStatus ? ` · ${source.verificationStatus}` : ""}</li>)}</ul> : <p className="mt-3 text-[10px] leading-4 text-slate">No source-attributed spatial records yet.</p>}
              </div>
            </div>
          </aside>
        ) : null}

        <div className="map-explorer__map relative min-h-[520px] lg:min-h-[680px]">
          <DrainageMap
            incidents={filteredIncidents}
            layers={filteredOperational}
            fitToData
            selectedIncidentId={selectedIncident?.id ?? null}
            selectedLayerId={selectedLayer?.id ?? null}
            onSelectIncident={(incident) => setSelectedKey(incident.id)}
            onSelectLayer={(item) => setSelectedKey(item.id)}
            showLegend={false}
            showLocationMarker={false}
            locationContext={privateView ? "operational" : "public"}
            className="absolute inset-0"
          />
          <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2">
            <div className="glass-overlay pointer-events-auto rounded-lg px-3 py-2 text-[11px] font-bold text-navy" aria-live="polite">
              {loading ? "Loading confirmed records…" : `${visibleCount} visible record${visibleCount === 1 ? "" : "s"}`}
            </div>
            <div className="glass-overlay pointer-events-none rounded-lg px-3 py-2 text-[10px] font-bold text-slate">Zoom + GPS controls on map</div>
          </div>
          <div className="glass-panel-dark pointer-events-none absolute bottom-4 left-4 max-w-[calc(100%-2rem)] rounded-lg px-3 py-2 text-[10px] font-semibold leading-4 text-white/85">
            Select a feature to inspect its record. Map centre is not an incident location.
          </div>
        </div>

        <aside className="map-explorer__sidebar flex min-w-0 flex-col border-t border-light-grey lg:max-h-[680px] lg:border-l lg:border-t-0" aria-label="Map records">
          {selectedIncident ? <IncidentDetail incident={selectedIncident} privateView={privateView} onClose={() => setSelectedKey(null)} /> : null}
          {selectedLayer ? <OperationalDetail item={selectedLayer} privateView={privateView} onClose={() => setSelectedKey(null)} /> : null}

          <div className="dashboard-scroll map-results-scroll flex-1 overflow-y-auto p-4" aria-live="polite">
            {loadError ? (
              <div role="alert" className="rounded-lg border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm leading-6 text-[#8e332c]">
                {loadError} The base map remains available, but records cannot be confirmed.
              </div>
            ) : loading ? (
              <div className="space-y-3" aria-label="Loading map records">{[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-lg bg-off-white" />)}</div>
            ) : visibleCount === 0 ? (
              <EmptyState
                title={confirmedCount ? "No matching records" : privateView ? "No workspace records yet" : "No public spatial records yet"}
                description={confirmedCount ? "Try a different search, category, status or verification filter." : privateView ? "Authorised incident and operational records will appear here when real database rows exist." : "Approved public observations and verified spatial records will appear here. Private report details are never included."}
              />
            ) : (
              <div className="space-y-5">
                {filteredIncidents.length > 0 ? (
                  <section>
                    <div className="mb-3 flex items-center justify-between gap-2 px-1"><h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate">Incident records</h2><span className="text-[11px] font-bold text-teal">{filteredIncidents.length}</span></div>
                    <ul className="space-y-3">{filteredIncidents.map((incident) => <IncidentCard key={incident.id} incident={incident} selected={selectedKey === incident.id} privateView={privateView} onSelect={() => setSelectedKey(incident.id)} />)}</ul>
                  </section>
                ) : null}
                {filteredOperational.length > 0 ? (
                  <section>
                    <div className="mb-3 flex items-center justify-between gap-2 px-1"><h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate">Operational layers</h2><span className="text-[11px] font-bold text-teal">{filteredOperational.length}</span></div>
                    <ul className="space-y-3">{filteredOperational.map((item) => <OperationalCard key={item.id} item={item} selected={selectedKey === item.id} onSelect={() => setSelectedKey(item.id)} />)}</ul>
                  </section>
                ) : null}
              </div>
            )}
          </div>
          <div className="map-explorer__footer">
            Base map: Google Maps when configured; otherwise OpenStreetMap with MapLibre.<br />
            {privateView ? "Workspace records are role-restricted; no public inspection or maintenance fields are exposed." : "Only administrator-approved public fields are shown. Exact and approximate locations remain distinct."}
          </div>
        </aside>
      </div>
      <div className="map-legend-strip" aria-label="Map legend">
        <span><i style={{ backgroundColor: "#F39B35" }} />Reported / awaiting review</span>
        <span><i style={{ backgroundColor: "#087E8B" }} />Verified incident</span>
        <span><i style={{ backgroundColor: "#48C6CE" }} />Inspected / in progress</span>
        {availableKeys.map((key) => <span key={key}><i style={{ backgroundColor: layerMeta[key].color }} />{layerMeta[key].label}</span>)}
      </div>
    </div>
  );
}

function LayerToggle({ label, count, checked, onChange }: { label: string; count: number; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="map-control cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} aria-label={`Show ${label.toLowerCase()} layer`} />
      <span>{label}</span>
      <span className="tabular-nums text-slate">{count}</span>
    </label>
  );
}

function IncidentCard({ incident, selected, privateView, onSelect }: { incident: PublicIncident; selected: boolean; privateView: boolean; onSelect: () => void }) {
  return <li><button type="button" onClick={onSelect} aria-pressed={selected} className={cn("w-full rounded-lg border p-4 text-left transition-colors", selected ? "border-teal bg-[#e3f3f3]" : "border-light-grey bg-white hover:border-teal hover:bg-off-white")}>
    <div className="flex min-w-0 items-start justify-between gap-3"><span className="flex min-w-0 items-start gap-2 text-xs font-bold leading-5 text-teal"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{incident.reference_number}</span></span><StatusBadge status={incident.status} /></div>
    <div className="mt-3 break-words text-sm font-bold capitalize text-navy">{categoryBySlug(incident.category)?.name ?? incident.category.replaceAll("-", " ")}</div>
    <p className="mt-2 break-words text-[11px] leading-5 text-slate">{incident.source} · {incident.verification} · {locationSourceLabel(incident.locationSource, privateView ? "operational" : "public")}<br />{incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)}</p>
  </button></li>;
}

function OperationalCard({ item, selected, onSelect }: { item: OperationalLayerItem; selected: boolean; onSelect: () => void }) {
  const point = pointFromGeometry(item.geometry);
  return <li><button type="button" onClick={onSelect} aria-pressed={selected} className={cn("w-full rounded-lg border p-4 text-left transition-colors", selected ? "border-teal bg-[#e3f3f3]" : "border-light-grey bg-white hover:border-teal hover:bg-off-white")}>
    <div className="flex min-w-0 items-start justify-between gap-3"><span className="flex min-w-0 items-start gap-2 text-xs font-bold leading-5 text-teal"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{item.name}</span></span><span className="shrink-0 rounded-full bg-off-white px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-slate">{layerMeta[item.layer].label}</span></div>
    <p className="mt-2 break-words text-[11px] leading-5 text-slate">{item.categoryName ?? item.category ?? item.geometry.type}{item.status ? ` · ${formatStatus(item.status)}` : ""}<br />{item.verification ?? "Source documented"}{item.quality ? ` · ${item.quality} confidence` : ""}{point ? <><br />{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</> : null}</p>
    {item.source?.attribution ? <p className="mt-2 border-t border-light-grey pt-2 text-[10px] leading-4 text-slate">Source: {item.source.attribution}</p> : null}
  </button></li>;
}

function IncidentDetail({ incident, privateView, onClose }: { incident: PublicIncident; privateView: boolean; onClose: () => void }) {
  return <section id="map-record-detail" className="border-b border-light-grey bg-[#f0f8f8] p-5" aria-label="Selected incident details">
    <div className="flex min-w-0 items-start justify-between gap-3"><div className="min-w-0"><div className="break-words font-mono text-xs font-bold text-teal">{incident.reference_number}</div><h2 className="mt-2 break-words font-display text-lg font-bold text-navy">{categoryBySlug(incident.category)?.name ?? incident.category.replaceAll("-", " ")}</h2></div><button type="button" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate hover:bg-white hover:text-navy" aria-label="Close incident details"><X className="h-4 w-4" /></button></div>
    <div className="mt-3"><StatusBadge status={incident.status} /></div>
    <dl className="mt-4 grid grid-cols-2 gap-3 text-[11px] leading-5 text-slate">
      <div><dt className="font-bold text-navy">Verification</dt><dd className="mt-1 capitalize">{incident.verification}</dd></div>
      <div><dt className="font-bold text-navy">Source</dt><dd className="mt-1 capitalize">{incident.source}</dd></div>
      <div><dt className="font-bold text-navy">Location precision</dt><dd className="mt-1">{locationSourceLabel(incident.locationSource, privateView ? "operational" : "public")}</dd></div>
      <div className="col-span-2"><dt className="font-bold text-navy">Public or authorised coordinates</dt><dd className="mt-1 break-words font-mono">{incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)}</dd></div>
      {incident.locationAccuracy ? <div className="col-span-2"><dt className="font-bold text-navy">GPS accuracy</dt><dd className="mt-1">±{Math.round(incident.locationAccuracy)} m</dd></div> : null}
      <div className="col-span-2"><dt className="font-bold text-navy">Submitted</dt><dd className="mt-1">{formatDate(incident.created_at)}</dd></div>
    </dl>
    {incident.description ? <p className="mt-4 break-words rounded-lg bg-white p-3 text-xs leading-5 text-slate">{incident.description}</p> : null}
    <div className="mt-4 flex items-start gap-2 text-[10px] leading-4 text-slate"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />{incident.locationSource === "approximate" ? "Approximate publication deliberately hides the precise report point." : incident.locationSource === "gps" ? "GPS capture describes how the report point was collected; it does not make the point publicly exact." : incident.locationSource === "manual" ? "Manual selection describes how the report point was entered." : "Source and verification metadata are attached to this record."}</div>
  </section>;
}

function OperationalDetail({ item, privateView, onClose }: { item: OperationalLayerItem; privateView: boolean; onClose: () => void }) {
  const point = pointFromGeometry(item.geometry);
  return <section id="map-record-detail" className="border-b border-light-grey bg-[#f0f8f8] p-5" aria-label="Selected operational record details">
    <div className="flex min-w-0 items-start justify-between gap-3"><div className="min-w-0"><div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-teal">{layerMeta[item.layer].label} · {item.geometry.type}</div><h2 className="mt-2 break-words font-display text-lg font-bold text-navy">{item.name}</h2></div><button type="button" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate hover:bg-white hover:text-navy" aria-label="Close operational record details"><X className="h-4 w-4" /></button></div>
    <div className="mt-3 flex flex-wrap gap-2">{item.status ? <StatusBadge status={item.status} /> : null}{item.verification ? <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-[10px] font-bold capitalize text-teal">{item.verification}</span> : null}</div>
    <dl className="mt-4 grid grid-cols-2 gap-3 text-[11px] leading-5 text-slate">
      <div><dt className="font-bold text-navy">Data quality</dt><dd className="mt-1 capitalize">{item.quality ?? "Not supplied"}</dd></div>
      <div><dt className="font-bold text-navy">Geometry</dt><dd className="mt-1">{item.geometry.type}</dd></div>
      {point ? <div className="col-span-2"><dt className="font-bold text-navy">Coordinates</dt><dd className="mt-1 break-words font-mono">{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</dd></div> : null}
      {item.rainfallMm !== undefined ? <div><dt className="font-bold text-navy">Rainfall</dt><dd className="mt-1">{item.rainfallMm} mm</dd></div> : null}
      {item.priority ? <div><dt className="font-bold text-navy">Priority</dt><dd className="mt-1 capitalize">{item.priority}</dd></div> : null}
      {item.observedAt ? <div className="col-span-2"><dt className="font-bold text-navy">Observed</dt><dd className="mt-1">{formatDate(item.observedAt)}</dd></div> : null}
      {item.inspectedAt ? <div className="col-span-2"><dt className="font-bold text-navy">Inspection date</dt><dd className="mt-1">{formatDate(item.inspectedAt)}</dd></div> : null}
      {item.dueDate ? <div className="col-span-2"><dt className="font-bold text-navy">Due / scheduled</dt><dd className="mt-1">{formatDate(item.dueDate)}</dd></div> : null}
    </dl>
    <div className="mt-4 rounded-lg bg-white p-3 text-[11px] leading-5 text-slate"><strong className="block text-navy">Source & provenance</strong>{item.source ? <>{item.source.name}<br />{item.source.attribution}{item.source.licence ? ` · ${item.source.licence}` : ""}</> : "No external source attribution supplied; record metadata comes from the authorised SmartDrain database."}</div>
    {privateView && (item.layer === "inspections" || item.layer === "maintenance") ? <p className="mt-3 flex items-start gap-2 text-[10px] leading-4 text-slate"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />Private engineering record. This layer is never included in the public map response.</p> : null}
  </section>;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
