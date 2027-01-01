"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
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
import { LogoutButton } from "./logout-button";
import { canAccessDashboardModule, type DashboardMembership } from "@/lib/dashboard-access";
import { cn } from "./ui";

type NavigationItem = { href: string; label: string; icon: LucideIcon };
type NavigationGroup = { label: string; items: NavigationItem[] };

const navigationGroups: NavigationGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/incidents", label: "Incident management", icon: ClipboardList },
      { href: "/dashboard/map", label: "GIS map", icon: Map },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/dashboard/assets", label: "Drainage assets", icon: Database },
      { href: "/dashboard/inspections", label: "Inspections", icon: ShieldCheck },
      { href: "/dashboard/maintenance", label: "Maintenance", icon: Wrench },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/dashboard/analytics", label: "Analytics & reports", icon: BarChart3 },
      { href: "/dashboard/history", label: "Status history", icon: ClipboardList },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/dashboard/users", label: "User management", icon: Users },
      { href: "/dashboard/organisations", label: "Organisations", icon: Building2 },
      { href: "/dashboard/data", label: "Data management", icon: Database },
      { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
      { href: "/dashboard/audit", label: "Audit logs", icon: ShieldCheck },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/dashboard/settings", label: "Settings", icon: Settings }],
  },
];

export function DashboardShell({ children, email, role, memberships = [] }: { children: ReactNode; email: string; role?: string; memberships?: DashboardMembership[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const visibleGroups = navigationGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      const moduleName = item.href === "/dashboard" ? "overview" : item.href.split("/").pop() ?? "";
      return canAccessDashboardModule(moduleName, role, memberships);
    }),
  })).filter((group) => group.items.length > 0);
  const activeItem = navigationGroups.flatMap((group) => group.items).find((item) => item.href === pathname);

  return (
    <div className="min-h-screen bg-off-white">
      <a href="#dashboard-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-navy focus:shadow-lg">Skip to dashboard content</a>
      <aside className={cn("dashboard-sidebar glass-panel-dark fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")} aria-label="Dashboard sidebar">
        <div className="flex h-[74px] min-w-0 items-center gap-3 border-b border-white/10 px-5">
          <LogoMark className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-lg font-extrabold tracking-tight">SmartDrain</div>
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-aqua">Operations workspace</div>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center text-white/70 lg:hidden" aria-label="Close dashboard navigation"><X className="h-5 w-5" /></button>
        </div>
        <nav className="dashboard-scroll flex-1 overflow-y-auto px-3 py-5" aria-label="Dashboard navigation">
          {visibleGroups.map((group) => (
            <div key={group.label} className="mb-5">
              <div className="px-3 pb-2 text-[9px] font-extrabold uppercase tracking-[0.18em] text-white/40">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={cn("mb-1 flex min-w-0 items-center gap-3 rounded-md px-3 py-3 text-[13px] font-semibold transition-colors", active ? "bg-teal text-white" : "text-white/65 hover:bg-white/10 hover:text-white")}>
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1">{item.label}</span>
                    {active ? <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0" /> : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <Link href="/" className="text-xs font-semibold text-white/60 hover:text-aqua">← Public website</Link>
          <div className="mt-4 break-all text-[11px] leading-4 text-white/65" title={email}>{email}</div>
          <LogoutButton />
        </div>
      </aside>
      {open ? <button type="button" className="fixed inset-0 z-40 bg-navy/50 lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation overlay" /> : null}
      <div className="lg:pl-[264px]">
        <header className="glass-panel sticky top-0 z-30 flex h-[74px] items-center justify-between gap-3 border-b border-light-grey px-4 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-light-grey text-navy lg:hidden" aria-label="Open dashboard navigation" aria-expanded={open}><Menu className="h-5 w-5" /></button>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-teal">SmartDrain Zambia</div>
              <div className="mt-1 truncate text-sm font-bold text-navy">{activeItem?.label ?? "Engineering & operations"}</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden shrink-0 items-center gap-2 rounded-full bg-[#e8f5ed] px-3 py-1.5 text-[11px] font-bold text-[#237a4b] sm:flex"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3b9c69]" />Authorised workspace</span>
            <Link href="/dashboard/notifications" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-light-grey text-slate hover:text-teal" aria-label="Notifications"><Bell className="h-4 w-4" /></Link>
          </div>
        </header>
        <main id="dashboard-main" className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
