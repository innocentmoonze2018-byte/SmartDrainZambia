import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Research and insights" };

export default function InsightsPage() {
  return <InfoPage eyebrow="Research & insights" title="Evidence for better drainage decisions." description="Practical notes on observation quality, geospatial provenance, inspection methods and responsible use of infrastructure data." sections={[
    { title: "Observation is the beginning", body: "A photograph and a location can help a reviewer understand a problem, but they do not replace a technical assessment. SmartDrain preserves that distinction in its workflow and public labels.", bullets: ["Record accurate locations", "Capture safe, useful photographs", "Add context in field notes"] },
    { title: "Provenance matters", body: "Community-reported, verified, inspected, imported and modelled information should not be visually indistinguishable. Each dataset needs a source, collection date, verification status and confidence level.", bullets: ["Source labels", "Confidence levels", "Auditable changes"] },
    { title: "Analytics with real records", body: "Dashboard charts are calculated from database records. Empty states are shown when no records exist rather than decorative statistics being presented as evidence.", bullets: ["Category distribution", "Monthly submissions", "Resolution and inspection performance"] },
  ]} cards={[{ title: "For researchers", text: "Read-only analytical access is separated from private reporter contact details." }, { title: "For engineers", text: "Inspection findings and recommendations remain authorised technical records." }, { title: "For communities", text: "Tracking shows the lifecycle without exposing another person’s private information." }]} cta={{ label: "Explore the map", href: "/map" }} />;
}
