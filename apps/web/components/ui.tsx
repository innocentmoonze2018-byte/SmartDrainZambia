import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Inbox } from "lucide-react";
import { formatStatus } from "@/lib/constants";
import { TopographicField } from "./living-city";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const buttonVariants = {
  primary: "bg-teal text-white hover:bg-[#066b77]",
  secondary: "border border-light-grey bg-white text-navy hover:border-teal hover:text-teal",
  dark: "bg-navy text-white hover:bg-[#1d3b4d]",
  amber: "bg-amber text-navy hover:bg-[#e88d25]",
  ghost: "bg-transparent text-navy hover:bg-off-white",
  aqua: "bg-aqua text-navy hover:bg-white",
  "outline-light": "border border-white/30 bg-transparent text-white hover:border-aqua hover:bg-white/10",
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className,
  arrow = false,
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof buttonVariants;
  className?: string;
  arrow?: boolean;
}) {
  return (
    <Link href={href} className={cn("button-link inline-flex min-h-11 max-w-full items-center justify-center gap-2 px-5 py-3 text-left text-sm font-bold transition-colors", buttonVariants[variant], className)}>
      {children}
      {arrow ? <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
    </Link>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: string }) {
  const tones: Record<string, string> = {
    slate: "bg-[#edf1f3] text-slate",
    teal: "bg-[#e3f3f3] text-[#066b77]",
    aqua: "bg-[#e6f8f8] text-[#087e8b]",
    amber: "bg-[#fff3e3] text-[#9a5a0b]",
    green: "bg-[#e8f5ed] text-[#237a4b]",
    red: "bg-[#fff0ee] text-[#a43b32]",
    navy: "bg-navy text-white",
  };
  return <span className={cn("inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-left text-[11px] font-bold leading-tight", tones[tone] ?? tones.slate)}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const tones: Record<string, string> = {
    submitted: "slate",
    under_review: "aqua",
    verified: "teal",
    inspection_assigned: "amber",
    inspected: "aqua",
    maintenance_recommended: "amber",
    action_in_progress: "amber",
    resolution_review: "aqua",
    resolved: "green",
    more_information_required: "amber",
    rejected: "red",
    duplicate: "slate",
  };
  return <Badge tone={tones[status] ?? "slate"}><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />{formatStatus(status)}</Badge>;
}

export function SectionLabel({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <div className={cn("section-label mb-4 flex min-w-0 flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em]", light ? "text-aqua" : "text-teal")}><span className="h-px w-6 shrink-0 bg-current" />{children}</div>;
}

export function EmptyState({ title = "No records yet", description = "New database records will appear here.", action }: { title?: string; description?: string; action?: ReactNode }) {
  return (
    <div className="empty-state flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-light-grey bg-off-white text-slate"><Inbox className="h-5 w-5" /></div>
      <h3 className="font-display text-base font-bold text-navy">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function PageHero({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) {
  return (
    <section className="page-hero">
      <TopographicField dark />
      <div className="container-shell page-hero__inner">
        <SectionLabel light>{eyebrow}</SectionLabel>
        <div className="grid gap-8 lg:grid-cols-[1.3fr_.7fr] lg:items-end">
          <div className="min-w-0">
            <h1 className="font-display font-extrabold tracking-[-0.045em]">{title}</h1>
            <p className="mt-5 text-base leading-7 sm:text-lg">{description}</p>
          </div>
          {children ? <div className="page-hero__aside lg:justify-self-end">{children}</div> : null}
        </div>
      </div>
    </section>
  );
}
