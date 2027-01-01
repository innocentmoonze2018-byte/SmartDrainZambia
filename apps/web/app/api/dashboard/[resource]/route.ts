import { NextResponse } from "next/server";
import { canAccessDashboardModule } from "@/lib/dashboard-access";
import { getDashboardContext } from "@/lib/dashboard-auth";
import { canSubmitInspection, canWriteMaintenance } from "@/lib/dashboard-permissions";
import { isRecord, isRecordArray } from "@/lib/dashboard-response";

export const dynamic = "force-dynamic";

const resources = new Set(["assets", "inspections", "maintenance", "users", "organisations", "analytics", "data", "notifications", "audit", "history", "settings"]);

export async function GET(_request: Request, { params }: { params: Promise<{ resource: string }> }) {
  try {
    const { resource } = await params;
    if (!resources.has(resource)) return NextResponse.json({ error: "Unknown dashboard resource." }, { status: 404 });
    const context = await getDashboardContext();
    if (!context.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (!canAccessDashboardModule(resource, context.role, context.memberships)) {
      return NextResponse.json({ error: "Your role cannot access this dashboard resource." }, { status: 403 });
    }
    const userId = context.user.id;
    const supabase = context.supabase;
    const userData = { user: context.user };

    if (resource === "settings") {
      const [profileResult, membershipResult] = await Promise.all([
        supabase.from("profiles").select("id, full_name, phone, role, created_at").eq("id", userData.user.id).maybeSingle(),
        supabase.from("organisation_members").select("organisation_id, role, organisations(name)").eq("user_id", userData.user.id),
      ]);
      if (profileResult.error) throw profileResult.error;
      if (membershipResult.error) throw membershipResult.error;
      if ((profileResult.data !== null && !isRecord(profileResult.data)) || !isRecordArray(membershipResult.data)) {
        return NextResponse.json({ error: "The dashboard returned invalid settings data." }, { status: 502 });
      }
      return NextResponse.json({ profile: profileResult.data, memberships: membershipResult.data, email: userData.user.email });
    }

    if (resource === "analytics") {
      const [reports, inspections, maintenance] = await Promise.all([
        supabase.from("reports").select("id, status, category_id, created_at, incident_categories(name, slug)").limit(2000),
        supabase.from("inspections").select("id, status, due_date, created_at"),
        supabase.from("maintenance_actions").select("id, status, priority, due_date, created_at"),
      ]);
      if (reports.error) throw reports.error;
      if (inspections.error) throw inspections.error;
      if (maintenance.error) throw maintenance.error;
      if (![reports, inspections, maintenance].every((result) => isRecordArray(result.data))) {
        return NextResponse.json({ error: "The dashboard returned invalid analytics data." }, { status: 502 });
      }
      return NextResponse.json({ reports: reports.data, inspections: inspections.data, maintenance: maintenance.data });
    }

    const queries: Record<string, () => PromiseLike<{ data: unknown; error: unknown }>> = {
      assets: () => supabase.from("drainage_assets").select("id, asset_code, name, asset_type, verification_status, confidence_level, created_at").order("created_at", { ascending: false }),
      inspections: () => supabase.from("inspections").select("id, report_id, organisation_id, inspector_id, status, due_date, scheduled_for, completed_at, created_at").order("created_at", { ascending: false }),
      maintenance: () => supabase.from("maintenance_actions").select("id, report_id, organisation_id, title, status, priority, due_date, completed_at, created_at").order("created_at", { ascending: false }),
      users: () => supabase.from("profiles").select("id, full_name, role, phone, created_at").order("created_at", { ascending: false }),
      organisations: () => supabase.from("organisations").select("id, name, slug, organisation_type, contact_email, created_at").order("created_at", { ascending: false }),
      data: () => supabase.from("data_sources").select("id, name, source_type, provider, url, licence, attribution, verification_status, created_at").order("created_at", { ascending: false }),
      notifications: () => supabase.from("notifications").select("id, title, body, notification_type, read_at, created_at, report_id").order("created_at", { ascending: false }),
      audit: () => supabase.from("audit_logs").select("id, actor_id, organisation_id, action, entity_type, entity_id, created_at").order("created_at", { ascending: false }).limit(500),
      history: () => supabase.from("status_history").select("id, report_id, previous_status, new_status, changed_by, explanation, created_at").order("created_at", { ascending: false }).limit(500),
    };
    const query = queries[resource];
    if (!query) return NextResponse.json({ error: "Unknown dashboard resource." }, { status: 404 });
    const result = await query();
    if (result.error) throw result.error;
    if (!isRecordArray(result.data)) return NextResponse.json({ error: "The dashboard returned an invalid record collection." }, { status: 502 });
    const rows = result.data.map((row) => {
      if (resource === "maintenance") return { ...row, can_write: canWriteMaintenance(row, context.role, context.memberships) };
      if (resource === "inspections") return { ...row, can_submit: canSubmitInspection(row, context.role, context.memberships, userId) };
      return row;
    });
    return NextResponse.json({ rows });
  } catch (error) {
    console.error("Dashboard resource failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "This dashboard resource is temporarily unavailable." }, { status: 503 });
  }
}
