import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "./ui";

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="section-kicker">{eyebrow}</div>
        <h1 className="mt-2 break-words font-display text-3xl font-extrabold leading-tight tracking-[-0.035em] text-navy sm:text-4xl">{title}</h1>
        {description ? <p className="mt-3 max-w-2xl text-sm leading-6 text-slate">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("surface-card rounded-xl", className)}>
      {title ? (
        <div className="flex flex-col gap-3 border-b border-light-grey px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-navy">{title}</h2>
            {description ? <p className="mt-1 text-xs leading-5 text-slate">{description}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const metricTones = {
  teal: "bg-[#e3f3f3] text-teal",
  amber: "bg-[#fff3e3] text-[#9a5a0b]",
  green: "bg-[#e8f5ed] text-[#237a4b]",
  navy: "bg-off-white text-navy",
  red: "bg-[#fff0ee] text-[#a43b32]",
} as const;

export function MetricCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = "teal",
}: {
  label: string;
  value: ReactNode;
  helper?: string;
  icon: LucideIcon;
  tone?: keyof typeof metricTones;
}) {
  return (
    <div className="metric-card surface-card rounded-xl p-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <span className="min-w-0 text-xs font-semibold leading-5 text-slate">{label}</span>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", metricTones[tone])}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-4 font-display text-3xl font-extrabold tabular-nums tracking-tight text-navy">{value}</div>
      {helper ? <p className="mt-1 text-[11px] leading-4 text-slate">{helper}</p> : null}
    </div>
  );
}

export function FilterGroup({ children, label }: { children: ReactNode; label: string }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      {children}
    </fieldset>
  );
}
