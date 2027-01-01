import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return <InfoPage eyebrow="From observation to action" title="A controlled workflow, not a black box." description="Report, locate, review, inspect and maintain—each step has an owner, a status and a record." sections={[
    { title: "1 · Report and locate", body: "A resident or authorised user submits a category, description, optional photographs and a GPS or manually selected point. The backend issues a unique reference only after saving the record.", bullets: ["Eight drainage categories", "Private guest tracking", "Offline drafts on mobile"] },
    { title: "2 · Review and verify", body: "Authorised reviewers search, filter and assess the observation. They can request more information, reject it with a reason, identify a possible duplicate or verify it.", bullets: ["Status history", "Photograph review", "Duplicate detection"] },
    { title: "3 · Inspect and maintain", body: "An inspection can be assigned to an authorised field inspector. Findings and recommendations can lead to a maintenance activity with evidence and completion history.", bullets: ["Inspection checklists", "Condition assessment", "Maintenance evidence"] },
    { title: "4 · Resolve with review", body: "An incident moves through action and resolution review before it can be resolved. Community members can follow the public status without seeing private staff or contact information.", bullets: ["Controlled lifecycle", "Audit logs", "Real analytics"] },
  ]} cards={[{ title: "Submitted", text: "The observation has been saved, but it has not been verified." }, { title: "Verified", text: "An authorised reviewer has assessed the report." }, { title: "Resolved", text: "A permitted reviewer has completed the resolution review." }]} cta={{ label: "Start a report", href: "/report" }} />;
}
