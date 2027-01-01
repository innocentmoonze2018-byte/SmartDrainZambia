import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { firstRelation, pointFromUnknownGeometry } from "@/lib/map-utils";
import { validTrackingHistory } from "@/lib/tracking-response";

export const runtime = "nodejs";

const trackSchema = z.object({
  referenceNumber: z.string().trim().min(4).max(40),
  accessToken: z.string().trim().min(20).max(200).optional().default(""),
});

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  try {
    const parsed = trackSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return privateJson({ error: "Enter a valid report reference and access key." }, 400);
    const { referenceNumber, accessToken } = parsed.data;
    if (!accessToken) return privateJson({ error: "The guest access key is required." }, 401);

    const supabase = createSupabaseAdminClient();
    const hash = createHash("sha256").update(accessToken).digest("hex");
    const { data: report, error } = await supabase
      .from("reports")
      .select("id, reference_number, status, description, location, created_at, incident_categories(name, slug)")
      .eq("reference_number", referenceNumber.toUpperCase())
      .eq("guest_tracking_token_hash", hash)
      .maybeSingle();
    if (error) throw error;
    if (!report) return privateJson({ error: "No report matches that reference and access key." }, 404);

    const { data: history, error: historyError } = await supabase
      .from("status_history")
      .select("previous_status, new_status, explanation, created_at")
      .eq("report_id", report.id)
      .order("created_at", { ascending: true });
    if (historyError) throw historyError;
    if (!validTrackingHistory(history)) return privateJson({ error: "The tracking history could not be confirmed." }, 502);

    const point = pointFromUnknownGeometry(report.location);
    const category = firstRelation<{ name?: string; slug?: string }>(report.incident_categories);
    return privateJson({
      report: {
        referenceNumber: report.reference_number,
        status: report.status,
        description: report.description,
        category: category?.name ?? "Drainage observation",
        latitude: point?.latitude ?? null,
        longitude: point?.longitude ?? null,
        createdAt: report.created_at,
      },
      // Deliberately no reporter identity, contact details, photo paths or
      // staff identity information in the guest tracking response.
      history,
    });
  } catch (error) {
    console.error("Report tracking failed:", error instanceof Error ? error.message : "unknown error");
    return privateJson({ error: "Tracking is temporarily unavailable." }, 503);
  }
}
