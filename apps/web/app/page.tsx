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
import { LivingCityAtlas, NetworkStudy, TopographicField } from "@/components/living-city";
import { FloodHeroBackground } from "@/components/flood-hero-background";

const journey = [
  {
    number: "01",
    label: "Observe",
    title: "Report what you see",
    text: "Describe the drainage problem and add photographs when it is safe to do so.",
    icon: Camera,
  },
  {
    number: "02",
    label: "Locate",
    title: "Give the problem a place",
    text: "Capture a GPS position or select the exact spot on the interactive map.",
    icon: MapPin,
  },
  {
    number: "03",
    label: "Follow",
    title: "Keep the story moving",
    text: "Use your private reference as authorised reviewers assess and act on the report.",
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
      <div className="living-home">
        <section className="living-hero">
          <FloodHeroBackground />
          <TopographicField dark />
          <div className="container-shell living-hero__grid">
            <div className="living-hero__copy">
              <div className="hero-eyebrow">
                <span />
                <span>The Living City</span>
                <span className="hero-eyebrow__pilot">Lusaka District pilot</span>
              </div>
              <h1>Every Drop Has a Path.<br /><span>Every City Has a Story.</span></h1>
              <p className="living-hero__support">Connecting communities, drainage infrastructure and engineering intelligence to build more resilient cities.</p>
              <div className="living-hero__actions">
                <ButtonLink href="/map" variant="aqua" arrow className="px-6">Explore the Network</ButtonLink>
                <ButtonLink href="/report" variant="amber" className="px-6">Report an Observation</ButtonLink>
              </div>
              <div className="living-hero__meta">
                <span>15.3875° S / 28.2891° E</span>
                <span>Geospatial by design</span>
                <span>Community led</span>
              </div>
            </div>
            <LivingCityAtlas />
          </div>
          <div className="container-shell living-hero__foot">
            <span><strong>Scroll to explore</strong> · infrastructure, made legible</span>
            <span>Observation → verification → inspection → resolution</span>
          </div>
        </section>

        <section className="border-b border-light-grey bg-white py-16 sm:py-24">
          <div className="container-shell grid gap-12 lg:grid-cols-[.9fr_1.1fr] lg:gap-20">
            <div>
              <SectionLabel>The living city</SectionLabel>
              <h2 className="max-w-lg font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.055em] text-navy sm:text-5xl">Infrastructure is more than a network. It is a shared record.</h2>
            </div>
            <div className="lg:pt-10">
              <p className="max-w-2xl text-base leading-8 text-slate">SmartDrain connects the moment a problem is seen with the systems that can understand and respond to it. Every observation keeps its location, provenance and review state attached.</p>
              <div className="mt-8 grid gap-5 sm:grid-cols-3">
                {[
                  [ShieldCheck, "Evidence-led", "Review before verification"],
                  [MapPin, "Geospatial by design", "Locations with context"],
                  [Users, "Public participation", "Accessible to every resident"],
                ].map(([Icon, title, text]) => {
                  const IconComponent = Icon as typeof ShieldCheck;
                  return <div key={String(title)} className="border-t border-light-grey pt-4"><IconComponent className="h-5 w-5 text-teal" /><div className="mt-4 text-sm font-bold text-navy">{String(title)}</div><div className="mt-1 text-xs leading-5 text-slate">{String(text)}</div></div>;
                })}
              </div>
              <ButtonLink href="/about" variant="ghost" className="mt-8 px-0 hover:bg-transparent hover:text-teal" arrow>Why SmartDrain exists</ButtonLink>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-navy py-16 text-white sm:py-24">
          <TopographicField dark />
          <div className="container-shell relative z-10">
            <div className="grid gap-10 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:gap-16">
              <div>
                <SectionLabel light>Lusaka / spatial intelligence</SectionLabel>
                <h2 className="max-w-md font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.055em] sm:text-5xl">See the city as a connected system.</h2>
                <p className="mt-6 max-w-md text-base leading-8 text-white/70">A drainage network is also a story of roads, neighborhoods, rainfall and human observation. SmartDrain brings those layers into one legible workspace.</p>
                <div className="mt-8 space-y-4">
                  {["Community observations with location context", "Approved public layers with verification labels", "Engineering records kept distinct from public data"].map((item) => <div key={item} className="flex items-start gap-3 text-sm leading-6 text-white/80"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-aqua" />{item}</div>)}
                </div>
                <ButtonLink href="/map" variant="outline-light" className="mt-9" arrow>Open the living map</ButtonLink>
              </div>
              <div>
                <NetworkStudy className="rounded-sm border border-white/15 bg-white/[.03] p-3 sm:p-6" />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[10px] uppercase tracking-[0.14em] text-white/50"><span>Illustrative network language</span><span>Not live asset data</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-off-white py-16 sm:py-24">
          <div className="container-shell">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div><SectionLabel>From observation to action</SectionLabel><h2 className="max-w-2xl font-display text-4xl font-extrabold tracking-[-0.055em] text-navy sm:text-5xl">A clear path from problem to progress.</h2></div>
              <p className="max-w-sm text-sm leading-6 text-slate">One shared record, with a controlled review process and an auditable history.</p>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {journey.map((step) => {
                const Icon = step.icon;
                return <article key={step.number} className="relative border-t border-light-grey pt-5"><div className="flex items-center justify-between"><span className="font-mono text-xs font-bold tracking-[0.14em] text-teal">{step.number} / {step.label}</span><Icon className="h-5 w-5 text-teal" /></div><h3 className="mt-10 font-display text-2xl font-bold tracking-[-0.035em] text-navy">{step.title}</h3><p className="mt-3 max-w-xs text-sm leading-6 text-slate">{step.text}</p></article>;
              })}
            </div>
            <div className="mt-12 flex flex-col gap-4 border-t border-light-grey pt-7 sm:flex-row sm:items-center sm:justify-between"><p className="flex items-center gap-2 text-sm text-slate"><CheckCircle2 className="h-4 w-4 text-teal" />No automatic verification. No incident closes without review.</p><ButtonLink href="/how-it-works" variant="dark" arrow>See the workflow</ButtonLink></div>
          </div>
        </section>

        <section className="border-y border-light-grey bg-white py-16 sm:py-24">
          <div className="container-shell">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><SectionLabel>Interactive drainage map</SectionLabel><h2 className="font-display text-4xl font-extrabold tracking-[-0.055em] text-navy sm:text-5xl">The network, in context.</h2></div><ButtonLink href="/map" variant="secondary" arrow>Explore the full map</ButtonLink></div>
            <MapPreview />
            <p className="mt-4 max-w-3xl text-[11px] leading-5 text-slate">Base maps use Google Maps when configured, with OpenStreetMap/MapLibre fallback. Public markers show administrator-approved observations only; private reporter information is never included.</p>
          </div>
        </section>

        <section className="bg-off-white py-16 sm:py-24">
          <div className="container-shell">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><SectionLabel>Research & insights</SectionLabel><h2 className="font-display text-4xl font-extrabold tracking-[-0.055em] text-navy sm:text-5xl">Better decisions start with better evidence.</h2></div><Link href="/insights" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-teal hover:text-navy">View all insights <ArrowRight className="h-4 w-4" /></Link></div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {insights.map((item, index) => <Link key={item.title} href={item.href} className="group flex flex-col border-t-2 border-light-grey pt-5 transition-colors hover:border-teal"><div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-[0.17em] text-teal"><span>{item.tag}</span><span className="font-mono text-slate">/{String(index + 1).padStart(2, "0")}</span></div><h3 className="mt-5 font-display text-xl font-bold leading-7 text-navy group-hover:text-teal">{item.title}</h3><p className="mt-3 text-sm leading-6 text-slate">{item.text}</p><span className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-navy">Read the field note <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span></Link>)}
            </div>
          </div>
        </section>

        <section className="bg-white py-16 sm:py-24">
          <div className="container-shell">
            <div className="grid overflow-hidden rounded-xl border border-light-grey bg-off-white lg:grid-cols-[1fr_.8fr]">
              <div className="p-8 sm:p-12"><SectionLabel>Partnerships</SectionLabel><h2 className="max-w-lg font-display text-3xl font-extrabold leading-tight tracking-[-0.04em] text-navy sm:text-4xl">Built for councils, engineers, researchers and development partners.</h2><p className="mt-5 max-w-lg text-sm leading-7 text-slate">SmartDrain provides a shared platform for public participation, field inspection, maintenance tracking and evidence-based infrastructure planning.</p><ButtonLink href="/partnerships" variant="dark" className="mt-7" arrow>Become a partner</ButtonLink></div>
              <div className="flex items-center justify-center border-t border-light-grey p-8 lg:border-l lg:border-t-0"><div className="grid w-full max-w-xs grid-cols-2 gap-3">{[[BarChart3, "Analytics"], [ClipboardCheck, "Inspections"], [Users, "Organisations"], [MapPin, "GIS layers"]].map(([Icon, label]) => { const IconComponent = Icon as typeof BarChart3; return <div key={String(label)} className="flex flex-col items-center gap-2 rounded-md border border-light-grey bg-white px-3 py-5 text-center"><IconComponent className="h-5 w-5 text-teal" /><span className="text-xs font-bold text-navy">{String(label)}</span></div>; })}</div></div>
            </div>
          </div>
        </section>

        <section className="bg-navy py-16 text-white sm:py-24">
          <div className="container-shell grid items-center gap-12 lg:grid-cols-2">
            <div><SectionLabel light>SmartDrain in the field</SectionLabel><h2 className="font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.055em] sm:text-5xl">Report from the field.<br /><span className="text-aqua">Even when connection is uncertain.</span></h2><p className="mt-5 max-w-md text-base leading-7 text-white/70">The Android and iOS app supports camera capture, GPS location, offline drafts and queued synchronisation for community members and authorised field inspectors.</p><div className="mt-7 flex flex-wrap gap-3">{[[Smartphone, "Android"], [Smartphone, "iOS"], [CheckCircle2, "Offline drafts"]].map(([Icon, label]) => { const IconComponent = Icon as typeof Smartphone; return <span key={String(label)} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/20 px-3 py-2 text-xs font-bold text-white/85"><IconComponent className="h-4 w-4 text-aqua" />{String(label)}</span>; })}</div></div>
            <div className="relative mx-auto w-full max-w-md rounded-xl border border-white/15 bg-white/[.06] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4"><div><div className="section-kicker text-aqua">Field readiness</div><div className="mt-2 font-display text-2xl font-bold">A report that can wait for the network.</div></div><Waves className="h-6 w-6 text-aqua" /></div>
              <div className="mt-8 space-y-4">{["Camera capture and GPS location", "Draft saved on this device", "Queued synchronisation when connected"].map((item) => <div key={item} className="flex items-center gap-3 border-t border-white/15 pt-4 text-sm text-white/75"><CheckCircle2 className="h-4 w-4 text-aqua" />{item}</div>)}</div>
            </div>
          </div>
        </section>

        <section className="border-t border-light-grey bg-off-white py-12"><div className="container-shell flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"><div><div className="section-kicker">Your observation matters</div><h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.045em] text-navy">See a drainage problem?</h2><p className="mt-2 text-sm text-slate">Your observation can help start a better-informed response.</p></div><ButtonLink href="/report" arrow className="self-start sm:self-auto">Report an Observation</ButtonLink></div></section>
      </div>
    </PublicLayout>
  );
}
