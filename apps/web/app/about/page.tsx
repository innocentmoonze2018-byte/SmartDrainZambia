import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "About SmartDrain" };

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="Independent · Zambian · Geospatial"
      title="Infrastructure intelligence, rooted in place."
      description="SmartDrain is an independent Zambian infrastructure intelligence platform connecting civil engineering, geospatial technology and community knowledge."
      sections={[
        { title: "Our mission", body: "To make drainage infrastructure easier to understand, monitor and maintain through accessible technology and engineering intelligence—while keeping community observations distinct from technical assessment.", bullets: ["Make problems visible", "Preserve location and provenance", "Support authorised review", "Keep communities informed"] },
        { title: "Our vision", body: "A Zambia where every city has a visible story: residents can document what they see, authorised teams can inspect with context, and infrastructure decisions can be traced to real records.", bullets: ["Lusaka District pilot", "Open, legible data", "Role-based collaboration"] },
        { title: "How we work", body: "SmartDrain combines a controlled reporting workflow with GIS, inspection and maintenance records. A community submission is an observation, not a verified engineering assessment; that distinction remains visible throughout the lifecycle.", bullets: ["No automatic verification", "No unreviewed closure", "Organisation-scoped access"] },
      ]}
      cards={[
        { title: "Civil engineering", text: "Condition assessment, defect classification and maintenance recommendations remain with authorised professionals.", href: "/how-it-works" },
        { title: "Geospatial intelligence", text: "Interactive maps, spatial records and source labels keep location context attached to every observation.", href: "/map" },
        { title: "Public value", text: "Residents can document a problem and follow its progress without exposing private reporter information.", href: "/report" },
      ]}
    >
      <div className="hero-note"><strong>Independent / Zambian</strong><span>Civil engineering × geospatial intelligence × community knowledge</span></div>
    </InfoPage>
  );
}
