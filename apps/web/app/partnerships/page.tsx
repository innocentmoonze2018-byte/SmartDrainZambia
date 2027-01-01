import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Partnerships" };

export default function PartnershipsPage() {
  return <InfoPage eyebrow="Partnerships" title="Better infrastructure starts with shared evidence." description="SmartDrain welcomes conversations with local authorities, engineering institutions, development organisations, researchers and technology partners." sections={[
    { title: "For local authorities and utilities", body: "Use a shared incident and asset record to support review, inspection assignment, maintenance tracking and geographic analysis—without losing organisation-level access controls.", bullets: ["Incident management", "Drainage asset management", "Maintenance evidence"] },
    { title: "For engineers and researchers", body: "Contribute documented field methods, spatial datasets and analytical perspectives while keeping technical findings and reporter identities appropriately protected.", bullets: ["Inspection workflows", "Real-record analytics", "Data provenance"] },
    { title: "For development and technology partners", body: "Explore a Lusaka District pilot with a clear workflow, open standards and an independent product identity. Partnership scope should be agreed before any real-world data is shared.", bullets: ["Pilot planning", "Capacity building", "Technical integration"] },
  ]} cards={[{ title: "Councils", text: "Coordinate permitted records across organisational teams." }, { title: "Engineering institutions", text: "Connect field inspection with maintenance history." }, { title: "Research partners", text: "Analyse approved datasets with provenance intact." }]} cta={{ label: "Report a pilot observation", href: "/report" }} />;
}
