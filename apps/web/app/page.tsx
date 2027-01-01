import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  ShieldCheck,
  Smartphone,
  Users,
  Waves,
} from "lucide-react";
import { PublicLayout } from "@/components/public-layout";
import { MapPreview } from "@/components/map-preview";
import { ButtonLink, SectionLabel } from "@/components/ui";

const steps = [
  {
    number: "01",
    title: "Report",
    text: "Describe the drainage problem and add photographs when it is safe to do so.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Locate",
    text: "Capture a GPS position or select the exact spot on an interactive map.",
    icon: MapPin,
  },
  {
    number: "03",
    title: "Monitor",
    text: "Follow the reference number as authorised reviewers assess and act on the report.",
    icon: ClipboardCheck,
  },
];

const insights = [
  {
    tag: "Field guide",
    title: "Documenting a drainage observation well",
    text: "A practical approach to photographs, location accuracy and useful field notes.",
    href: "/resources",
  },
  {
    tag: "Methods",
    title: "Why a community report is not yet an engineering assessment",
    text: "Understanding the difference between an observation, verification and inspection.",
    href: "/insights",
  },
  {
    tag: "Open data",
    title: "Reading the map with provenance",
    text: "How SmartDrain keeps community, imported and modelled information distinguishable.",
    href: "/insights",
  },
];

export default function HomePage() {
  return (
    <PublicLayout>
      <div className="home-page-background">
      <section className="overflow-hidden bg-off-white/80">
        <div className="container-shell grid items-center gap-10 py-14 lg:grid-cols-[1.02fr_.98fr] lg:gap-16 lg:py-20">
          <div className="relative z-10">
            <div className="glass-panel animate-glass-enter mb-6 inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase leading-4 tracking-[0.12em] text-teal">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal" /><span>Infrastructure intelligence for Zambia</span>
            </div>
            <h1 className="max-w-2xl font-display text-[42px] font-extrabold leading-[1.06] tracking-[-0.055em] text-navy sm:text-[56px] lg:text-[64px]">
              Building Safer Communities Through <span className="text-teal">Smarter Drainage.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate sm:text-lg sm:leading-8">
              SmartDrain turns drainage problems into visible, locatable and actionable records—connecting community observations with engineering review and better infrastructure decisions.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/report" arrow className="min-h-12 px-6">Report a Problem</ButtonLink>
              <ButtonLink href="/map" variant="secondary" className="min-h-12 px-6">Explore the Map</ButtonLink>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-semibold text-slate">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-teal" />Protected reporting</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-teal" />GIS-enabled</span>
              <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-teal" />Community powered</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[580px] lg:mx-0">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-navy shadow-[0_24px_60px_rgba(20,44,59,.16)]">
              <Image src="/hero-drainage.jpg" alt="Illustrative urban drainage channel beside a city road" fill priority sizes="(max-width: 1024px) 90vw, 48vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/60 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-col items-start gap-3 text-white sm:flex-row sm:items-end sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-aqua">Lusaka District pilot</div>
                  <div className="mt-1 font-display text-lg font-bold leading-6">From observation to action</div>
                </div>
                <div className="glass-panel-dark shrink-0 rounded-md px-2.5 py-1.5 text-[10px] font-semibold leading-4">Illustrative imagery</div>
              </div>
            </div>
            <div className="glass-panel relative z-10 mx-3 -mt-3 flex items-start gap-3 rounded-lg p-3.5 shadow-lg lg:absolute lg:-bottom-20 lg:left-6 lg:right-auto lg:mx-0 lg:mt-0 lg:items-center">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#e3f3f3] text-teal"><Waves className="h-5 w-5" /></div>
              <div className="min-w-0"><div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate">Every problem</div><div className="mt-0.5 text-sm font-bold leading-5 text-navy">visible · locatable · actionable</div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-light-grey bg-white/80">
        <div className="container-shell grid gap-6 py-7 sm:grid-cols-3 sm:divide-x sm:divide-light-grey">
          {[
            [ShieldCheck, "Evidence-led", "Review before verification"],
            [MapPin, "Geospatial by design", "Locations with context"],
            [Users, "Public participation", "Accessible to every resident"],
          ].map(([Icon, title, text]) => {
            const IconComponent = Icon as typeof ShieldCheck;
            return <div key={String(title)} className="flex items-center gap-3 sm:px-6 first:sm:pl-0"><IconComponent className="h-5 w-5 shrink-0 text-teal" /><div><div className="text-sm font-bold text-navy">{String(title)}</div><div className="mt-0.5 text-xs text-slate">{String(text)}</div></div></div>;
          })}
        </div>
      </section>

      <section className="bg-white/80 py-16 sm:py-24">
        <div className="container-shell">
          <div className="grid gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
            <div>
              <SectionLabel>The problem</SectionLabel>
              <h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.04em] text-navy sm:text-4xl">Drainage problems are often seen—but not systematically understood.</h2>
            </div>
            <div className="lg:pt-9">
              <p className="text-base leading-8 text-slate">A blocked drain can become a flooded road, damaged property and a public safety risk. Without a shared record, the same problem can be reported repeatedly while the underlying cause remains difficult to trace.</p>
              <div className="mt-7 grid gap-4 sm:grid-cols-3">
                {["Fragmented reports", "Unclear locations", "Limited follow-through"].map((item) => <div key={item} className="border-l-2 border-amber pl-3 text-sm font-semibold leading-6 text-navy">{item}</div>)}
              </div>
              <ButtonLink href="/about" variant="ghost" className="mt-7 px-0 hover:bg-transparent hover:text-teal" arrow>Why SmartDrain exists</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-navy/85 py-16 text-white sm:py-24">
        <div className="container-shell">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div><SectionLabel light>How SmartDrain works</SectionLabel><h2 className="font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">A clear path from problem to progress.</h2></div>
            <p className="max-w-sm text-sm leading-6 text-white/60">One shared record, with a controlled review process and an auditable history.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return <div key={step.number} className="relative border-t border-white/20 pt-6"><div className="flex items-center justify-between"><span className="font-display text-sm font-bold text-aqua">{step.number}</span><Icon className="h-5 w-5 text-aqua" /></div><h3 className="mt-8 font-display text-2xl font-bold">{step.title}</h3><p className="mt-3 max-w-xs text-sm leading-6 text-white/60">{step.text}</p></div>;
            })}
          </div>
          <div className="mt-12 flex flex-col gap-4 border-t border-white/15 pt-7 sm:flex-row sm:items-center sm:justify-between"><p className="flex items-center gap-2 text-sm text-white/70"><CheckCircle2 className="h-4 w-4 text-aqua" />No automatic verification. No incident closes without review.</p><ButtonLink href="/how-it-works" variant="amber" arrow>See the workflow</ButtonLink></div>
        </div>
      </section>

      <section className="bg-off-white/80 py-16 sm:py-24">
        <div className="container-shell">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><SectionLabel>Interactive drainage map</SectionLabel><h2 className="font-display text-3xl font-extrabold tracking-[-0.04em] text-navy sm:text-4xl">See the community picture.</h2></div><ButtonLink href="/map" variant="secondary" arrow>Open drainage map</ButtonLink></div>
          <MapPreview />
          <p className="mt-4 text-[11px] leading-5 text-slate">Base maps use Google Maps when configured, with OpenStreetMap/MapLibre fallback. Public markers show administrator-approved observations only; private reporter information is never included.</p>
        </div>
      </section>

      <section className="bg-white/80 py-16 sm:py-24">
        <div className="container-shell">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><SectionLabel>Research & insights</SectionLabel><h2 className="font-display text-3xl font-extrabold tracking-[-0.04em] text-navy sm:text-4xl">Better decisions start with better evidence.</h2></div><Link href="/insights" className="inline-flex items-center gap-2 text-sm font-bold text-teal hover:text-navy">View all insights <ArrowRight className="h-4 w-4" /></Link></div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {insights.map((item) => <Link key={item.title} href={item.href} className="group flex flex-col border-t-2 border-light-grey pt-5 transition-colors hover:border-teal"><div className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-teal">{item.tag}</div><h3 className="mt-4 font-display text-xl font-bold leading-7 text-navy group-hover:text-teal">{item.title}</h3><p className="mt-3 text-sm leading-6 text-slate">{item.text}</p><span className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-navy">Read more <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span></Link>)}
          </div>
        </div>
      </section>

      <section className="bg-off-white/80 py-16 sm:py-20">
        <div className="container-shell">
          <div className="glass-panel grid overflow-hidden rounded-xl border-[#c7e3e5] lg:grid-cols-[1fr_.8fr]">
            <div className="p-8 sm:p-12"><SectionLabel>Partnerships</SectionLabel><h2 className="max-w-lg font-display text-3xl font-extrabold leading-tight tracking-[-0.04em] text-navy">Built for councils, engineers, researchers and development partners.</h2><p className="mt-5 max-w-lg text-sm leading-7 text-slate">SmartDrain provides a shared platform for public participation, field inspection, maintenance tracking and evidence-based infrastructure planning.</p><ButtonLink href="/partnerships" variant="dark" className="mt-7" arrow>Become a partner</ButtonLink></div>
            <div className="flex items-center justify-center border-t border-[#c7e3e5] p-8 lg:border-l lg:border-t-0"><div className="grid w-full max-w-xs grid-cols-2 gap-3">{[[BarChart3, "Analytics"], [ClipboardCheck, "Inspections"], [Users, "Organisations"], [MapPin, "GIS layers"]].map(([Icon, label]) => { const IconComponent = Icon as typeof BarChart3; return <div key={String(label)} className="flex flex-col items-center gap-2 rounded-lg border border-[#c7e3e5] bg-white/60 px-3 py-5 text-center"><IconComponent className="h-5 w-5 text-teal" /><span className="text-xs font-bold text-navy">{String(label)}</span></div>; })}</div></div>
          </div>
        </div>
      </section>

      <section className="bg-white/80 py-16 sm:py-24">
        <div className="container-shell grid items-center gap-12 lg:grid-cols-2">
          <div><SectionLabel>SmartDrain mobile</SectionLabel><h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.04em] text-navy sm:text-4xl">Report from the field.<br />Even when connection is uncertain.</h2><p className="mt-5 max-w-md text-base leading-7 text-slate">The Android and iOS app supports camera capture, GPS location, offline drafts and queued synchronisation for community members and authorised field inspectors.</p><div className="mt-7 flex flex-wrap gap-3"><span className="inline-flex items-center gap-2 rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy"><Smartphone className="h-4 w-4 text-teal" />Android</span><span className="inline-flex items-center gap-2 rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy"><Smartphone className="h-4 w-4 text-teal" />iOS</span><span className="inline-flex items-center gap-2 rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy"><CheckCircle2 className="h-4 w-4 text-teal" />Offline drafts</span></div></div>
          <div className="flex justify-center lg:justify-end">
            <div className="phone-mockup animate-soft-float relative w-[270px] rounded-[30px] border-[7px] border-navy bg-off-white p-4 shadow-2xl" role="img" aria-label="SmartDrain mobile app mockup">
              <div className="mx-auto mb-5 h-2 w-16 rounded-full bg-navy" />
              <div className="glass-panel-dark rounded-xl p-4 text-white">
                <div className="text-[10px] uppercase tracking-[0.16em] text-aqua">SmartDrain</div>
                <div className="mt-2 font-display text-lg font-bold">Hello, neighbour.</div>
                <p className="mt-2 text-xs leading-5 text-white/60">Help make drainage problems visible and actionable.</p>
              </div>
              <div className="glass-elevated mt-4 rounded-lg p-4 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-bold text-navy"><Camera className="h-4 w-4 text-teal" />Report a problem</div>
                <div className="mt-4 h-2 w-4/5 rounded bg-light-grey" />
                <div className="mt-2 h-2 w-3/5 rounded bg-light-grey" />
                <div className="mt-5 rounded-md bg-teal py-2.5 text-center text-xs font-bold text-white">Start a report</div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-semibold text-slate"><span className="animate-status-pulse h-1.5 w-1.5 rounded-full bg-amber" />Draft saved on this device</div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-light-grey bg-off-white/80 py-12"><div className="container-shell flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display text-2xl font-extrabold tracking-tight text-navy">See a drainage problem?</h2><p className="mt-2 text-sm text-slate">Your observation can help start a better-informed response.</p></div><ButtonLink href="/report" arrow className="self-start sm:self-auto">Report a Problem</ButtonLink></div></section>
      </div>
    </PublicLayout>
  );
}
