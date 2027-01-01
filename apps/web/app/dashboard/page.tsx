import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, ClipboardCheck, Clock3, FileText, MapPin, Wrench } from "lucide-react";
import { CategoryChart, DistributionChart, MonthlyChart, type ChartDatum } from "@/components/dashboard-charts";
import { EmptyState, StatusBadge } from "@/components/ui";
import { AccessDenied } from "@/components/access-denied";
import { MetricCard, PageHeading, Panel } from "@/components/design-primitives";
import { formatStatus } from "@/lib/constants";
import { canAccessDashboardModule } from "@/lib/dashboard-access";
import { getDashboardContext } from "@/lib/dashboard-auth";
import { validCoordinatePair } from "@/lib/map-utils";

export const dynamic = "force-dynamic";

type ReportRow = {
  id: string;
  reference_number: string;
  status: string;
  created_at: string;
  location: { coordinates?: [number, number] } | null;
  incident_categories: { name: string; slug: string } | Array<{ name: string; slug: string }> | null;
};

export default async function DashboardOverview() {
  const context = await getDashboardContext().catch(() => null);
  if (!context?.user) redirect("/login?next=/dashboard");
  if (!canAccessDashboardModule("overview", context.role, context.memberships)) return <AccessDenied />;

  let reports: ReportRow[] = [];
  let inspections: Array<{ status: string }> = [];
  let maintenance: Array<{ status: string }> = [];
  let loadError = "";
  try {
    const supabase = context.supabase;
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

  if (loadError) {
    return (
      <div className="mx-auto max-w-[1400px]">
        <PageHeading eyebrow="Operations overview" title="The drainage picture, at a glance." description="Metrics are calculated from records visible to your authorised role." />
        <Panel className="mt-7">
          <EmptyState title="Dashboard records unavailable" description="Verified dashboard records could not be loaded. No substitute or demonstration statistics are shown." />
        </Panel>
      </div>
    );
  }

  const awaiting = reports.filter((report) => ["submitted", "under_review", "more_information_required"].includes(report.status)).length;
  const verified = reports.filter((report) => !["submitted", "under_review", "more_information_required", "rejected", "duplicate"].includes(report.status)).length;
  const assignedInspections = inspections.filter((inspection) => ["assigned", "in_progress"].includes(inspection.status)).length;
  const completedInspections = inspections.filter((inspection) => inspection.status === "completed").length;
  const activeMaintenance = maintenance.filter((action) => ["assigned", "in_progress"].includes(action.status)).length;
  const resolved = reports.filter((report) => report.status === "resolved").length;
  const mapped = reports.filter((report) => {
    const coordinates = report.location?.coordinates;
    return coordinates ? validCoordinatePair(coordinates[1], coordinates[0]) : false;
  }).length;

  const metrics = [
    { label: "Total reports", value: reports.length, helper: "Visible to your role", icon: FileText, tone: "teal" as const },
    { label: "Awaiting review", value: awaiting, helper: "Submitted or needs attention", icon: Clock3, tone: "amber" as const },
    { label: "Verified / in workflow", value: verified, helper: "Beyond initial review", icon: CheckCircle2, tone: "teal" as const },
    { label: "Active inspections", value: assignedInspections, helper: "Assigned or in progress", icon: ClipboardCheck, tone: "navy" as const },
    { label: "Completed inspections", value: completedInspections, helper: "Inspection records completed", icon: CheckCircle2, tone: "green" as const },
    { label: "Active maintenance", value: activeMaintenance, helper: "Assigned or in progress", icon: Wrench, tone: "amber" as const },
    { label: "Resolved incidents", value: resolved, helper: "Reports marked resolved", icon: CheckCircle2, tone: "green" as const },
    { label: "Mapped reports", value: mapped, helper: "With a saved location", icon: MapPin, tone: "navy" as const },
  ];

  const categoryMap = new Map<string, number>();
  const monthMap = new Map<string, number>();
  const statusMap = new Map<string, number>();
  reports.forEach((report) => {
    const relation = Array.isArray(report.incident_categories) ? report.incident_categories[0] : report.incident_categories;
    const category = relation?.name ?? "Uncategorised";
    categoryMap.set(category, (categoryMap.get(category) ?? 0) + 1);
    const date = new Date(report.created_at);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    monthMap.set(month, (monthMap.get(month) ?? 0) + 1);
    const status = formatStatus(report.status);
    statusMap.set(status, (statusMap.get(status) ?? 0) + 1);
  });
  const categoryData: ChartDatum[] = Array.from(categoryMap, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const monthlyData: ChartDatum[] = Array.from(monthMap, ([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name)).slice(-12);
  const statusData: ChartDatum[] = Array.from(statusMap, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeading
        eyebrow="Operations overview"
        title="The living city, in operations."
        description="A real-record operations view calculated from data visible to your authorised role. Move from the overview to the map and incident queue to take action."
        actions={<><Link href="/dashboard/map" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-light-grey bg-white px-4 py-2 text-sm font-bold text-navy hover:border-teal">Open GIS map</Link><Link href="/dashboard/incidents" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-teal px-4 py-2 text-sm font-bold text-white hover:bg-[#066b77]">Manage incidents <ArrowRight className="h-4 w-4" /></Link></>}
      />
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </div>

      {reports.length === 0 ? (
        <Panel className="mt-6">
          <EmptyState
            title="Your workspace is ready for real records"
            description="No report, inspection or maintenance records are visible yet. New database records will populate these metrics automatically."
            action={<Link href="/report" className="text-sm font-bold text-teal">Open public reporting →</Link>}
          />
        </Panel>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Panel title="Incident categories" description="Real records by category"><div className="p-5"><CategoryChart data={categoryData} /></div></Panel>
          <Panel title="Monthly submissions" description="Report creation dates"><div className="p-5"><MonthlyChart data={monthlyData} /></div></Panel>
          <Panel title="Report workflow" description="Status distribution across visible reports" className="xl:col-span-2"><div className="p-5"><DistributionChart data={statusData} emptyTitle="No workflow data" emptyDescription="Status groups appear when report records are available." /></div></Panel>
        </div>
      )}

      <Panel
        title="Recent reports"
        description="Latest records visible to your role"
        className="mt-6 overflow-hidden"
        action={<Link href="/dashboard/incidents" className="text-xs font-bold text-teal">View all</Link>}
      >
        {reports.length ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-off-white text-[11px] uppercase tracking-wide text-slate"><tr><th className="px-5 py-3">Reference</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Submitted</th></tr></thead>
                <tbody className="divide-y divide-light-grey">{reports.slice(0, 6).map((report) => {
                  const relation = Array.isArray(report.incident_categories) ? report.incident_categories[0] : report.incident_categories;
                  return <tr key={report.id}><td className="px-5 py-4 font-mono text-xs font-bold text-teal">{report.reference_number}</td><td className="px-5 py-4 text-navy">{relation?.name ?? "—"}</td><td className="px-5 py-4"><StatusBadge status={report.status} /></td><td className="px-5 py-4 text-xs text-slate">{new Date(report.created_at).toLocaleDateString()}</td></tr>;
                })}</tbody>
              </table>
            </div>
            <ul className="divide-y divide-light-grey md:hidden">
              {reports.slice(0, 6).map((report) => {
                const relation = Array.isArray(report.incident_categories) ? report.incident_categories[0] : report.incident_categories;
                return <li key={report.id} className="p-4"><div className="flex items-start justify-between gap-3"><span className="break-words font-mono text-xs font-bold text-teal">{report.reference_number}</span><StatusBadge status={report.status} /></div><div className="mt-2 text-sm font-bold text-navy">{relation?.name ?? "—"}</div><div className="mt-1 text-xs text-slate">{new Date(report.created_at).toLocaleDateString()}</div></li>;
              })}
            </ul>
          </>
        ) : <EmptyState />}
      </Panel>
    </div>
  );
}
