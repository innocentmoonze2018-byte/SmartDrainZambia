import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Research and insights" };

export default function InsightsPage() {
  return (
    <InfoPage
      eyebrow="Research & insights / field notes"
      title="Evidence for a living city."
      description="Technical articles, engineering observations, geographical insights and data documentation for better drainage decisions."
      sections={[
        { title: "Observation is the beginning", body: "A photograph and a location can help a reviewer understand a problem, but they do not replace a technical assessment. SmartDrain preserves that distinction in its workflow and public labels.", bullets: ["Record accurate locations", "Capture safe, useful photographs", "Add context in field notes"] },
        { title: "Geographical provenance matters", body: "Community-reported, verified, inspected, imported and modelled information should not be visually indistinguishable. Each dataset needs a source, collection date, verification status and confidence level.", bullets: ["Source labels", "Confidence levels", "Auditable changes"] },
        { title: "Engineering observations", body: "Inspection findings and maintenance recommendations belong to authorised technical records. They inform action without being flattened into a public status label.", bullets: ["Condition assessment", "Inspection evidence", "Maintenance history"] },
        { title: "Data documentation", body: "Dashboard charts are calculated from database records. Empty states are shown when no records exist rather than decorative statistics being presented as evidence.", bullets: ["Category distribution", "Monthly submissions", "Resolution and inspection performance"] },
      ]}
      cards={[
        { title: "For researchers", text: "Read-only analytical access is separated from private reporter contact details.", href: "/partnerships" },
        { title: "For engineers", text: "Inspection findings and recommendations remain authorised technical records.", href: "/how-it-works" },
        { title: "For communities", text: "Tracking shows the lifecycle without exposing another person’s private information.", href: "/track" },
      ]}
      cta={{ label: "Explore the map", href: "/map" }}
    >
      <div className="hero-note"><strong>Field notes / 04</strong><span>Observation · provenance · engineering · documentation</span></div>
    </InfoPage>
  );
}
