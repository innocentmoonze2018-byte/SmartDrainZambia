import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "About SmartDrain" };

export default function AboutPage() {
  return <InfoPage eyebrow="About SmartDrain Zambia" title="Infrastructure intelligence, grounded in community knowledge." description="SmartDrain is an independent CivilTech and CivicTech product for understanding, monitoring and maintaining drainage infrastructure in Zambia." sections={[
    { title: "Our mission", body: "To leverage civil engineering, geospatial technology and digital innovation to improve drainage monitoring, public participation and evidence-based infrastructure management in Zambia.", bullets: ["Make problems visible", "Preserve location and provenance", "Support authorised review", "Keep communities informed"] },
    { title: "Our vision", body: "A Zambia where drainage infrastructure is better understood, monitored and maintained through accessible technology and engineering intelligence.", bullets: ["Lusaka District pilot", "Open, legible data", "Role-based collaboration"] },
    { title: "How we work", body: "A community submission is an observation, not a verified engineering assessment. SmartDrain keeps that distinction visible through controlled statuses, technical inspection records and an auditable history.", bullets: ["No automatic verification", "No unreviewed closure", "Organisation-scoped access"] },
  ]} cards={[{ title: "Civil engineering", text: "Condition assessment, defect classification and maintenance recommendations remain with authorised professionals." }, { title: "Geospatial intelligence", text: "PostGIS geometry, interactive maps and source labels keep location context attached to every record." }, { title: "Public value", text: "Residents can document a problem and follow its progress without exposing private reporter information." }]} />;
}
