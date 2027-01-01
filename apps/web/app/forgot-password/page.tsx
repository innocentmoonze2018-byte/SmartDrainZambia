import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/public-layout";
import { AuthForm } from "@/components/auth-form";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Password recovery" };

export default function ForgotPasswordPage() {
  return <PublicLayout><PageHero eyebrow="Secure access" title="Recover your account." description="Request a password recovery link without revealing whether an account exists. Your existing Supabase Auth configuration is used." /><section className="bg-off-white py-12 sm:py-16"><div className="container-shell"><Suspense fallback={<div className="mx-auto max-w-md text-center text-sm text-slate">Loading password recovery…</div>}><AuthForm initialMode="recovery" /></Suspense></div></section></PublicLayout>;
}
