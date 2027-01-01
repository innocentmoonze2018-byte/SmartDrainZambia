import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { validCoordinatePair } from "@/lib/map-utils";
import type { PublicIncident } from "@/lib/types";

export const dynamic = "force-dynamic";

const publicStatuses = ["verified", "inspection_assigned", "inspected", "maintenance_recommended", "action_in_progress", "resolution_review", "resolved"];

/** Return only explicitly approved, non-sensitive fields for the public GIS layer. */
export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("reports")
      .select("id, reference_number, status, source, public_map_location, public_map_location_source, public_map_approved_at, created_at, incident_categories!inner(name, slug), inspections(status)")
      .eq("public_map_approved", true)
      .in("status", publicStatuses)
      .order("created_at", { ascending: false })
      .limit(250);
    if (error) throw error;

    const incidents: PublicIncident[] = (data ?? []).flatMap((report) => {
      const location = report.public_map_location as { coordinates?: [number, number] } | null;
      const longitude = location?.coordinates?.[0];
      const latitude = location?.coordinates?.[1];
      // Never fall back to the private report point when publication data is absent.
      if (typeof latitude !== "number" || typeof longitude !== "number" || !validCoordinatePair(latitude, longitude)) return [];
      const relation = report.incident_categories as unknown as { name?: string; slug?: string } | Array<{ name?: string; slug?: string }> | null;
      const category = Array.isArray(relation) ? relation[0] : relation;
      const inspectionRelations = report.inspections as unknown as Array<{ status?: string }> | { status?: string } | null;
      const inspectionList = Array.isArray(inspectionRelations) ? inspectionRelations : inspectionRelations ? [inspectionRelations] : [];
      const hasCompletedInspection = inspectionList.some((inspection) => inspection.status === "completed");
      return [{
        id: report.id,
        reference_number: report.reference_number,
        category: category?.slug ?? "other",
        status: report.status,
        latitude,
        longitude,
        created_at: report.created_at,
        source: report.source ?? "community",
        verification: hasCompletedInspection ? "inspected" as const : "verified" as const,
        locationSource: report.public_map_location_source === "approximate" ? "approximate" as const : "exact" as const,
        publishedAt: report.public_map_approved_at,
      }];
    });
    return NextResponse.json({ incidents, attribution: "Map data: SmartDrain Zambia" });
  } catch (error) {
    console.error("Public map unavailable:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ incidents: [], attribution: "Map data: SmartDrain Zambia", unavailable: true }, { status: 503 });
  }
}
