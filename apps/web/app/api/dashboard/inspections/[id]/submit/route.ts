import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseRequestClient } from "@/lib/supabase/request";
import { isUuid, singleRpcRecord } from "@/lib/rpc-results";

const findingSchema = z.object({
  conditionRating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  defectClassification: z.string().trim().max(500).optional().default(""),
  fieldNotes: z.string().trim().max(10000).optional().default(""),
  recommendations: z.string().trim().max(10000).optional().default(""),
  photoPaths: z.array(z.string().max(1000)).max(20).optional().default([]),
});

function unconfirmed(message: string) {
  return NextResponse.json({ error: message }, { status: 502 });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) {
      return NextResponse.json({ error: "Invalid inspection identifier." }, { status: 400 });
    }
    const supabase = await createSupabaseRequestClient(request);
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const [inspectionResult, profileResult] = await Promise.all([
      supabase.from("inspections").select("id, report_id, inspector_id, organisation_id, status").eq("id", id).maybeSingle(),
      supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle(),
    ]);
    if (inspectionResult.error) throw inspectionResult.error;
    if (profileResult.error) throw profileResult.error;
    const inspection = inspectionResult.data;
    if (!inspection) return NextResponse.json({ error: "Inspection not found or not visible to your account." }, { status: 404 });
    if (inspection.status === "cancelled") {
      return NextResponse.json({ error: "Cancelled inspections cannot be submitted." }, { status: 409 });
    }
    if (!["assigned", "in_progress"].includes(inspection.status)) {
      return NextResponse.json({ error: "Only an active inspection can be submitted." }, { status: 409 });
    }

    const { data: membership, error: assignmentError } = await supabase
      .from("organisation_members")
      .select("role")
      .eq("organisation_id", inspection.organisation_id)
      .eq("user_id", userData.user.id)
      .maybeSingle();
    if (assignmentError) throw assignmentError;
    const isSystemAdmin = profileResult.data?.role === "system_administrator";
    const canSubmit = isSystemAdmin
      || membership?.role === "organisation_administrator"
      || (inspection.inspector_id === userData.user.id && membership?.role === "field_inspector");
    if (!canSubmit) {
      return NextResponse.json({ error: "Only the assigned inspector, an organisation administrator or a system administrator can submit this inspection." }, { status: 403 });
    }

    const parsed = findingSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Check the inspection findings." }, { status: 400 });
    const input = parsed.data;
    if (input.photoPaths.some((path) => !path.startsWith(`${id}/`) || path.includes(".."))) {
      return NextResponse.json({ error: "Inspection photographs must belong to this inspection." }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();
    const { data: finding, error: rpcError } = await admin.rpc("submit_inspection_finding", {
      p_inspection_id: id,
      p_condition_rating: input.conditionRating ?? null,
      p_defect_classification: input.defectClassification || null,
      p_field_notes: input.fieldNotes,
      p_recommendations: input.recommendations || null,
      p_photo_paths: input.photoPaths,
      p_actor: userData.user.id,
    });
    if (rpcError) return NextResponse.json({ error: rpcError.message }, { status: 400 });
    const findingRow = singleRpcRecord(finding);
    const findingMatches = findingRow !== null
      && findingRow.inspection_id === id
      && findingRow.condition_rating === (input.conditionRating ?? null)
      && findingRow.defect_classification === (input.defectClassification || null)
      && findingRow.field_notes === input.fieldNotes
      && findingRow.recommendations === (input.recommendations || null)
      && JSON.stringify(findingRow.photo_paths ?? []) === JSON.stringify(input.photoPaths);
    if (!findingRow || !isUuid(findingRow.id) || !findingMatches) {
      return unconfirmed("The database did not confirm the inspection finding. Refresh the inspection before retrying.");
    }

    // The RPC returns the finding, not the updated inspection/report. Read both
    // back so a cancelled or otherwise inconsistent workflow cannot be reported
    // as a successful completion.
    const [savedInspectionResult, savedReportResult] = await Promise.all([
      admin.from("inspections").select("id, report_id, status").eq("id", id).maybeSingle(),
      admin.from("reports").select("id, status").eq("id", inspection.report_id).maybeSingle(),
    ]);
    if (savedInspectionResult.error) throw savedInspectionResult.error;
    if (savedReportResult.error) throw savedReportResult.error;
    const savedInspection = savedInspectionResult.data;
    const savedReport = savedReportResult.data;
    if (!savedInspection || savedInspection.id !== id || savedInspection.report_id !== inspection.report_id || savedInspection.status !== "completed"
      || !savedReport || savedReport.id !== inspection.report_id || savedReport.status !== "inspected") {
      return unconfirmed("The linked inspection and report workflow were not confirmed. Refresh the record list before retrying.");
    }
    return NextResponse.json({ ok: true, findingId: findingRow.id, inspectionStatus: savedInspection.status });
  } catch (error) {
    console.error("Inspection submission failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The inspection could not be submitted." }, { status: 503 });
  }
}
