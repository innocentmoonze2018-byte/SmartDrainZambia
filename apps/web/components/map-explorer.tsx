"use client";

import { useEffect, useMemo, useState } from "react";
import type { Geometry } from "geojson";
import { Filter, MapPin, Search } from "lucide-react";
import { DrainageMap, type MapAsset } from "./drainage-map";
import { EmptyState, StatusBadge } from "./ui";
import type { PublicIncident } from "@/lib/types";

export function MapExplorer({ endpoint = "/api/public/map", privateView = false }: { endpoint?: string; privateView?: boolean }) {
  const [incidents, setIncidents] = useState<PublicIncident[]>([]);
  const [assets, setAssets] = useState<MapAsset[]>([]);
  const [boundaries, setBoundaries] = useState<Geometry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [showIncidents, setShowIncidents] = useState(true);

  useEffect(() => {
    fetch(endpoint, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { incidents: [] })
      .then((data) => {
        setIncidents(data.incidents ?? []);
        setAssets(data.assets ?? []);
        setBoundaries(data.boundaries ?? []);
      })
      .catch(() => { setIncidents([]); setAssets([]); setBoundaries([]); })
      .finally(() => setLoading(false));
  }, [endpoint]);

  const filtered = useMemo(() => incidents.filter((incident) => {
    const matchesQuery = !query || `${incident.reference_number} ${incident.category}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === "all" || incident.category === category;
    return matchesQuery && matchesCategory;
  }), [incidents, query, category]);
  const categories = Array.from(new Set(incidents.map((incident) => incident.category))).sort();

  return <div className="glass-panel grid overflow-hidden rounded-xl lg:grid-cols-[1fr_340px]"><div className="relative min-h-[480px] lg:min-h-[650px]"><DrainageMap incidents={showIncidents ? filtered : []} assets={assets} boundaries={boundaries} fitToData className="absolute inset-0" /><div className="absolute left-4 top-4 flex max-w-[calc(100%-2rem)] flex-wrap gap-2"><label className="glass-overlay flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs font-bold leading-4 text-navy shadow-sm"><input type="checkbox" checked={showIncidents} onChange={(event) => setShowIncidents(event.target.checked)} className="shrink-0 accent-teal" /><span className="min-w-0">Incident layer</span></label>{assets.length > 0 ? <span className="glass-overlay rounded-md px-3 py-2 text-xs font-bold leading-4 text-navy shadow-sm">{assets.length} asset{assets.length === 1 ? "" : "s"}</span> : null}</div></div><aside className="flex flex-col border-t border-light-grey lg:max-h-[650px] lg:border-l lg:border-t-0"><div className="border-b border-light-grey p-5"><div className="flex min-w-0 flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase leading-4 tracking-[0.16em] text-teal"><Filter className="h-4 w-4 shrink-0" /><span className="min-w-0">{privateView ? "Workspace layers" : "Filter public records"}</span></div><div className="relative mt-4"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" /><input className="field field-icon" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Reference or category" aria-label="Search incidents" /></div><select className="field mt-3" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item.replaceAll("-", " ")}</option>)}</select></div><div className="dashboard-scroll flex-1 overflow-y-auto p-5">{loading ? <div className="py-10 text-sm text-slate">Loading map records…</div> : filtered.length === 0 && assets.length === 0 ? <EmptyState title={incidents.length ? "No matching records" : privateView ? "No workspace records yet" : "No public incidents yet"} description={incidents.length ? "Try a different search or category filter." : privateView ? "Authorised incident and asset records will appear here." : "Approved public observations will appear here. Private report details are never included."} /> : <ul className="space-y-3">{filtered.map((incident) => <li key={incident.id} className="rounded-md border border-light-grey p-4"><div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="flex min-w-0 flex-1 items-start gap-2 text-xs font-bold leading-5 text-teal"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal" /><span className="min-w-0 break-words">{incident.reference_number}</span></div><div className="self-start sm:shrink-0"><StatusBadge status={incident.status} /></div></div><h3 className="mt-3 break-words text-sm font-bold capitalize text-navy">{incident.category.replaceAll("-", " ")}</h3><p className="mt-2 break-words text-[11px] leading-5 text-slate">{incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)} · {incident.source} · {incident.verification}</p></li>)}{assets.map((asset) => <li key={asset.id} className="rounded-md border border-light-grey p-4"><div className="break-words text-xs font-bold leading-5 text-navy">{asset.name || asset.asset_type || "Drainage asset"}</div><p className="mt-2 break-words text-[11px] leading-5 capitalize text-slate">{asset.verification ?? "asset"} · {asset.asset_type?.replaceAll("_", " ")}</p></li>)}</ul>}</div><div className="border-t border-light-grey p-4 text-[10px] leading-4 text-slate">Map data © OpenStreetMap contributors.<br />{privateView ? "Workspace records are role-restricted." : "Only approved public fields are shown."}</div></aside></div>;
}
