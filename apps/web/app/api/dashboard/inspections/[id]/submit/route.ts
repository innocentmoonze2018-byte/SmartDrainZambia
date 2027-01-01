import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseRequestClient } from "@/lib/supabase/request";

const findingSchema = z.object({
  conditionRating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  defectClassification: z.string().trim().max(500).optional().default(""),
  fieldNotes: z.string().trim().max(10000).optional().default(""),
  recommendations: z.string().trim().max(10000).optional().default(""),
  photoPaths: z.array(z.string().max(1000)).max(20).optional().default([]),
});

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

    const parsed = findingSchema.safeParse(await request.json());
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
    return NextResponse.json({ ok: true, findingId: finding?.id ?? null, inspectionStatus: "completed" });
  } catch (error) {
    console.error("Inspection submission failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The inspection could not be submitted." }, { status: 503 });
  }
}
