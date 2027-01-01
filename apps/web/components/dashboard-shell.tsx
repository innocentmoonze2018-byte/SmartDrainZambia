"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  ClipboardList,
  Database,
  LayoutDashboard,
  Map,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { LogoMark } from "./logo";
import { cn } from "./ui";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/incidents", label: "Incident management", icon: ClipboardList },
  { href: "/dashboard/map", label: "GIS map", icon: Map },
  { href: "/dashboard/assets", label: "Drainage assets", icon: Database },
  { href: "/dashboard/inspections", label: "Inspections", icon: ShieldCheck },
  { href: "/dashboard/maintenance", label: "Maintenance", icon: Wrench },
  { href: "/dashboard/users", label: "User management", icon: Users },
  { href: "/dashboard/organisations", label: "Organisations", icon: Building2 },
  { href: "/dashboard/analytics", label: "Analytics & reports", icon: BarChart3 },
  { href: "/dashboard/data", label: "Data management", icon: Database },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/audit", label: "Audit logs", icon: ShieldCheck },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({ children, email }: { children: ReactNode; email: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-off-white">
      <aside className={cn("glass-panel-dark fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-[74px] min-w-0 items-center gap-3 border-b border-white/10 px-5">
          <LogoMark className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-lg font-extrabold tracking-tight">SmartDrain</div>
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-aqua">Operations workspace</div>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="ml-auto shrink-0 text-white/70 lg:hidden" aria-label="Close dashboard navigation"><X className="h-5 w-5" /></button>
        </div>
        <nav className="dashboard-scroll flex-1 overflow-y-auto px-3 py-5" aria-label="Dashboard navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={cn("mb-1 flex min-w-0 items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-semibold transition-colors", active ? "bg-teal text-white" : "text-white/65 hover:bg-white/10 hover:text-white")}><Icon className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1">{item.label}</span>{active ? <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0" /> : null}</Link>;
          })}
        </nav>
        <div className="border-t border-white/10 p-4"><Link href="/" className="text-xs font-semibold text-white/60 hover:text-aqua">← Public website</Link><div className="mt-4 break-all text-[11px] leading-4 text-white/65" title={email}>{email}</div></div>
      </aside>
      {open ? <button type="button" className="fixed inset-0 z-40 bg-navy/50 lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation overlay" /> : null}
      <div className="lg:pl-[264px]">
        <header className="glass-panel sticky top-0 z-30 flex h-[74px] items-center justify-between gap-3 border-b border-light-grey px-5 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-light-grey text-navy lg:hidden" aria-label="Open dashboard navigation"><Menu className="h-5 w-5" /></button>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-teal">SmartDrain Zambia</div>
              <div className="mt-1 truncate text-sm font-bold text-navy">Engineering & operations</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden shrink-0 items-center gap-2 rounded-full bg-[#e8f5ed] px-3 py-1.5 text-[11px] font-bold text-[#237a4b] sm:flex"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3b9c69]" />Authorised workspace</span>
            <Link href="/dashboard/notifications" className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-light-grey text-slate hover:text-teal" aria-label="Notifications"><Bell className="h-4 w-4" /></Link>
          </div>
        </header>
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
