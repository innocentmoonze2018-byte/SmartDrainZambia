import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseRequestClient } from "@/lib/supabase/request";
import { canAccessDashboardModule, getAssignmentOptionOrganisationIds } from "@/lib/dashboard-access";

export const dynamic = "force-dynamic";

const optionalCoordinate = z.preprocess(
  (value) => value === "" || value === null || value === undefined ? null : value,
  z.coerce.number().finite().nullable().optional(),
);

const actionSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["review", "verify", "reject", "request_info", "assign", "assign_organisation", "publish", "unpublish"]),
  reason: z.string().trim().max(2000).optional().default(""),
  organisationId: z.string().uuid().optional(),
  inspectorId: z.string().uuid().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
  publicLatitude: optionalCoordinate,
  publicLongitude: optionalCoordinate,
  locationSource: z.enum(["exact", "approximate"]).optional().default("exact"),
});

async function authenticatedContext(request: NextRequest) {
  const supabase = await createSupabaseRequestClient(request);
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
  return { supabase, user: userData.user, role: profile?.role as string | undefined };
}

export async function GET(request: NextRequest) {
  try {
    const context = await authenticatedContext(request);
    if (context.error) return context.error;
    if (!canAccessDashboardModule("incidents", context.role)) {
      return NextResponse.json({ error: "Your role cannot access incident management." }, { status: 403 });
    }
    const { data, error } = await context.supabase
      .from("reports")
      .select("id, reference_number, status, description, created_at, location, responsible_organisation_id, public_map_approved, public_map_location_source, incident_categories(name, slug)")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    const incidents = (data ?? []).map((report) => {
      const relation = report.incident_categories as unknown as { name?: string; slug?: string } | Array<{ name?: string; slug?: string }> | null;
      const category = Array.isArray(relation) ? relation[0] : relation;
      const location = report.location as { coordinates?: [number, number] } | null;
      return {
        id: report.id,
        reference_number: report.reference_number,
        status: report.status,
        description: report.description,
        created_at: report.created_at,
        category: category?.slug ?? "other",
        categoryName: category?.name ?? "Drainage observation",
        latitude: location?.coordinates?.[1] ?? null,
        longitude: location?.coordinates?.[0] ?? null,
        responsible_organisation_id: report.responsible_organisation_id,
        public_map_approved: report.public_map_approved,
        public_map_location_source: report.public_map_location_source,
      };
    });
    let organisations: Array<{ id: string; name: string }> = [];
    let inspectors: Array<{ id: string; full_name: string }> = [];
    const admin = createSupabaseAdminClient();
    const isSystem = context.role === "system_administrator";
    let memberships: Array<{ organisation_id: string; role: string }> = [];
    if (!isSystem) {
      const { data: membershipData, error: membershipError } = await admin
        .from("organisation_members")
        .select("organisation_id, role")
        .eq("user_id", context.user.id);
      if (membershipError) throw membershipError;
      memberships = membershipData ?? [];
    }
    const canPublish = isSystem || memberships.some((membership) => membership.role === "organisation_administrator");

    const organisationIds = getAssignmentOptionOrganisationIds(isSystem, memberships);
    const canAssign = organisationIds === null || organisationIds.length > 0;
    if (organisationIds !== null && organisationIds.length === 0) {
      return NextResponse.json({ incidents, organisations: [], inspectors: [], canAssign: false, canPublish });
    }

    const organisationQuery = admin.from("organisations").select("id, name").order("name");
    const organisationResult = organisationIds === null
      ? await organisationQuery
      : await organisationQuery.in("id", organisationIds);
    if (organisationResult.error) throw organisationResult.error;
    organisations = organisationResult.data ?? [];

    if (organisationIds === null) {
      const { data: inspectorData, error: inspectorError } = await admin
        .from("profiles")
        .select("id, full_name")
        .eq("role", "field_inspector")
        .order("full_name");
      if (inspectorError) throw inspectorError;
      inspectors = inspectorData ?? [];
    } else {
      const { data: inspectorMemberships, error: inspectorMembershipError } = await admin
        .from("organisation_members")
        .select("user_id")
        .in("organisation_id", organisationIds)
        .eq("role", "field_inspector");
      if (inspectorMembershipError) throw inspectorMembershipError;
      const inspectorIds = (inspectorMemberships ?? []).map((member) => member.user_id);
      if (inspectorIds.length > 0) {
        const { data: inspectorData, error: inspectorError } = await admin
          .from("profiles")
          .select("id, full_name")
          .in("id", inspectorIds)
          .order("full_name");
        if (inspectorError) throw inspectorError;
        inspectors = inspectorData ?? [];
      }
    }
    return NextResponse.json({ incidents, organisations, inspectors, canAssign, canPublish });
  } catch (error) {
    console.error("Incident list failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Incident records are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = await authenticatedContext(request);
    if (context.error) return context.error;
    if (!canAccessDashboardModule("incidents", context.role)) {
      return NextResponse.json({ error: "Your role cannot access incident management." }, { status: 403 });
    }
    const parsed = actionSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid incident action." }, { status: 400 });
    const input = parsed.data;
    if (["reject", "request_info"].includes(input.action) && input.reason.length < 3) {
      return NextResponse.json({ error: "An explanation is required for this action." }, { status: 400 });
    }
    const admin = createSupabaseAdminClient();
    const { data: report, error: reportError } = await admin.from("reports").select("id, status, responsible_organisation_id, public_map_approved").eq("id", input.id).maybeSingle();
    if (reportError) throw reportError;
    if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });

    const { data: memberships, error: membershipError } = await admin.from("organisation_members").select("organisation_id, role").eq("user_id", context.user.id);
    if (membershipError) throw membershipError;
    const isSystem = context.role === "system_administrator";
    const membership = memberships?.find((member) => member.organisation_id === report.responsible_organisation_id);
    const isOrganisationAdmin = membership?.role === "organisation_administrator";
    const isEngineeringReviewer = membership?.role === "engineering_reviewer";
    const canReview = isSystem || isOrganisationAdmin || isEngineeringReviewer;

    if (input.action === "assign_organisation") {
      if (!isSystem) return NextResponse.json({ error: "Only a system administrator can route a report to an organisation." }, { status: 403 });
      if (!input.organisationId) return NextResponse.json({ error: "Choose an organisation." }, { status: 400 });
      const { error } = await admin.rpc("assign_report_organisation", {
        p_report_id: input.id,
        p_organisation_id: input.organisationId,
        p_actor: context.user.id,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (input.action === "publish" || input.action === "unpublish") {
      if (!isSystem && !isOrganisationAdmin) return NextResponse.json({ error: "Your role cannot change public map publication." }, { status: 403 });
      const { error } = await admin.rpc("set_report_publication", {
        p_report_id: input.id,
        p_approved: input.action === "publish",
        p_public_latitude: input.publicLatitude ?? null,
        p_public_longitude: input.publicLongitude ?? null,
        p_location_source: input.locationSource,
        p_explanation: input.reason || undefined,
        p_actor: context.user.id,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (!canReview) return NextResponse.json({ error: "Your role cannot review this report." }, { status: 403 });
    if (input.action === "assign") {
      if (!isSystem && !isOrganisationAdmin) return NextResponse.json({ error: "You cannot assign inspections." }, { status: 403 });
      if (!input.organisationId) return NextResponse.json({ error: "Choose an organisation for the inspection." }, { status: 400 });
      if (!isSystem && input.organisationId !== report.responsible_organisation_id) return NextResponse.json({ error: "The inspection organisation does not match this report." }, { status: 403 });
      if (report.status !== "verified") return NextResponse.json({ error: "Verify the report before assigning an inspection." }, { status: 400 });
      const { data: inspection, error } = await admin.rpc("assign_inspection", {
        p_report_id: report.id,
        p_organisation_id: input.organisationId,
        p_inspector_id: input.inspectorId || null,
        p_due_date: input.dueDate || null,
        p_actor: context.user.id,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, inspectionId: inspection?.id ?? null });
    }

    const transitions: Record<string, string> = {
      review: "under_review",
      verify: "verified",
      reject: "rejected",
      request_info: "more_information_required",
    };
    const nextStatus = transitions[input.action];
    if (!nextStatus) return NextResponse.json({ error: "Unsupported incident action." }, { status: 400 });
    const { error: transitionError } = await admin.rpc("transition_report_status", {
      p_report_id: report.id,
      p_new_status: nextStatus,
      p_explanation: input.reason || undefined,
      p_actor: context.user.id,
    });
    if (transitionError) return NextResponse.json({ error: transitionError.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Incident action failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The incident action could not be completed." }, { status: 503 });
  }
}
