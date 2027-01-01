import type { Metadata } from "next";
import { MapPin, Users } from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { ContactForm } from "@/components/contact-form";
import { PageHero } from "@/components/ui";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return <PublicLayout><PageHero eyebrow="Contact SmartDrain" title="Let’s make drainage information useful." description="For partnerships, research, implementation questions or general enquiries, start a conversation with the SmartDrain team." /><section className="bg-off-white py-12 sm:py-16"><div className="container-shell grid gap-8 lg:grid-cols-[1fr_.65fr]"><ContactForm /><aside className="space-y-5"><div className="rounded-xl bg-navy p-6 text-white"><MapPin className="h-5 w-5 text-aqua" /><h2 className="mt-4 font-display text-xl font-bold">Initial pilot</h2><p className="mt-2 text-sm leading-6 text-white/65">Lusaka District, Lusaka Province, Zambia.</p></div><div className="rounded-xl border border-light-grey bg-white p-6"><Users className="h-5 w-5 text-teal" /><h2 className="mt-4 font-display text-xl font-bold text-navy">Who we work with</h2><p className="mt-2 text-sm leading-6 text-slate">Local authorities, engineering professionals, researchers, development organisations and technology partners.</p></div><p className="text-xs leading-5 text-slate">For an active drainage hazard, use the appropriate local emergency channel rather than waiting for a web report.</p></aside></div></section></PublicLayout>;
}
