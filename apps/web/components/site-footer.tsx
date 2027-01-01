import Link from "next/link";
import { Logo } from "./logo";
import { TopographicField } from "./living-city";

const groups = [
  {
    title: "Platform",
    links: [
      ["How it works", "/how-it-works"],
      ["Drainage map", "/map"],
      ["Report a problem", "/report"],
      ["Track a report", "/track"],
      ["Research & insights", "/insights"],
    ],
  },
  {
    title: "Organisation",
    links: [
      ["About SmartDrain", "/about"],
      ["Partnerships", "/partnerships"],
      ["Resources", "/resources"],
      ["Contact", "/contact"],
      ["Login", "/login"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy policy", "/privacy"],
      ["Terms of use", "/terms"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer text-white">
      <TopographicField dark />
      <div className="container-shell site-footer__inner py-14 sm:py-16">
        <div className="grid gap-10 border-b border-white/15 pb-10 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
          <div>
            <Logo light />
            <p className="site-footer__statement mt-8 max-w-xl">The living city starts with <span>a visible path.</span></p>
            <p className="mt-5 max-w-md text-sm leading-6 text-white/70">Independent infrastructure intelligence for Lusaka District and communities across Zambia.</p>
          </div>
          <div className="lg:justify-self-end">
            <div className="site-footer__meta">LUSA / PILOT GEOGRAPHY</div>
            <div className="mt-3 font-mono text-xs leading-6 text-white/75">15.3875° S · 28.2891° E<br />Community evidence · engineering context</div>
          </div>
        </div>
        <div className="grid gap-12 border-b border-white/15 py-10 md:grid-cols-[1.2fr_2fr]">
          <div>
            <p className="max-w-xs text-sm leading-6 text-white/65">Smarter Drainage. Safer Communities. Resilient Cities.</p>
            <p className="mt-5 max-w-xs text-xs leading-5 text-white/60">A shared platform for observation, verification, inspection and maintenance.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {groups.map((group) => (
              <div key={group.title} className="min-w-0">
                <h2 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-aqua">{group.title}</h2>
                <ul className="mt-5 space-y-3">
                  {group.links.map(([label, href]) => <li key={href}><Link href={href} className="break-words text-[13px] leading-5 text-white/65 transition-colors hover:text-white">{label}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 pt-6 text-[11px] leading-5 text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SmartDrain Zambia. Built for evidence-based infrastructure management.</p>
          <p>Base maps: <a href="https://www.google.com/maps" target="_blank" rel="noreferrer" className="underline hover:text-white">Google Maps</a> or <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-white">OpenStreetMap contributors</a></p>
        </div>
      </div>
    </footer>
  );
}
