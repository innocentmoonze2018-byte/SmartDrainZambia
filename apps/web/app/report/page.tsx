import type { Metadata } from "next";
import { PublicLayout } from "@/components/public-layout";
import { ReportForm } from "@/components/report-form";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Report a drainage problem" };

export default function ReportPage() {
  return (
    <PublicLayout>
      <PageHero
        eyebrow="Community reporting"
        title="Report a drainage problem."
        description="Follow three clear steps to describe the observation, choose its location and submit safely. You will receive a private reference for tracking."
      >
        <div className="hero-note"><strong>Community reporting</strong><span>GPS or manual location<br />Backend-confirmed submission</span></div>
      </PageHero>
      <section className="bg-off-white py-10 sm:py-14"><div className="container-shell"><ReportForm /></div></section>
    </PublicLayout>
  );
}
