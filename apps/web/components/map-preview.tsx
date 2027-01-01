"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { DrainageMap } from "./drainage-map";
import { Badge, EmptyState } from "./ui";
import type { PublicIncident } from "@/lib/types";

export function MapPreview() {
  const [incidents, setIncidents] = useState<PublicIncident[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/public/map")
      .then((response) => response.ok ? response.json() : { incidents: [] })
      .then((data) => setIncidents(data.incidents ?? []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="glass-panel grid overflow-hidden rounded-xl lg:grid-cols-[1fr_320px]">
      <div className="relative min-h-[390px] lg:min-h-[460px]">
        <DrainageMap incidents={incidents} fitToData className="absolute inset-0" />
        <div className="glass-overlay pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-md px-3 py-2 text-[11px] font-bold leading-4 text-navy shadow-sm">Lusaka, Zambia · public layer</div>
      </div>
      <aside className="flex flex-col border-t border-light-grey p-6 lg:border-l lg:border-t-0">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-teal">Live overview</div>
            <h3 className="mt-2 font-display text-xl font-extrabold tracking-tight text-navy">Public incidents</h3>
          </div>
          <div className="shrink-0"><Badge tone="teal"><span className="animate-status-pulse h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />Google Maps</Badge></div>
        </div>
        <p className="mt-3 text-sm leading-6 text-slate">Verified public observations appear here with their source and review status clearly labelled.</p>
        <div className="mt-6 flex-1">
          {loading ? <div className="py-10 text-sm text-slate">Loading public records…</div> : incidents.length === 0 ? (
            <EmptyState title="No public incidents yet" description="The layer is ready. Verified community observations will appear here without exposing private reporter details." />
          ) : (
            <ul className="space-y-3">
              {incidents.slice(0, 4).map((incident) => (
                <li key={incident.id} className="rounded-md border border-light-grey p-3">
                  <div className="flex min-w-0 items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal" /><div className="min-w-0"><p className="break-words text-sm font-bold text-navy">{incident.category.replaceAll("-", " ")}</p><p className="mt-1 break-words text-[11px] text-slate">{incident.reference_number} · {incident.verification}</p></div></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Link href="/map" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-teal hover:text-navy">Explore the full map <ArrowUpRight className="h-4 w-4 shrink-0" /></Link>
      </aside>
    </div>
  );
}
