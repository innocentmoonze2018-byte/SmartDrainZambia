import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return <InfoPage eyebrow="Legal · Terms" title="Terms of use" description="The conditions for using the SmartDrain Zambia website, reporting tools and authorised workspaces." sections={[
    { title: "Acceptable use", body: "Use SmartDrain to document genuine drainage observations. Do not submit false information, harm another person, attempt unauthorised access, or use the platform for emergency services.", bullets: ["Accurate observations", "Safe photography", "Protect private access keys"] },
    { title: "Not an emergency service", body: "A submitted report is not an emergency response or an engineering assessment. If there is immediate danger, contact the appropriate local emergency or authority channel first.", bullets: ["Observations are reviewed", "No automatic verification", "No unreviewed closure"] },
    { title: "Accounts and authorised roles", body: "You are responsible for your account credentials and the information you submit. Engineering, organisation and system roles are granted only to authorised users and remain subject to organisation restrictions.", bullets: ["Role-based access", "Audit records", "Organisation restrictions"] },
    { title: "Data and availability", body: "The service is provided on an as-available basis. Map display uses Google Maps and its required attribution. Imported geospatial data should retain its source attribution. Production terms should be supplemented with the operating organisation’s retention, liability and contact information.", bullets: ["Open map attribution", "Service availability", "Applicable law"] },
  ]} cta={{ label: "Read privacy policy", href: "/privacy" }} />;
}
