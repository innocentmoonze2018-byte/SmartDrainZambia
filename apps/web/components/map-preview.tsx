"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { DrainageMap } from "./drainage-map";
import { Badge, EmptyState } from "./ui";
import { categoryBySlug } from "@/lib/constants";
import type { PublicIncident } from "@/lib/types";

export function MapPreview() {
  const [incidents, setIncidents] = useState<PublicIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/public/map")
      .then(async (response) => {
        const data = await response.json().catch(() => null) as { incidents?: PublicIncident[]; unavailable?: boolean; error?: string } | null;
        if (!response.ok || data?.unavailable) throw new Error(data?.error || "Public map records are temporarily unavailable.");
        if (!data || !Array.isArray(data.incidents)) throw new Error("The public map response was incomplete. No records were assumed.");
        return data;
      })
      .then((data) => { if (!cancelled) setIncidents(data.incidents ?? []); })
      .catch((loadError) => { if (!cancelled) { setIncidents([]); setError(loadError instanceof Error ? loadError.message : "Public map records are temporarily unavailable."); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [reloadKey]);

  return (
    <div className="map-preview overflow-hidden rounded-xl border border-light-grey bg-white shadow-[0_16px_50px_rgba(20,44,59,.08)]">
      <div className="grid lg:grid-cols-[1fr_320px]">
        <div className="map-preview__map relative min-h-[390px] lg:min-h-[460px]">
          <DrainageMap incidents={incidents} fitToData showLegend={false} className="absolute inset-0" />
          <div className="glass-overlay pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-lg px-3 py-2 text-[11px] font-bold leading-4 text-navy shadow-sm">Lusaka, Zambia · approved public layer</div>
        </div>
        <aside className="flex flex-col border-t border-light-grey p-6 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="section-kicker">Live overview</div>
              <h3 className="mt-2 font-display text-xl font-extrabold tracking-tight text-navy">Public incidents</h3>
            </div>
            <div className="shrink-0"><Badge tone="teal"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />Approved records</Badge></div>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate">Verified public observations appear here with their source and review status clearly labelled.</p>
          <div className="mt-6 flex-1">
            {error ? <div role="alert" className="rounded-lg border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm leading-6 text-[#8e332c]">{error}<button type="button" onClick={() => { setError(""); setLoading(true); setReloadKey((key) => key + 1); }} className="mt-3 block min-h-11 text-xs font-bold text-teal underline">Try again</button></div> : loading ? <div className="py-10 text-sm text-slate">Loading public records…</div> : incidents.length === 0 ? <EmptyState title="No public incidents yet" description="The layer is ready. Approved community observations will appear here without exposing private reporter details." /> : (
              <ul className="space-y-3">
                {incidents.slice(0, 4).map((incident) => (
                  <li key={incident.id} className="rounded-lg border border-light-grey p-3">
                    <div className="flex min-w-0 items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal" /><div className="min-w-0"><p className="break-words text-sm font-bold text-navy">{categoryBySlug(incident.category)?.name ?? incident.category.replaceAll("-", " ")}</p><p className="mt-1 break-words text-[11px] text-slate">{incident.reference_number} · {incident.verification}</p></div></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link href="/map" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-teal hover:text-navy">Explore the full map <ArrowUpRight className="h-4 w-4 shrink-0" /></Link>
        </aside>
      </div>
    </div>
  );
}
