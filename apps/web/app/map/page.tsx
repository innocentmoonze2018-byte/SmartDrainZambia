import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { MapExplorer } from "@/components/map-explorer";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Drainage map" };

export default function MapPage() {
  return (
    <PublicLayout>
      <PageHero
        eyebrow="Interactive GIS / Lusaka pilot"
        title="Explore the living drainage map."
        description="Search approved public observations, compare their verification and location precision, and move between a marker and its record."
      >
        <div className="hero-note"><strong>Public layer / approved records</strong><span>Private reporter details are never included.<br />Source and verification stay visible.</span></div>
      </PageHero>
      <section className="map-section">
        <div className="container-wide"><MapExplorer /></div>
      </section>
      <section className="border-t border-light-grey bg-white py-8">
        <div className="container-wide grid gap-5 text-xs leading-6 text-slate sm:grid-cols-3">
          <div><strong className="block text-navy">Public records</strong>Only administrator-approved observations are published.</div>
          <div><strong className="block text-navy">Location precision</strong>Exact and approximate public points are labelled distinctly.</div>
          <div><strong className="block text-navy">Base map</strong>Google Maps when configured; OpenStreetMap with MapLibre otherwise.</div>
        </div>
      </section>
    </PublicLayout>
  );
}
