import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicLayout } from "./public-layout";
import { ButtonLink, PageHero, SectionLabel } from "./ui";
import { TopographicField } from "./living-city";

export type InfoSection = { title: string; body: string; bullets?: string[] };
export type InfoCard = { title: string; text: string; href?: string };

export function InfoPage({ eyebrow, title, description, sections, cards = [], cta = { label: "Report a problem", href: "/report" }, children }: { eyebrow: string; title: string; description: string; sections: InfoSection[]; cards?: InfoCard[]; cta?: { label: string; href: string }; children?: ReactNode }) {
  return (
    <PublicLayout>
      <div className="info-page">
        <PageHero eyebrow={eyebrow} title={title} description={description}>{children}</PageHero>
        <div className="info-sections">
          {sections.map((section, index) => (
            <section key={section.title} className="info-section">
              <div className="container-shell info-section__inner">
                <div>
                  <div className="info-section__number">{String(index + 1).padStart(2, "0")} / SMARTDRAIN</div>
                  <h2 className="font-display font-extrabold tracking-[-0.04em] text-navy">{section.title}</h2>
                </div>
                <div>
                  <p className="info-section__body">{section.body}</p>
                  {section.bullets ? <ul className="info-section__bullets">{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul> : null}
                </div>
              </div>
            </section>
          ))}
        </div>
        {cards.length ? (
          <section className="info-cards py-14 sm:py-20">
            <div className="container-shell">
              <SectionLabel>Field notes & capabilities</SectionLabel>
              <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((card, index) => (
                  <article key={card.title} className="info-card">
                    <div className="mb-4 font-mono text-[10px] font-bold tracking-[0.14em] text-teal">NOTE / {String(index + 1).padStart(2, "0")}</div>
                    <h3 className="font-display font-bold leading-7">{card.title}</h3>
                    <p className="mt-3">{card.text}</p>
                    {card.href ? <Link href={card.href}>Continue reading <ArrowRight className="h-3.5 w-3.5" /></Link> : null}
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        <section className="info-cta py-12 sm:py-16">
          <TopographicField dark />
          <div className="container-shell info-cta__inner flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="section-kicker text-aqua">The next observation</div>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.04em] sm:text-3xl">Make the next observation count.</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">Every report becomes a visible, locatable and actionable record—without losing the difference between observation and assessment.</p>
            </div>
            <ButtonLink href={cta.href} variant="amber" arrow className="shrink-0">{cta.label}</ButtonLink>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
