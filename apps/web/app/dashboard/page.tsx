import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Clock3, FileText, MapPin, Wrench } from "lucide-react";
import { CategoryChart, DistributionChart, MonthlyChart, type ChartDatum } from "@/components/dashboard-charts";
import { EmptyState, StatusBadge } from "@/components/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ReportRow = { id: string; reference_number: string; status: string; created_at: string; location: { coordinates?: [number, number] } | null; incident_categories: { name: string; slug: string } | Array<{ name: string; slug: string }> | null };

export default async function DashboardOverview() {
  let reports: ReportRow[] = [];
  let inspections: Array<{ status: string }> = [];
  let maintenance: Array<{ status: string }> = [];
  let loadError = "";
  try {
    const supabase = await createSupabaseServerClient();
    const [reportResult, inspectionResult, maintenanceResult] = await Promise.all([
      supabase.from("reports").select("id, reference_number, status, created_at, location, incident_categories(name, slug)").order("created_at", { ascending: false }).limit(1000),
      supabase.from("inspections").select("status"),
      supabase.from("maintenance_actions").select("status"),
    ]);
    if (reportResult.error) loadError = reportResult.error.message;
    if (inspectionResult.error && !loadError) loadError = inspectionResult.error.message;
    if (maintenanceResult.error && !loadError) loadError = maintenanceResult.error.message;
    reports = (reportResult.data ?? []) as unknown as ReportRow[];
    inspections = inspectionResult.data ?? [];
    maintenance = maintenanceResult.data ?? [];
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Dashboard data is unavailable.";
  }

  const awaiting = reports.filter((report) => ["submitted", "under_review", "more_information_required"].includes(report.status)).length;
  const verified = reports.filter((report) => !["submitted", "under_review", "more_information_required", "rejected", "duplicate"].includes(report.status)).length;
  const assignedInspections = inspections.filter((inspection) => ["assigned", "in_progress"].includes(inspection.status)).length;
  const completedInspections = inspections.filter((inspection) => inspection.status === "completed").length;
  const activeMaintenance = maintenance.filter((action) => ["assigned", "in_progress"].includes(action.status)).length;
  const resolved = reports.filter((report) => report.status === "resolved").length;
  const metrics = [
    { label: "Total reports", value: reports.length, icon: FileText, tone: "text-teal bg-[#e3f3f3]" },
    { label: "Awaiting review", value: awaiting, icon: Clock3, tone: "text-[#9a5a0b] bg-[#fff3e3]" },
    { label: "Verified reports", value: verified, icon: CheckCircle2, tone: "text-teal bg-[#e3f3f3]" },
    { label: "Inspections assigned", value: assignedInspections, icon: ClipboardCheck, tone: "text-navy bg-off-white" },
    { label: "Inspections completed", value: completedInspections, icon: CheckCircle2, tone: "text-[#237a4b] bg-[#e8f5ed]" },
    { label: "Maintenance in progress", value: activeMaintenance, icon: Wrench, tone: "text-[#9a5a0b] bg-[#fff3e3]" },
    { label: "Resolved incidents", value: resolved, icon: CheckCircle2, tone: "text-[#237a4b] bg-[#e8f5ed]" },
  ];
  const categoryMap = new Map<string, number>();
  const monthMap = new Map<string, number>();
  const locationMap = new Map<string, number>();
  reports.forEach((report) => {
    const relation = Array.isArray(report.incident_categories) ? report.incident_categories[0] : report.incident_categories;
    const category = relation?.name ?? "Uncategorised";
    categoryMap.set(category, (categoryMap.get(category) ?? 0) + 1);
    const date = new Date(report.created_at);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    monthMap.set(month, (monthMap.get(month) ?? 0) + 1);
    const coordinates = report.location?.coordinates;
    if (coordinates && coordinates.length === 2) {
      const key = `${coordinates[1].toFixed(2)}, ${coordinates[0].toFixed(2)}`;
      locationMap.set(key, (locationMap.get(key) ?? 0) + 1);
    }
  });
  const categoryData: ChartDatum[] = Array.from(categoryMap, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const monthlyData: ChartDatum[] = Array.from(monthMap, ([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name)).slice(-12);
  const locationData: ChartDatum[] = Array.from(locationMap, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0"><div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-teal">Operations overview</div><h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-[-0.04em] text-navy">Good morning. Here’s the drainage picture.</h1><p className="mt-2 text-sm leading-6 text-slate">Metrics are calculated from records visible to your authorised role.</p></div>
        <Link href="/dashboard/incidents" className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-teal hover:text-navy">Manage incidents <ArrowRight className="h-4 w-4 shrink-0" /></Link>
      </div>
      {loadError ? <div role="alert" className="mt-6 break-words rounded-md border border-[#efc4bf] bg-[#fff0ee] p-4 text-sm leading-6 text-[#8e332c]">Some dashboard records could not be loaded: {loadError}</div> : null}
      <div className="mt-7 grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return <div key={metric.label} className="glass-panel rounded-lg p-5"><div className="flex min-w-0 items-start justify-between gap-3"><span className="min-w-0 text-xs font-semibold leading-5 text-slate">{metric.label}</span><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${metric.tone}`}><Icon className="h-4 w-4" /></span></div><div className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy">{metric.value}</div></div>;
        })}
        <div className="glass-panel rounded-lg p-5"><div className="flex min-w-0 items-start justify-between gap-3"><span className="min-w-0 text-xs font-semibold leading-5 text-slate">Geographic distribution</span><MapPin className="h-4 w-4 shrink-0 text-teal" /></div><div className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy">{locationData.length}</div><div className="mt-1 text-[11px] leading-4 text-slate">location groups with records</div></div>
      </div>
      {reports.length === 0 ? <div className="glass-panel mt-6 rounded-lg"><EmptyState title="Your workspace is ready for real records" description="No report, inspection or maintenance records are visible yet. New database records will populate these metrics automatically." action={<Link href="/report" className="text-sm font-bold text-teal">Open public reporting →</Link>} /></div> : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <section className="glass-panel rounded-lg p-5"><div className="mb-4"><h2 className="font-display text-lg font-bold text-navy">Incident categories</h2><p className="mt-1 text-xs leading-5 text-slate">Real records by category</p></div><CategoryChart data={categoryData} /></section>
          <section className="glass-panel rounded-lg p-5"><div className="mb-4"><h2 className="font-display text-lg font-bold text-navy">Monthly submissions</h2><p className="mt-1 text-xs leading-5 text-slate">Report creation dates</p></div><MonthlyChart data={monthlyData} /></section>
          <section className="glass-panel rounded-lg p-5 xl:col-span-2"><div className="mb-4"><h2 className="font-display text-lg font-bold text-navy">Geographic distribution</h2><p className="mt-1 text-xs leading-5 text-slate">Approximate coordinate groups, not private addresses</p></div><DistributionChart data={locationData} /></section>
        </div>
      )}
      <section className="glass-panel mt-6 overflow-hidden rounded-lg">
        <div className="flex flex-col gap-3 border-b border-light-grey px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><h2 className="font-display text-lg font-bold text-navy">Recent reports</h2><p className="mt-1 text-xs leading-5 text-slate">Latest records visible to your role</p></div><Link href="/dashboard/incidents" className="shrink-0 text-xs font-bold text-teal">View all</Link></div>
        {reports.length ? <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-off-white text-[11px] uppercase tracking-wide text-slate"><tr><th className="px-5 py-3">Reference</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Submitted</th></tr></thead><tbody className="divide-y divide-light-grey">{reports.slice(0, 6).map((report) => { const relation = Array.isArray(report.incident_categories) ? report.incident_categories[0] : report.incident_categories; return <tr key={report.id}><td className="px-5 py-4 font-mono text-xs font-bold text-teal">{report.reference_number}</td><td className="px-5 py-4 text-navy">{relation?.name ?? "—"}</td><td className="px-5 py-4"><StatusBadge status={report.status} /></td><td className="px-5 py-4 text-xs text-slate">{new Date(report.created_at).toLocaleDateString()}</td></tr>; })}</tbody></table></div> : <EmptyState />}
      </section>
    </div>
  );
}
