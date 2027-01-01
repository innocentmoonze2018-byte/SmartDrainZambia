import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return <InfoPage eyebrow="Legal · Privacy" title="Privacy policy" description="How SmartDrain Zambia handles report, location, contact and account information." sections={[
    { title: "Information we collect", body: "We collect the incident category, description, photographs, location and optional contact details you choose to provide. Registered accounts also include authentication and profile information.", bullets: ["Report and location data", "Optional contact details", "Account and audit records"] },
    { title: "How information is used", body: "Information is used to operate reporting, tracking, authorised review, inspection, maintenance, security and analytics. Public map responses contain only approved non-sensitive fields.", bullets: ["No public reporter identity", "Private photo storage", "Role-based database policies"] },
    { title: "Guest tracking and retention", body: "Guest reports require a high-entropy private access key. The key is stored only as a hash. Do not share tracking links publicly. Retention periods and legal bases should be confirmed in the production privacy notice for the operating organisation.", bullets: ["Hashed tracking tokens", "Separate contact details", "Audit history"] },
    { title: "Your choices", body: "You may choose not to provide contact details or location permission and select a location manually. For access, correction or deletion requests, contact the operating organisation through the official SmartDrain contact channel.", bullets: ["Optional contact details", "Manual location selection", "Authorised account access"] },
  ]} cta={{ label: "Read terms of use", href: "/terms" }} />;
}
