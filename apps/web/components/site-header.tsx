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
      <div className="bg-navy text-white">
        <div className="container-shell flex h-8 items-center justify-between text-[11px] font-medium tracking-wide">
          <span className="flex items-center gap-2 text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-aqua" />Lusaka District pilot · Zambia</span>
          <Link href="/track" className="text-white/75 transition-colors hover:text-aqua">Track a report <span className="ml-1">↗</span></Link>
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-navy text-white shadow-sm">
        <div className="container-shell flex h-[74px] items-center justify-between gap-6">
          <Logo light />
          <nav className="hidden items-center gap-6 xl:flex" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className={cn("text-[13px] font-semibold transition-colors hover:text-aqua", pathname === item.href ? "text-aqua" : "text-white/80")}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-3 sm:flex">
            <Link href="/login" className="px-2 text-[13px] font-semibold text-white/80 transition-colors hover:text-aqua">Login</Link>
            <Link href="/report" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-teal px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#066b77]">
              Report a problem <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <button type="button" onClick={() => setOpen(!open)} className="flex h-10 w-10 items-center justify-center rounded-md border border-white/20 text-white sm:hidden" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open ? (
          <nav className="border-t border-white/10 bg-navy px-5 pb-6 pt-3 sm:hidden" aria-label="Mobile navigation">
            <div className="mx-auto flex max-w-lg flex-col">
              {navigation.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="border-b border-white/10 py-3.5 text-sm font-semibold text-white/85">{item.label}</Link>)}
              <Link href="/track" onClick={() => setOpen(false)} className="border-b border-white/10 py-3.5 text-sm font-semibold text-white/85">Track a report</Link>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Link href="/login" onClick={() => setOpen(false)} className="rounded-md border border-white/25 px-4 py-3 text-center text-sm font-bold">Login</Link>
                <Link href="/report" onClick={() => setOpen(false)} className="rounded-md bg-teal px-4 py-3 text-center text-sm font-bold">Report a problem</Link>
              </div>
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}
