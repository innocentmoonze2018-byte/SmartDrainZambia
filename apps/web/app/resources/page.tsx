import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Resources" };

export default function ResourcesPage() {
  return (
    <InfoPage
      eyebrow="Resources / practical toolkit"
      title="A field guide for safer drainage."
      description="Guides and reference material for residents, field teams, engineers and organisations adopting an evidence-based drainage workflow."
      sections={[
        { title: "Field reporting guide", body: "Choose a clear category, describe what you can safely observe, capture an accurate location and avoid entering traffic or standing water to take a photograph.", bullets: ["Blocked drainage", "Flooding", "Structural damage", "Culvert problems"] },
        { title: "Data and GIS guide", body: "Use GeoJSON and documented administrative boundaries. Keep OpenStreetMap attribution, source URLs, licences and collection dates attached to imported data.", bullets: ["Point incidents", "LineString channels", "Polygon boundaries", "Spatial indexes"] },
        { title: "Implementation guide", body: "Start with reference categories and a documented pilot. Add real organisational members and assets only after their ownership and provenance have been confirmed.", bullets: ["Role-based access", "Private photo storage", "Offline synchronisation"] },
      ]}
      cards={[
        { title: "Google Maps", text: "The interactive base map uses Google Maps when configured; retain its required attribution and terms.", href: "/map" },
        { title: "QGIS workflow", text: "Use QGIS for desktop spatial analysis and documented GeoJSON imports.", href: "/insights" },
        { title: "Expo mobile", text: "Android and iOS reporting with camera, location and offline drafts.", href: "/report" },
      ]}
      cta={{ label: "Report a problem", href: "/report" }}
    >
      <div className="hero-note"><strong>Practical / field ready</strong><span>Safe observation · accurate location · documented data</span></div>
    </InfoPage>
  );
}
