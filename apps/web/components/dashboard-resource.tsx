"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ClipboardCheck, FileText, RefreshCw, Wrench } from "lucide-react";
import { CategoryChart, DistributionChart, MonthlyChart, type ChartDatum } from "./dashboard-charts";
import { InspectionSubmissionForm, MaintenanceActionForm } from "./dashboard-actions";
import { EmptyState, StatusBadge } from "./ui";
import { MetricCard, PageHeading, Panel } from "./design-primitives";
import { formatStatus } from "@/lib/constants";
import { validDashboardResourceBody } from "@/lib/dashboard-response";

type Row = Record<string, unknown>;
type AnalyticsData = Record<string, unknown>;

const preferredColumns: Record<string, string[]> = {
  assets: ["asset_code", "name", "asset_type", "verification_status", "confidence_level", "created_at"],
  inspections: ["report_id", "status", "due_date", "scheduled_for", "completed_at", "created_at"],
  maintenance: ["title", "status", "priority", "due_date", "completed_at", "created_at"],
  users: ["full_name", "role", "phone", "created_at"],
  organisations: ["name", "slug", "organisation_type", "contact_email", "created_at"],
  data: ["name", "source_type", "provider", "verification_status", "attribution", "created_at"],
  notifications: ["title", "notification_type", "read_at", "created_at", "report_id"],
  audit: ["action", "entity_type", "entity_id", "actor_id", "created_at"],
  history: ["report_id", "previous_status", "new_status", "changed_by", "explanation", "created_at"],
};

export function DashboardResource({ resource, title, description }: { resource: string; title: string; description: string }) {
  const [data, setData] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeAction, setActiveAction] = useState<{ type: "maintenance" | "inspections"; row: Row } | null>(null);
  const [notice, setNotice] = useState("");
  const pendingNoticeRef = useRef("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      fetch(`/api/dashboard/${resource}`, { cache: "no-store" })
        .then(async (response) => {
          const body = await response.json().catch(() => null) as { error?: string } | Record<string, unknown> | null;
          if (!response.ok) throw new Error((body as { error?: string } | null)?.error || "Unable to load this module.");
          if (!validDashboardResourceBody(resource, body)) throw new Error("The server returned an incomplete or malformed resource response. No records were assumed.");
          if (cancelled) return;
          setData(body);
          const pendingNotice = pendingNoticeRef.current;
          if (pendingNotice) {
            setNotice(pendingNotice);
            pendingNoticeRef.current = "";
          }
        })
        .catch((loadError) => {
          if (cancelled) return;
          const message = loadError instanceof Error ? loadError.message : "Unable to load this module.";
          if (pendingNoticeRef.current) {
            setNotice("");
            setError(`The change was saved, but the record list could not be refreshed. ${message} Use Refresh to confirm it before another action.`);
            pendingNoticeRef.current = "";
          } else {
            setError(message);
          }
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [resource, refreshKey]);

  const rows = useMemo(() => Array.isArray(data.rows) ? data.rows as Row[] : [], [data]);
  const columns = preferredColumns[resource] ?? (rows[0] ? Object.keys(rows[0]).slice(0, 7) : []);
  const refresh = <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-light-grey bg-white px-4 py-2 text-sm font-bold text-navy hover:border-teal"><RefreshCw className="h-4 w-4" />Refresh</button>;
  const actionForRow = (row: Row): ReactNode => {
    if (resource === "maintenance" && row.can_write === true) return <button type="button" onClick={() => { setActiveAction({ type: "maintenance", row }); setNotice(""); }} className="inline-flex min-h-11 items-center rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy hover:border-teal hover:text-teal">Update action</button>;
    if (resource === "inspections" && row.can_submit === true && ["assigned", "in_progress"].includes(String(row.status))) return <button type="button" onClick={() => { setActiveAction({ type: "inspections", row }); setNotice(""); }} className="inline-flex min-h-11 items-center rounded-md border border-light-grey px-3 py-2 text-xs font-bold text-navy hover:border-teal hover:text-teal">Submit findings</button>;
    return null;
  };
  const hasActions = rows.some((row) => actionForRow(row) !== null);
  const handleSaved = (message: string) => {
    // The mutation response is confirmed by the form. Show the success notice
    // only after the following real resource request also succeeds.
    pendingNoticeRef.current = message;
    setNotice("");
    setActiveAction(null);
    setRefreshKey((key) => key + 1);
  };

  if (resource === "analytics") return <Analytics data={data} loading={loading} error={error} onRefresh={refresh} />;
  if (resource === "settings") return <SettingsPanel data={data} loading={loading} error={error} onRefresh={refresh} />;

  return (
    <div>
      <PageHeading eyebrow="Operations workspace" title={title} description={description} actions={refresh} />
      {error ? <div role="alert" className="mt-5 rounded-lg border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}
      {notice ? <div role="status" className="mt-5 rounded-lg border border-[#b9dfca] bg-[#e8f5ed] p-4 text-sm font-semibold text-[#237a4b]">{notice}</div> : null}
      {activeAction?.type === "maintenance" ? <MaintenanceActionForm row={activeAction.row} onClose={() => setActiveAction(null)} onSaved={handleSaved} /> : null}
      {activeAction?.type === "inspections" ? <InspectionSubmissionForm row={activeAction.row} onClose={() => setActiveAction(null)} onSaved={handleSaved} /> : null}
      <Panel title="Record browser" description="Real database rows returned through the authenticated, role-scoped API" className="mt-7 overflow-hidden" action={<span className="text-xs font-bold text-teal">{rows.length} row{rows.length === 1 ? "" : "s"}</span>}>
        {loading ? <div className="p-12 text-center text-sm text-slate">Loading records…</div> : error ? <EmptyState title="Records unavailable" description="Verified records could not be loaded. No substitute or demonstration rows are shown." /> : rows.length === 0 ? <EmptyState title="No records yet" description="This module uses real database records. New authorised records will appear here automatically." /> : <ResponsiveDataTable rows={rows} columns={columns} onAction={hasActions ? actionForRow : undefined} />}
      </Panel>
      <p className="mt-4 text-[11px] leading-5 text-slate">Records are returned through the authenticated Supabase client and constrained by Row Level Security.</p>
    </div>
  );
}

function ResponsiveDataTable({ rows, columns, onAction }: { rows: Row[]; columns: string[]; onAction?: (row: Row) => ReactNode }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-off-white text-[11px] uppercase tracking-wide text-slate"><tr>{columns.map((column) => <th key={column} className="px-5 py-3">{column.replaceAll("_", " ")}</th>)}{onAction ? <th className="px-5 py-3">Actions</th> : null}</tr></thead>
          <tbody className="divide-y divide-light-grey">{rows.map((row, rowIndex) => <tr key={String(row.id ?? rowIndex)}>{columns.map((column) => <td key={column} className="max-w-[280px] px-5 py-4 align-top"><Cell value={row[column]} /></td>)}{onAction ? <td className="px-5 py-4 align-top">{onAction(row)}</td> : null}</tr>)}</tbody>
        </table>
      </div>
      <ul className="divide-y divide-light-grey md:hidden">
        {rows.map((row, rowIndex) => (
          <li key={String(row.id ?? rowIndex)} className="p-4">
            <dl className="grid gap-3 sm:grid-cols-2">
              {columns.map((column) => <div key={column} className="min-w-0"><dt className="text-[10px] font-extrabold uppercase tracking-wide text-slate">{column.replaceAll("_", " ")}</dt><dd className="mt-1 min-w-0"><Cell value={row[column]} /></dd></div>)}
            </dl>
            {onAction ? <div className="mt-3">{onAction(row)}</div> : null}
          </li>
        ))}
      </ul>
    </>
  );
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

function Analytics({ data, loading, error, onRefresh }: { data: AnalyticsData; loading: boolean; error: string; onRefresh: ReactNode }) {
  const reports = useMemo(() => Array.isArray(data.reports) ? data.reports as Row[] : [], [data]);
  const inspections = useMemo(() => Array.isArray(data.inspections) ? data.inspections as Row[] : [], [data]);
  const maintenance = useMemo(() => Array.isArray(data.maintenance) ? data.maintenance as Row[] : [], [data]);

  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    reports.forEach((report) => {
      const relation = report.incident_categories as { name?: string; slug?: string } | Array<{ name?: string; slug?: string }> | null | undefined;
      const category = Array.isArray(relation) ? relation[0] : relation;
      const name = category?.name ?? category?.slug ?? String(report.category_id ?? "Uncategorised");
      counts.set(name, (counts.get(name) ?? 0) + 1);
    });
    return Array.from(counts, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [reports]);

  const monthlyData = useMemo(() => {
    const counts = new Map<string, number>();
    reports.forEach((report) => {
      const date = new Date(String(report.created_at));
      if (Number.isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return Array.from(counts, ([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name)).slice(-12);
  }, [reports]);

  const reportStatusData = useMemo(() => countStatuses(reports), [reports]);
  const inspectionStatusData = useMemo(() => countStatuses(inspections), [inspections]);
  const maintenanceStatusData = useMemo(() => countStatuses(maintenance), [maintenance]);
  const activeInspections = inspections.filter((row) => ["assigned", "in_progress"].includes(String(row.status))).length;
  const activeMaintenance = maintenance.filter((row) => ["assigned", "in_progress"].includes(String(row.status))).length;
  const resolvedReports = reports.filter((row) => row.status === "resolved").length;

  const metrics = [
    { label: "Reports", value: reports.length, helper: "Visible report records", icon: FileText, tone: "teal" as const },
    { label: "Active inspections", value: activeInspections, helper: "Assigned or in progress", icon: ClipboardCheck, tone: "navy" as const },
    { label: "Active maintenance", value: activeMaintenance, helper: "Assigned or in progress", icon: Wrench, tone: "amber" as const },
    { label: "Resolved reports", value: resolvedReports, helper: "Reports marked resolved", icon: CheckCircle2, tone: "green" as const },
  ];

  return (
    <div>
      <PageHeading eyebrow="Analytics & reports" title="Evidence from real records." description="Charts use only incident, inspection and maintenance rows visible to your role. No demonstration records are inserted." actions={onRefresh} />
      {error ? <div role="alert" className="mt-5 rounded-lg border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}
      {loading ? <div className="mt-8 text-sm text-slate">Calculating analytics…</div> : (
        <>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}</div>
          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <Panel title="Incident categories" description="Category names from saved reports"><div className="p-5"><CategoryChart data={categoryData} /></div></Panel>
            <Panel title="Monthly submissions" description="Report creation dates"><div className="p-5"><MonthlyChart data={monthlyData} /></div></Panel>
            <Panel title="Report workflow" description="Status distribution across visible reports"><div className="p-5"><DistributionChart data={reportStatusData} emptyTitle="No report status data" emptyDescription="Status groups appear when report records are available." /></div></Panel>
            <Panel title="Inspection workflow" description="Status distribution across visible inspections"><div className="p-5"><DistributionChart data={inspectionStatusData} emptyTitle="No inspection status data" emptyDescription="Status groups appear when inspection records are available." /></div></Panel>
            <Panel title="Maintenance workflow" description="Status distribution across visible maintenance actions" className="xl:col-span-2"><div className="p-5"><DistributionChart data={maintenanceStatusData} emptyTitle="No maintenance status data" emptyDescription="Status groups appear when maintenance records are available." /></div></Panel>
          </div>
        </>
      )}
    </div>
  );
}

function countStatuses(rows: Row[]): ChartDatum[] {
  const counts = new Map<string, number>();
  rows.forEach((row) => {
    const status = formatStatus(String(row.status ?? "unknown"));
    counts.set(status, (counts.get(status) ?? 0) + 1);
  });
  return Array.from(counts, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function SettingsPanel({ data, loading, error, onRefresh }: { data: AnalyticsData; loading: boolean; error: string; onRefresh: ReactNode }) {
  const profile = data.profile as Row | null;
  const memberships = Array.isArray(data.memberships) ? data.memberships as Row[] : [];
  return (
    <div>
      <PageHeading eyebrow="Settings" title="Your workspace." description="Profile and organisation access details for this account." actions={onRefresh} />
      {error ? <div role="alert" className="mt-5 rounded-lg bg-[#fff0ee] p-4 text-sm text-[#8e332c]">{error}</div> : null}
      {loading ? <div className="mt-8 text-sm text-slate">Loading settings…</div> : error ? <Panel className="mt-7"><EmptyState title="Settings unavailable" description="Verified profile records could not be loaded. Try refreshing the workspace." /></Panel> : (
        <div className="mt-7 grid gap-6 lg:grid-cols-2">
          <Panel title="Profile"><dl className="space-y-4 p-5 text-sm"><div><dt className="text-xs text-slate">Name</dt><dd className="mt-1 font-semibold text-navy">{String(profile?.full_name || "Not provided")}</dd></div><div><dt className="text-xs text-slate">Email</dt><dd className="mt-1 break-all font-semibold text-navy">{String(data.email ?? "")}</dd></div><div><dt className="text-xs text-slate">Platform role</dt><dd className="mt-1 font-semibold capitalize text-navy">{String(profile?.role ?? "—").replaceAll("_", " ")}</dd></div></dl></Panel>
          <Panel title="Organisations">
            {memberships.length ? <ul className="space-y-3 p-5">{memberships.map((membership, index) => <li key={index} className="rounded-lg bg-off-white p-4"><div className="break-words text-sm font-bold leading-5 text-navy">{String((membership.organisations as { name?: string } | null)?.name ?? membership.organisation_id)}</div><div className="mt-1 text-xs capitalize text-slate">{String(membership.role).replaceAll("_", " ")}</div></li>)}</ul> : <EmptyState title="No organisation membership" description="An administrator can assign your account to an organisation." />}
          </Panel>
        </div>
      )}
    </div>
  );
}
