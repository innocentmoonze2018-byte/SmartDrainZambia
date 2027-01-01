"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Logo } from "./logo";
import { cn } from "./ui";

const navigation = [
  { href: "/about", label: "About" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/map", label: "Drainage map" },
  { href: "/insights", label: "Insights" },
  { href: "/resources", label: "Resources" },
  { href: "/partnerships", label: "Partnerships" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <div className="site-utility bg-navy text-white">
        <div className="container-shell flex min-h-8 flex-col gap-1 py-2 text-[10px] font-medium leading-4 tracking-wide sm:h-8 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-0">
          <span className="flex min-w-0 items-center gap-2 text-white/70">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-aqua" />
            <span className="min-w-0"><strong className="font-bold text-aqua">The Living City</strong><span className="mx-2 text-white/30">/</span>Lusaka District pilot · Zambia</span>
          </span>
          <Link href="/track" className="shrink-0 text-white/70 transition-colors hover:text-aqua">Track a report <span className="ml-1" aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <header className="site-header glass-panel-dark relative z-50 text-white">
        <div className="container-shell site-header__inner flex h-[78px] items-center justify-between gap-3 sm:gap-6">
          <Logo light />
          <nav className="hidden min-w-0 items-center gap-5 xl:flex" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={cn("site-nav-link relative py-3 text-[12px] font-semibold transition-colors hover:text-aqua", pathname === item.href ? "text-aqua" : "text-white/75")}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden shrink-0 items-center gap-3 sm:flex">
            <Link href="/login" className="px-2 text-[12px] font-semibold text-white/75 transition-colors hover:text-aqua">Login</Link>
            <Link href="/report" className="button-link inline-flex min-h-11 items-center gap-2 bg-teal px-4 py-2.5 text-left text-[12px] font-bold text-white transition-colors hover:bg-[#066b77]">
              Report a problem <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
          <button type="button" onClick={() => setOpen(!open)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/20 text-white xl:hidden" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="mobile-navigation">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open ? (
          <nav id="mobile-navigation" className="glass-panel-dark max-h-[calc(100vh-78px)] overflow-y-auto border-t border-white/10 px-5 pb-6 pt-3 xl:hidden" aria-label="Mobile navigation">
            <div className="mx-auto flex max-w-lg flex-col">
              {navigation.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={pathname === item.href ? "page" : undefined} className="border-b border-white/10 py-3.5 text-sm font-semibold text-white/85 aria-[current=page]:text-aqua">{item.label}</Link>)}
              <Link href="/track" onClick={() => setOpen(false)} className="border-b border-white/10 py-3.5 text-sm font-semibold text-white/85">Track a report</Link>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Link href="/login" onClick={() => setOpen(false)} className="min-w-0 break-words rounded-md border border-white/25 px-4 py-3 text-center text-sm font-bold">Login</Link>
                <Link href="/report" onClick={() => setOpen(false)} className="min-w-0 break-words rounded-md bg-teal px-4 py-3 text-center text-sm font-bold">Report a problem</Link>
              </div>
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}
