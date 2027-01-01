import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { MapExplorer } from "@/components/map-explorer";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Drainage map" };

export default function MapPage() {
  return (
    <PublicLayout>
      <PageHero
        eyebrow="Interactive GIS"
        title="Explore the drainage map."
        description="Search approved public observations, compare their verification and location precision, and move between a map marker and its record."
      >
        <div className="rounded-lg border border-light-grey bg-white px-4 py-3 text-xs font-semibold leading-5 text-slate">Administrator-approved records only<br />Private reporter details are never included</div>
      </PageHero>
      <section className="bg-off-white py-10 sm:py-14"><div className="container-shell"><MapExplorer /></div></section>
    </PublicLayout>
  );
}
