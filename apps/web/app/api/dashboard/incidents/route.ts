import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseRequestClient } from "@/lib/supabase/request";
import { canAccessDashboardModule, getAssignmentOptionOrganisationIds } from "@/lib/dashboard-access";
import { canAssignIncident, canPublishIncident, canReviewIncident, type DashboardRow } from "@/lib/dashboard-permissions";
import { firstRelation, isPubliclyApprovableReportStatus, pointFromUnknownGeometry, validCoordinatePair } from "@/lib/map-utils";
import { isUuid, singleRpcRecord } from "@/lib/rpc-results";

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
  dueDate: z.string().date().optional().or(z.literal("")),
  publicLatitude: optionalCoordinate,
  publicLongitude: optionalCoordinate,
  locationSource: z.enum(["exact", "approximate"]).optional().default("exact"),
});

type CategoryRelation = { name?: string; slug?: string };

function unconfirmed(message: string) {
  return NextResponse.json({ error: message }, { status: 502 });
}

function validatePublicationCoordinates(input: z.infer<typeof actionSchema>): string | null {
  const hasLatitude = input.publicLatitude !== null && input.publicLatitude !== undefined;
  const hasLongitude = input.publicLongitude !== null && input.publicLongitude !== undefined;
  if (hasLatitude !== hasLongitude) return "Supply both public coordinates or neither.";
  if (hasLatitude && !validCoordinatePair(input.publicLatitude, input.publicLongitude)) return "Enter valid public coordinates.";
  if (input.action === "publish" && input.locationSource === "approximate" && !hasLatitude) {
    return "Approximate publication requires separately supplied coordinates.";
  }
  return null;
}

function samePoint(point: { latitude: number; longitude: number }, latitude: number, longitude: number): boolean {
  return Math.abs(point.latitude - latitude) < 0.0000001 && Math.abs(point.longitude - longitude) < 0.0000001;
}

async function authenticatedContext(request: NextRequest) {
  const supabase = await createSupabaseRequestClient(request);
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
  if (profileError) throw profileError;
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

    const isSystem = context.role === "system_administrator";
    let memberships: Array<{ organisation_id: string; role: string }> = [];
    if (!isSystem) {
      const admin = createSupabaseAdminClient();
      const { data: membershipData, error: membershipError } = await admin
        .from("organisation_members")
        .select("organisation_id, role")
        .eq("user_id", context.user.id);
      if (membershipError) throw membershipError;
      memberships = membershipData ?? [];
    }

    const incidents = (data ?? []).map((report) => {
      const category = firstRelation<CategoryRelation>(report.incident_categories);
      const point = pointFromUnknownGeometry(report.location);
      const accessRow = report as DashboardRow;
      return {
        id: report.id,
        reference_number: report.reference_number,
        status: report.status,
        description: report.description,
        created_at: report.created_at,
        category: category?.slug ?? "other",
        categoryName: category?.name ?? "Drainage observation",
        latitude: point?.latitude ?? null,
        longitude: point?.longitude ?? null,
        responsible_organisation_id: report.responsible_organisation_id,
        public_map_approved: report.public_map_approved,
        public_map_location_source: report.public_map_location_source,
        can_review: canReviewIncident(accessRow, context.role, memberships),
        can_assign: canAssignIncident(accessRow, context.role, memberships),
        can_publish: canPublishIncident(accessRow, context.role, memberships),
      };
    });

    const organisationIds = getAssignmentOptionOrganisationIds(isSystem, memberships);
    const canAssign = organisationIds === null || organisationIds.length > 0;
    const canPublish = isSystem || memberships.some((membership) => membership.role === "organisation_administrator");
    let organisations: Array<{ id: string; name: string }> = [];
    let inspectors: Array<{ id: string; full_name: string }> = [];
    if (organisationIds !== null && organisationIds.length === 0) {
      return NextResponse.json({ incidents, organisations, inspectors, canAssign: false, canPublish });
    }

    const admin = createSupabaseAdminClient();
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
    return NextResponse.json({ incidents, organisations, inspectors, canAssign, canPublish }, { headers: { "Cache-Control": "no-store", "Vary": "Cookie, Authorization" } });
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
    const parsed = actionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid incident action." }, { status: 400 });
    const input = parsed.data;
    const coordinateError = validatePublicationCoordinates(input);
    if (coordinateError) return NextResponse.json({ error: coordinateError }, { status: 400 });
    if (["reject", "request_info"].includes(input.action) && input.reason.length < 3) {
      return NextResponse.json({ error: "An explanation is required for this action." }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();
    const { data: report, error: reportError } = await admin.from("reports").select("id, status, responsible_organisation_id, public_map_approved, location, public_map_location, public_map_location_source").eq("id", input.id).maybeSingle();
    if (reportError) throw reportError;
    if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });

    const { data: memberships, error: membershipError } = await admin.from("organisation_members").select("organisation_id, role").eq("user_id", context.user.id);
    if (membershipError) throw membershipError;
    const accessRow = report as DashboardRow;
    const isSystem = context.role === "system_administrator";
    const canReview = canReviewIncident(accessRow, context.role, memberships ?? []);

    if (input.action === "assign_organisation") {
      if (!isSystem) return NextResponse.json({ error: "Only a system administrator can route a report to an organisation." }, { status: 403 });
      if (!input.organisationId) return NextResponse.json({ error: "Choose an organisation." }, { status: 400 });
      const { data: result, error } = await admin.rpc("assign_report_organisation", {
        p_report_id: input.id,
        p_organisation_id: input.organisationId,
        p_actor: context.user.id,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      const row = singleRpcRecord(result);
      if (!row || row.id !== input.id || row.responsible_organisation_id !== input.organisationId) {
        return unconfirmed("The database did not confirm the organisation assignment. Refresh the incident queue before retrying.");
      }
      return NextResponse.json({ ok: true, reportId: row.id, organisationId: row.responsible_organisation_id });
    }

    if (input.action === "publish" || input.action === "unpublish") {
      if (!canPublishIncident(accessRow, context.role, memberships ?? [])) {
        return NextResponse.json({ error: "Your role cannot change public map publication for this report." }, { status: 403 });
      }
      const approved = input.action === "publish";
      if (approved && !isPubliclyApprovableReportStatus(report.status)) {
        return NextResponse.json({ error: "This report is not eligible for public publication." }, { status: 400 });
      }
      const { data: result, error } = await admin.rpc("set_report_publication", {
        p_report_id: report.id,
        p_approved: approved,
        p_public_latitude: input.publicLatitude ?? null,
        p_public_longitude: input.publicLongitude ?? null,
        p_location_source: input.locationSource,
        p_explanation: input.reason || undefined,
        p_actor: context.user.id,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      const row = singleRpcRecord(result);
      if (!row || row.id !== report.id || row.public_map_approved !== approved) {
        return unconfirmed("The database did not confirm the publication change. Refresh the incident queue before retrying.");
      }
      if (approved) {
        const point = pointFromUnknownGeometry(row.public_map_location);
        if (!point || row.public_map_location_source !== input.locationSource) {
          return unconfirmed("The database did not confirm the approved public location. Refresh the incident queue before retrying.");
        }
        if (input.publicLatitude !== null && input.publicLatitude !== undefined && input.publicLongitude !== null && input.publicLongitude !== undefined && !samePoint(point, input.publicLatitude, input.publicLongitude)) {
          return unconfirmed("The approved public coordinates do not match the supplied location. Refresh the incident queue before retrying.");
        }
      } else if (row.public_map_location !== null) {
        return unconfirmed("The database did not remove the public location. Refresh the incident queue before retrying.");
      }
      return NextResponse.json({ ok: true, published: approved });
    }

    if (!canReview) return NextResponse.json({ error: "Your role cannot review this report." }, { status: 403 });
    if (input.action === "assign") {
      if (!canAssignIncident(accessRow, context.role, memberships ?? [])) {
        return NextResponse.json({ error: "You cannot assign inspections for this report." }, { status: 403 });
      }
      if (!input.organisationId) return NextResponse.json({ error: "Choose an organisation for the inspection." }, { status: 400 });
      if (!isSystem && input.organisationId !== report.responsible_organisation_id) return NextResponse.json({ error: "The inspection organisation does not match this report." }, { status: 403 });
      if (report.status !== "verified") return NextResponse.json({ error: "Verify the report before assigning an inspection." }, { status: 400 });
      if (input.inspectorId) {
        const { data: inspectorMembership, error: inspectorMembershipError } = await admin
          .from("organisation_members")
          .select("user_id")
          .eq("organisation_id", input.organisationId)
          .eq("user_id", input.inspectorId)
          .eq("role", "field_inspector")
          .maybeSingle();
        if (inspectorMembershipError) throw inspectorMembershipError;
        if (!inspectorMembership) return NextResponse.json({ error: "Choose an inspector assigned to this organisation." }, { status: 400 });
      }
      const { data: result, error } = await admin.rpc("assign_inspection", {
        p_report_id: report.id,
        p_organisation_id: input.organisationId,
        p_inspector_id: input.inspectorId || null,
        p_due_date: input.dueDate || null,
        p_actor: context.user.id,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      const row = singleRpcRecord(result);
      if (!row || !isUuid(row.id) || row.report_id !== report.id || row.organisation_id !== input.organisationId || row.status !== "assigned") {
        return unconfirmed("The database did not confirm the inspection assignment. Refresh the incident queue before retrying.");
      }
      const { data: updatedReport, error: updatedReportError } = await admin.from("reports").select("status").eq("id", report.id).maybeSingle();
      if (updatedReportError) throw updatedReportError;
      if (!updatedReport || updatedReport.status !== "inspection_assigned") {
        return unconfirmed("The linked report workflow was not confirmed. Refresh the incident queue before retrying.");
      }
      return NextResponse.json({ ok: true, inspectionId: row.id });
    }

    const transitions: Record<string, string> = {
      review: "under_review",
      verify: "verified",
      reject: "rejected",
      request_info: "more_information_required",
    };
    const nextStatus = transitions[input.action];
    if (!nextStatus) return NextResponse.json({ error: "Unsupported incident action." }, { status: 400 });
    const { data: result, error: transitionError } = await admin.rpc("transition_report_status", {
      p_report_id: report.id,
      p_new_status: nextStatus,
      p_explanation: input.reason || undefined,
      p_actor: context.user.id,
    });
    if (transitionError) return NextResponse.json({ error: transitionError.message }, { status: 400 });
    const row = singleRpcRecord(result);
    if (!row || row.id !== report.id || row.status !== nextStatus) {
      return unconfirmed("The database did not confirm the status change. Refresh the incident queue before retrying.");
    }
    return NextResponse.json({ ok: true, status: row.status });
  } catch (error) {
    console.error("Incident action failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The incident action could not be completed." }, { status: 503 });
  }
}
