import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { TrackReport } from "@/components/track-report";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Track a report" };

export default function TrackPage() {
  return <PublicLayout><PageHero eyebrow="Private tracking" title="Track your report." description="Use the reference number and private access key from your submission confirmation. Guest tracking does not reveal another person’s report or contact details." /><section className="bg-off-white py-12 sm:py-16"><div className="container-shell"><TrackReport /></div></section></PublicLayout>;
}
