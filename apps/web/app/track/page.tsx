import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { TrackReport } from "@/components/track-report";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Track a report" };

export default function TrackPage() {
  return <PublicLayout><PageHero eyebrow="Private tracking / access key" title="Follow your report’s path." description="Use the reference number and private access key from your submission confirmation. Guest tracking does not reveal another person’s report or contact details."><div className="hero-note"><strong>Private by design</strong><span>The access key after # stays in your browser and is not sent in the request URL.</span></div></PageHero><section className="workflow-section"><div className="container-shell"><div className="tracking-intro"><div className="section-kicker">Your private record</div><p>Track status and history with the credentials from your confirmation. No public reporter details are exposed.</p></div><div className="tracking-shell"><TrackReport /></div></div></section></PublicLayout>;
}
