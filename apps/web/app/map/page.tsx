import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { MapExplorer } from "@/components/map-explorer";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Drainage map" };

export default function MapPage() {
  return <PublicLayout><PageHero eyebrow="Interactive GIS" title="Explore the drainage map." description="Search approved public observations, review their verification labels and understand the community picture across the Lusaka pilot area."><div className="rounded-lg border border-light-grey bg-white px-4 py-3 text-xs font-semibold text-slate">Base map · OpenStreetMap</div></PageHero><section className="bg-off-white py-10 sm:py-14"><div className="container-shell"><MapExplorer /></div></section></PublicLayout>;
}
