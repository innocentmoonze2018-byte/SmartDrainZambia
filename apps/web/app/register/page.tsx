import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/public-layout";
import { AuthForm } from "@/components/auth-form";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return <PublicLayout><PageHero eyebrow="Community access" title="Create your SmartDrain account." description="Register to submit and track your own observations. Engineering and administrative roles are assigned only after authorisation." /><section className="bg-off-white py-12 sm:py-16"><div className="container-shell"><Suspense fallback={<div className="mx-auto max-w-md text-center text-sm text-slate">Loading registration…</div>}><AuthForm initialMode="register" /></Suspense></div></section></PublicLayout>;
}
