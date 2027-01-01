import type { Metadata } from "next";
import { MapExplorer } from "@/components/map-explorer";

export const metadata: Metadata = { title: "GIS map" };

export default function DashboardMapPage() {
  return <div><div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal">Geospatial workspace</div><h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy">Interactive drainage GIS.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate">Explore incident and asset layers visible to your authorised role, with source and verification context.</p><div className="mt-7"><MapExplorer endpoint="/api/dashboard/map" privateView /></div></div>;
}
