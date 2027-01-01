import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
    const supabase = await createSupabaseServerClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const { data: inspection, error: inspectionError } = await supabase.from("inspections").select("id, report_id, inspector_id, organisation_id, status").eq("id", id).maybeSingle();
    if (inspectionError) throw inspectionError;
    if (!inspection) return NextResponse.json({ error: "Inspection not found." }, { status: 404 });
    const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
    if (profileError) throw profileError;
    const isSystemAdmin = profile?.role === "system_administrator";
    if (inspection.inspector_id !== userData.user.id && !isSystemAdmin) {
      return NextResponse.json({ error: "Only the assigned inspector or a system administrator can submit this inspection." }, { status: 403 });
    }
    if (inspection.inspector_id === userData.user.id && !isSystemAdmin) {
      const { data: membership, error: membershipError } = await supabase
        .from("organisation_members")
        .select("role")
        .eq("organisation_id", inspection.organisation_id)
        .eq("user_id", userData.user.id)
        .eq("role", "field_inspector")
        .maybeSingle();
      if (membershipError) throw membershipError;
      if (!membership) return NextResponse.json({ error: "Your inspector assignment is no longer active." }, { status: 403 });
    }
    const parsed = findingSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Check the inspection findings." }, { status: 400 });
    const input = parsed.data;
    const admin = createSupabaseAdminClient();
    const { data: finding, error: findingError } = await admin.from("inspection_findings").insert({
      inspection_id: id,
      condition_rating: input.conditionRating,
      defect_classification: input.defectClassification || null,
      field_notes: input.fieldNotes,
      recommendations: input.recommendations || null,
      photo_paths: input.photoPaths,
    }).select("id").single();
    if (findingError) throw findingError;
    const { error: updateError } = await admin.from("inspections").update({ status: "completed", completed_at: new Date().toISOString(), field_notes: input.fieldNotes }).eq("id", id);
    if (updateError) {
      await admin.from("inspection_findings").delete().eq("id", finding.id);
      throw updateError;
    }
    if (inspection.status !== "completed") {
      const { error: transitionError } = await admin.rpc("transition_report_status", {
        p_report_id: inspection.report_id,
        p_new_status: "inspected",
        p_explanation: "Field inspection submitted",
        p_actor: userData.user.id,
      });
      if (transitionError) {
        await admin.from("inspection_findings").delete().eq("id", finding.id);
        await admin.from("inspections").update({ status: "assigned", completed_at: null }).eq("id", id);
        return NextResponse.json({ error: transitionError.message }, { status: 400 });
      }
    }
    return NextResponse.json({ ok: true, findingId: finding.id });
  } catch (error) {
    console.error("Inspection submission failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The inspection could not be submitted." }, { status: 503 });
  }
}
