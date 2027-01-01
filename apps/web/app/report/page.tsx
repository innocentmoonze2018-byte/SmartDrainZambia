import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { ReportForm } from "@/components/report-form";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Report a drainage problem" };

export default function ReportPage() {
  return <PublicLayout><PageHero eyebrow="Community reporting" title="Report a drainage problem." description="Tell us what you observed, where it is, and add photographs if it is safe. You will receive a private reference for tracking." /><section className="bg-off-white py-10 sm:py-14"><div className="container-shell"><ReportForm /></div></section></PublicLayout>;
}
