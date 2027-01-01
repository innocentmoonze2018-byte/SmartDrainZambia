"use client";

import { useEffect, useMemo, useState } from "react";
import type { Geometry } from "geojson";
import { Filter, MapPin, RotateCcw, Search, X } from "lucide-react";
import { DrainageMap, type MapAsset } from "./drainage-map";
import { EmptyState, StatusBadge, cn } from "./ui";
import { categoryBySlug, formatStatus } from "@/lib/constants";
import { filterMapRecords } from "@/lib/map-utils";
import type { PublicIncident } from "@/lib/types";

type MapResponse = {
  incidents?: PublicIncident[];
  assets?: MapAsset[];
  boundaries?: Geometry[];
  unavailable?: boolean;
  error?: string;
};

export function MapExplorer({ endpoint = "/api/public/map", privateView = false }: { endpoint?: string; privateView?: boolean }) {
  const [incidents, setIncidents] = useState<PublicIncident[]>([]);
  const [assets, setAssets] = useState<MapAsset[]>([]);
  const [boundaries, setBoundaries] = useState<Geometry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [showIncidents, setShowIncidents] = useState(true);
  const [showAssets, setShowAssets] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError("");
      setSelectedId(null);
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = await response.json().catch(() => ({})) as MapResponse;
        if (!response.ok || data.unavailable) throw new Error(data.error || "Map records are temporarily unavailable.");
        if (cancelled) return;
        setIncidents(data.incidents ?? []);
        setAssets(data.assets ?? []);
        setBoundaries(data.boundaries ?? []);
      } catch (error) {
        if (!cancelled) {
          setIncidents([]);
          setAssets([]);
          setBoundaries([]);
          setLoadError(error instanceof Error ? error.message : "Map records are temporarily unavailable.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [endpoint]);

  const filtered = useMemo(() => filterMapRecords(incidents, { query, category, status }), [incidents, query, category, status]);

  const categories = useMemo(() => Array.from(new Set(incidents.map((incident) => incident.category))).sort(), [incidents]);
  const statuses = useMemo(() => Array.from(new Set(incidents.map((incident) => incident.status))).sort(), [incidents]);
  const selectedIncident = filtered.find((incident) => incident.id === selectedId) ?? null;
  const visibleAssets = showAssets ? assets : [];
  const visibleBoundaries = showBoundaries ? boundaries : [];
  const hasFilters = Boolean(query || category !== "all" || status !== "all");

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setStatus("all");
    setSelectedId(null);
  }

  return (
    <div className="map-explorer">
      <div className="map-explorer__topbar">
        <div><div className="section-kicker">{privateView ? "Authorised geospatial workspace" : "Live public layer / Lusaka pilot"}</div><h2 className="font-display font-bold">{privateView ? "Operations atlas" : "The drainage network, in context"}</h2></div>
        <div className="map-explorer__source"><span>{privateView ? "Role-scoped Supabase records" : "Administrator-approved records"}</span><span>Source & verification attached</span></div>
      </div>
      <div className="map-explorer__grid grid lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="map-explorer__map relative min-h-[460px] lg:min-h-[680px]">
          <DrainageMap
            incidents={showIncidents ? filtered : []}
            assets={visibleAssets}
            boundaries={visibleBoundaries}
            fitToData
            selectedIncidentId={selectedIncident?.id ?? null}
            onSelectIncident={(incident) => setSelectedId(incident.id)}
            showLegend={false}
            className="absolute inset-0"
          />
          <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2">
            <div className="glass-overlay pointer-events-auto flex max-w-full flex-wrap gap-2 rounded-lg p-2" role="group" aria-label="Map layers">
              <LayerToggle label="Reports" count={incidents.length} checked={showIncidents} onChange={setShowIncidents} />
              <LayerToggle label="Assets" count={assets.length} checked={showAssets} onChange={setShowAssets} />
              {boundaries.length > 0 ? <LayerToggle label="Boundaries" count={boundaries.length} checked={showBoundaries} onChange={setShowBoundaries} /> : null}
            </div>
            <div className="glass-overlay pointer-events-none rounded-lg px-3 py-2 text-[11px] font-bold text-navy" aria-live="polite">
              {showIncidents ? `${filtered.length} report${filtered.length === 1 ? "" : "s"}` : "Reports hidden"}
            </div>
          </div>
          <div className="glass-panel-dark pointer-events-none absolute bottom-4 left-4 max-w-[calc(100%-2rem)] rounded-lg px-3 py-2 text-[10px] font-semibold leading-4 text-white/85">
            Select a marker to inspect its public record. Map centre is not an incident.
          </div>
        </div>

        <aside className="map-explorer__sidebar flex min-w-0 flex-col border-t border-light-grey lg:max-h-[680px] lg:border-l lg:border-t-0" aria-label="Map records">
          <div className="border-b border-light-grey p-5">
            <div className="flex min-w-0 items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-teal">
                <Filter className="h-4 w-4 shrink-0" />
                <span>{privateView ? "Workspace records" : "Explore records"}</span>
              </div>
              {hasFilters ? <button type="button" onClick={resetFilters} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-bold text-slate hover:text-teal"><RotateCcw className="h-3.5 w-3.5" />Reset</button> : null}
            </div>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
              <input className="field field-icon" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Reference, category or observation" aria-label="Search map records" />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <label className="min-w-0">
                <span className="label">Category</span>
                <select className="field" value={category} onChange={(event) => { setCategory(event.target.value); setSelectedId(null); }}>
                  <option value="all">All categories</option>
                  {categories.map((item) => <option key={item} value={item}>{categoryBySlug(item)?.name ?? item.replaceAll("-", " ")}</option>)}
                </select>
              </label>
              <label className="min-w-0">
                <span className="label">Status</span>
                <select className="field" value={status} onChange={(event) => { setStatus(event.target.value); setSelectedId(null); }}>
                  <option value="all">All statuses</option>
                  {statuses.map((item) => <option key={item} value={item}>{formatStatus(item)}</option>)}
                </select>
              </label>
            </div>
          </div>

          {selectedIncident ? <IncidentDetail incident={selectedIncident} onClose={() => setSelectedId(null)} /> : null}

          <div className="dashboard-scroll map-results-scroll flex-1 overflow-y-auto p-4" aria-live="polite">
            {loadError ? (
              <div role="alert" className="rounded-lg border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm leading-6 text-[#8e332c]">
                {loadError} The base map remains available, but records cannot be confirmed.
              </div>
            ) : loading ? (
              <div className="space-y-3" aria-label="Loading map records">
                {[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-lg bg-off-white" />)}
              </div>
            ) : filtered.length === 0 && visibleAssets.length === 0 ? (
              <EmptyState
                title={incidents.length ? "No matching records" : privateView ? "No workspace records yet" : "No public incidents yet"}
                description={incidents.length ? "Try a different search, category or status filter." : privateView ? "Authorised incident and asset records will appear here." : "Approved public observations will appear here. Private report details are never included."}
              />
            ) : (
              <div className="space-y-4">
                {showIncidents && filtered.length > 0 ? (
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2 px-1">
                      <h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate">Incident records</h2>
                      <span className="text-[11px] font-bold text-teal">{filtered.length}</span>
                    </div>
                    <ul className="space-y-3">
                      {filtered.map((incident) => (
                        <li key={incident.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedId(incident.id)}
                            aria-pressed={selectedId === incident.id}
                            className={cn("w-full rounded-lg border p-4 text-left transition-colors", selectedId === incident.id ? "border-teal bg-[#e3f3f3]" : "border-light-grey bg-white hover:border-teal hover:bg-off-white")}
                          >
                            <div className="flex min-w-0 items-start justify-between gap-3">
                              <span className="flex min-w-0 items-start gap-2 text-xs font-bold leading-5 text-teal"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{incident.reference_number}</span></span>
                              <StatusBadge status={incident.status} />
                            </div>
                            <div className="mt-3 break-words text-sm font-bold capitalize text-navy">{categoryBySlug(incident.category)?.name ?? incident.category.replaceAll("-", " ")}</div>
                            <p className="mt-2 break-words text-[11px] leading-5 text-slate">
                              {incident.verification} · {incident.locationSource === "approximate" ? "approximate public point" : "exact reported point"}<br />
                              {incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {showAssets && assets.length > 0 ? (
                  <div>
                    <h2 className="mb-3 px-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate">Drainage assets</h2>
                    <ul className="space-y-3">
                      {assets.map((asset) => (
                        <li key={asset.id} className="rounded-lg border border-light-grey bg-white p-4">
                          <div className="break-words text-sm font-bold text-navy">{asset.name || asset.asset_type || "Drainage asset"}</div>
                          <p className="mt-2 break-words text-[11px] leading-5 capitalize text-slate">{asset.verification ?? "asset"}{asset.asset_type ? ` · ${asset.asset_type.replaceAll("_", " ")}` : ""}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </div>
          <div className="map-explorer__footer">
            Base map: Google Maps when configured; otherwise OpenStreetMap with MapLibre.<br />
            {privateView ? "Workspace records are role-restricted." : "Only administrator-approved public fields are shown."}
          </div>
        </aside>
      </div>
      <div className="map-legend-strip" aria-label="Map legend">
        <span><i style={{ backgroundColor: "#F39B35" }} />Reported / awaiting review</span>
        <span><i style={{ backgroundColor: "#087E8B" }} />Verified incident</span>
        <span><i style={{ backgroundColor: "#48C6CE" }} />Inspected / in progress</span>
        <span><i style={{ backgroundColor: "#142C3B" }} />Drainage asset</span>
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

function IncidentDetail({ incident, onClose }: { incident: PublicIncident; onClose: () => void }) {
  return (
    <section id="map-record-detail" className="border-b border-light-grey bg-[#f0f8f8] p-5" aria-label="Selected incident details">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="break-words font-mono text-xs font-bold text-teal">{incident.reference_number}</div>
          <h2 className="mt-2 break-words font-display text-lg font-bold text-navy">{categoryBySlug(incident.category)?.name ?? incident.category.replaceAll("-", " ")}</h2>
        </div>
        <button type="button" onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate hover:bg-white hover:text-navy" aria-label="Close incident details"><X className="h-4 w-4" /></button>
      </div>
      <div className="mt-3"><StatusBadge status={incident.status} /></div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-[11px] leading-5 text-slate">
        <div><dt className="font-bold text-navy">Verification</dt><dd className="mt-1 capitalize">{incident.verification}</dd></div>
        <div><dt className="font-bold text-navy">Location precision</dt><dd className="mt-1">{incident.locationSource === "approximate" ? "Approximate" : "Exact"}</dd></div>
        <div className="col-span-2"><dt className="font-bold text-navy">Public coordinates</dt><dd className="mt-1 break-words font-mono">{incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)}</dd></div>
        <div className="col-span-2"><dt className="font-bold text-navy">Submitted</dt><dd className="mt-1">{new Date(incident.created_at).toLocaleString()}</dd></div>
      </dl>
      {incident.description ? <p className="mt-4 break-words rounded-lg bg-white p-3 text-xs leading-5 text-slate">{incident.description}</p> : null}
    </section>
  );
}
