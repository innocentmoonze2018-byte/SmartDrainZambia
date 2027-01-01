import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/public-layout";
import { AuthForm } from "@/components/auth-form";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return <PublicLayout><PageHero eyebrow="Secure access" title="Login to SmartDrain." description="Community members can manage their own reports. Engineering and organisation roles are provided only after authorisation." /><section className="bg-off-white py-12 sm:py-16"><div className="container-shell"><Suspense fallback={<div className="mx-auto max-w-md text-center text-sm text-slate">Loading login…</div>}><AuthForm /></Suspense></div></section></PublicLayout>;
}
