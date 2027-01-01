import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseRequestClient } from "@/lib/supabase/request";
import { canAccessDashboardModule } from "@/lib/dashboard-access";
import { getDashboardContext } from "@/lib/dashboard-auth";

const priority = z.enum(["low", "medium", "high", "urgent"]);
const optionalId = z.string().uuid().nullable().optional();
const optionalDate = z.string().date().nullable().optional();

const createSchema = z.object({
  reportId: optionalId,
  organisationId: z.string().uuid(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(10000).optional().default(""),
  priority: priority.optional().default("medium"),
  dueDate: optionalDate,
  assignedTo: optionalId,
  inspectionFindingId: optionalId,
  drainageAssetId: optionalId,
});

const updateSchema = z.object({
  actionId: z.string().uuid(),
  status: z.enum(["recommended", "assigned", "in_progress", "completed", "cancelled"]),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(10000).optional(),
  priority: priority.optional(),
  dueDate: optionalDate,
});

async function authorisedContext(request: NextRequest) {
  const supabase = await createSupabaseRequestClient(request);
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const [profileResult, membershipResult] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle(),
    supabase.from("organisation_members").select("organisation_id, role").eq("user_id", userData.user.id),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (membershipResult.error) throw membershipResult.error;
  const role = profileResult.data?.role;
  const isSystem = role === "system_administrator";
  const isOrganisationAdmin = (membershipResult.data ?? []).some((membership) => membership.role === "organisation_administrator");
  if (!isSystem && !isOrganisationAdmin) return { error: NextResponse.json({ error: "Your role cannot manage maintenance." }, { status: 403 }) };
  return { user: userData.user, isSystem, memberships: membershipResult.data ?? [] };
}

export async function GET() {
  try {
    const context = await getDashboardContext();
    if (!context.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (!canAccessDashboardModule("maintenance", context.role, context.memberships)) {
      return NextResponse.json({ error: "Your role cannot access maintenance records." }, { status: 403 });
    }
    const { data, error } = await context.supabase.from("maintenance_actions").select("id, report_id, organisation_id, title, status, priority, due_date, completed_at, created_at").order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ rows: data ?? [] });
  } catch (error) {
    console.error("Maintenance list failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Maintenance records are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = await authorisedContext(request);
    if (context.error) return context.error;
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Check the maintenance action fields." }, { status: 400 });
    const input = parsed.data;
    if (!context.isSystem && !context.memberships.some((membership) => membership.organisation_id === input.organisationId && membership.role === "organisation_administrator")) {
      return NextResponse.json({ error: "You cannot create maintenance for this organisation." }, { status: 403 });
    }
    const { data, error } = await createSupabaseAdminClient().rpc("create_maintenance_action", {
      p_report_id: input.reportId ?? null,
      p_organisation_id: input.organisationId,
      p_title: input.title,
      p_description: input.description,
      p_priority: input.priority,
      p_due_date: input.dueDate ?? null,
      p_assigned_to: input.assignedTo ?? null,
      p_inspection_finding_id: input.inspectionFindingId ?? null,
      p_drainage_asset_id: input.drainageAssetId ?? null,
      p_actor: context.user.id,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, action: data }, { status: 201 });
  } catch (error) {
    console.error("Maintenance creation failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The maintenance action could not be created." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const context = await authorisedContext(request);
    if (context.error) return context.error;
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Check the maintenance action fields." }, { status: 400 });
    const input = parsed.data;
    const { data, error } = await createSupabaseAdminClient().rpc("update_maintenance_action", {
      p_action_id: input.actionId,
      p_status: input.status,
      p_title: input.title,
      p_description: input.description,
      p_priority: input.priority,
      p_due_date: input.dueDate,
      p_actor: context.user.id,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, action: data });
  } catch (error) {
    console.error("Maintenance update failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The maintenance action could not be updated." }, { status: 503 });
  }
}
