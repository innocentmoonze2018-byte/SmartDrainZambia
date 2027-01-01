"use client";

import { useEffect, useMemo, useState } from "react";
import { CategoryChart, MonthlyChart, DistributionChart, type ChartDatum } from "./dashboard-charts";
import { EmptyState, StatusBadge } from "./ui";

type Row = Record<string, unknown>;

const preferredColumns: Record<string, string[]> = {
  assets: ["asset_code", "name", "asset_type", "verification_status", "confidence_level", "created_at"],
  inspections: ["report_id", "status", "due_date", "scheduled_for", "completed_at", "created_at"],
  maintenance: ["title", "status", "priority", "due_date", "completed_at", "created_at"],
  users: ["full_name", "role", "phone", "created_at"],
  organisations: ["name", "slug", "organisation_type", "contact_email", "created_at"],
  data: ["name", "source_type", "provider", "verification_status", "attribution", "created_at"],
  notifications: ["title", "notification_type", "read_at", "created_at"],
  audit: ["action", "entity_type", "entity_id", "actor_id", "created_at"],
};

export function DashboardResource({ resource, title, description }: { resource: string; title: string; description: string }) {
  const [data, setData] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/dashboard/${resource}`, { cache: "no-store" }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to load this module.");
      setData(body);
    }).catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Unable to load this module.")).finally(() => setLoading(false));
  }, [resource]);

  const rows = useMemo(() => Array.isArray(data.rows) ? data.rows as Row[] : [], [data]);
  const columns = preferredColumns[resource] ?? (rows[0] ? Object.keys(rows[0]).slice(0, 7) : []);

  if (resource === "analytics") return <Analytics data={data} loading={loading} error={error} />;
  if (resource === "settings") return <SettingsPanel data={data} loading={loading} error={error} />;

  return <div><div><div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal">Operations workspace</div><h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate">{description}</p></div>{error ? <div role="alert" className="mt-5 rounded-md border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}<div className="mt-7 overflow-hidden rounded-lg border border-light-grey bg-white">{loading ? <div className="p-12 text-center text-sm text-slate">Loading records…</div> : rows.length === 0 ? <EmptyState title="No records yet" description="This module uses real database records. New authorised records will appear here automatically." /> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-off-white text-[11px] uppercase tracking-wide text-slate"><tr>{columns.map((column) => <th key={column} className="px-5 py-3">{column.replaceAll("_", " ")}</th>)}</tr></thead><tbody className="divide-y divide-light-grey">{rows.map((row, rowIndex) => <tr key={String(row.id ?? rowIndex)}>{columns.map((column) => <td key={column} className="max-w-[280px] px-5 py-4 align-top"><Cell value={row[column]} /></td>)}</tr>)}</tbody></table></div>}</div><p className="mt-4 text-[11px] leading-5 text-slate">Records are returned through the authenticated Supabase client and constrained by Row Level Security.</p></div>;
}

function Cell({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === "") return <span className="text-slate">—</span>;
  if (typeof value === "string" && ["submitted", "under_review", "verified", "inspection_assigned", "inspected", "maintenance_recommended", "action_in_progress", "resolution_review", "resolved", "more_information_required", "rejected", "duplicate"].includes(value)) return <StatusBadge status={value} />;
  if (Array.isArray(value)) return <span className="break-words text-xs">{value.join(", ") || "—"}</span>;
  if (typeof value === "object") return <span className="text-xs text-slate">GeoJSON / structured value</span>;
  if (typeof value === "boolean") return <span>{value ? "Yes" : "No"}</span>;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return <span className="text-xs text-slate">{new Date(value).toLocaleString()}</span>;
  return <span className="break-words text-xs text-navy">{String(value)}</span>;
}

function Analytics({ data, loading, error }: { data: Record<string, unknown>; loading: boolean; error: string }) {
  const reports = useMemo(() => Array.isArray(data.reports) ? data.reports as Row[] : [], [data]);
  const inspections = useMemo(() => Array.isArray(data.inspections) ? data.inspections as Row[] : [], [data]);
  const maintenance = useMemo(() => Array.isArray(data.maintenance) ? data.maintenance as Row[] : [], [data]);
  const categoryData: ChartDatum[] = useMemo(() => {
    const counts = new Map<string, number>();
    reports.forEach((report) => { const key = String(report.category_id ?? "Uncategorised"); counts.set(key, (counts.get(key) ?? 0) + 1); });
    return Array.from(counts, ([name, value]) => ({ name, value }));
  }, [reports]);
  const monthlyData: ChartDatum[] = useMemo(() => {
    const counts = new Map<string, number>();
    reports.forEach((report) => { const date = new Date(String(report.created_at)); const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; counts.set(key, (counts.get(key) ?? 0) + 1); });
    return Array.from(counts, ([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name));
  }, [reports]);
  const statusData: ChartDatum[] = useMemo(() => {
    const counts = new Map<string, number>();
    [...reports, ...inspections, ...maintenance].forEach((row) => { const key = String(row.status ?? "unknown"); counts.set(key, (counts.get(key) ?? 0) + 1); });
    return Array.from(counts, ([name, value]) => ({ name, value }));
  }, [reports, inspections, maintenance]);
  return <div><div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal">Analytics & reports</div><h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy">Evidence from real records.</h1><p className="mt-2 text-sm text-slate">Charts update from incident, inspection and maintenance data visible to your role.</p>{error ? <div className="mt-5 rounded-md bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}{loading ? <div className="mt-8 text-sm text-slate">Calculating analytics…</div> : <div className="mt-7 grid gap-6 xl:grid-cols-2"><section className="rounded-lg border border-light-grey bg-white p-5"><h2 className="font-display text-lg font-bold text-navy">Incident categories</h2><p className="mt-1 text-xs text-slate">Category identifiers from saved reports</p><div className="mt-4"><CategoryChart data={categoryData} /></div></section><section className="rounded-lg border border-light-grey bg-white p-5"><h2 className="font-display text-lg font-bold text-navy">Monthly submissions</h2><p className="mt-1 text-xs text-slate">Report creation dates</p><div className="mt-4"><MonthlyChart data={monthlyData} /></div></section><section className="rounded-lg border border-light-grey bg-white p-5 xl:col-span-2"><h2 className="font-display text-lg font-bold text-navy">Workflow distribution</h2><p className="mt-1 text-xs text-slate">Reports, inspections and maintenance records</p><div className="mt-4"><DistributionChart data={statusData} /></div></section></div>}</div>;
}

function SettingsPanel({ data, loading, error }: { data: Record<string, unknown>; loading: boolean; error: string }) {
  const profile = data.profile as Row | null;
  const memberships = Array.isArray(data.memberships) ? data.memberships as Row[] : [];
  return <div><div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal">Settings</div><h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy">Your workspace.</h1><p className="mt-2 text-sm text-slate">Profile and organisation access details for this account.</p>{error ? <div className="mt-5 rounded-md bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}{loading ? <div className="mt-8 text-sm text-slate">Loading settings…</div> : <div className="mt-7 grid gap-6 lg:grid-cols-2"><section className="rounded-lg border border-light-grey bg-white p-6"><h2 className="font-display text-lg font-bold text-navy">Profile</h2><dl className="mt-5 space-y-4 text-sm"><div><dt className="text-xs text-slate">Name</dt><dd className="mt-1 font-semibold text-navy">{String(profile?.full_name || "Not provided")}</dd></div><div><dt className="text-xs text-slate">Email</dt><dd className="mt-1 font-semibold text-navy">{String(data.email ?? "")}</dd></div><div><dt className="text-xs text-slate">Platform role</dt><dd className="mt-1 font-semibold capitalize text-navy">{String(profile?.role ?? "—").replaceAll("_", " ")}</dd></div></dl></section><section className="rounded-lg border border-light-grey bg-white p-6"><h2 className="font-display text-lg font-bold text-navy">Organisations</h2>{memberships.length ? <ul className="mt-5 space-y-3">{memberships.map((membership, index) => <li key={index} className="rounded-md bg-off-white p-3"><div className="text-sm font-bold text-navy">{String((membership.organisations as { name?: string } | null)?.name ?? membership.organisation_id)}</div><div className="mt-1 text-xs capitalize text-slate">{String(membership.role).replaceAll("_", " ")}</div></li>)}</ul> : <EmptyState title="No organisation membership" description="An administrator can assign your account to an organisation." />}</section></div>}</div>;
}
