import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { MapExplorer } from "@/components/map-explorer";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Drainage map" };

export default function MapPage() {
  return (
    <PublicLayout>
      <PageHero
        eyebrow="THE LIVING CITY / interactive GIS"
        title="Explore the living drainage map."
        description="Search approved public observations and real spatial layers, compare verification and location precision, and move between a feature and its source record."
      >
        <div className="hero-note"><strong>Public layer / approved records</strong><span>Private reporter details are never included.<br />Source quality and verification stay visible.</span></div>
      </PageHero>
      <section className="map-section">
        <div className="container-wide"><MapExplorer /></div>
      </section>
      <section className="border-t border-light-grey bg-white py-8">
        <div className="container-wide grid gap-5 text-xs leading-6 text-slate sm:grid-cols-3">
          <div><strong className="block text-navy">Real data only</strong>Layers appear only when corresponding database geometries exist.</div>
          <div><strong className="block text-navy">Location precision</strong>Exact, approximate, GPS and manual locations are labelled distinctly.</div>
          <div><strong className="block text-navy">Source & quality</strong>Attribution and verification remain attached to each selected record.</div>
        </div>
      </section>
    </PublicLayout>
  );
}
