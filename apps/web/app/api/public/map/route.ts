import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PublicIncident } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Return only approved, non-sensitive fields for the public GIS layer. */
export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("reports")
      .select("id, reference_number, status, location, created_at, incident_categories!inner(name, slug)")
      .in("status", ["verified", "inspection_assigned", "inspected", "maintenance_recommended", "action_in_progress", "resolution_review", "resolved"])
      .order("created_at", { ascending: false })
      .limit(250);
    if (error) throw error;

    const incidents: PublicIncident[] = (data ?? []).flatMap((report) => {
      const location = report.location as { coordinates?: [number, number] } | null;
      const longitude = location?.coordinates?.[0];
      const latitude = location?.coordinates?.[1];
      if (typeof latitude !== "number" || typeof longitude !== "number") return [];
      const relation = report.incident_categories as unknown as { name?: string; slug?: string } | Array<{ name?: string; slug?: string }> | null;
      const category = Array.isArray(relation) ? relation[0] : relation;
      return [{
        id: report.id,
        reference_number: report.reference_number,
        category: category?.slug ?? "other",
        status: report.status,
        latitude,
        longitude,
        created_at: report.created_at,
        source: "community" as const,
        verification: report.status === "inspected" || report.status === "resolved" ? "inspected" as const : "verified" as const,
      }];
    });
    return NextResponse.json({ incidents, attribution: "© OpenStreetMap contributors" });
  } catch (error) {
    console.error("Public map unavailable:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ incidents: [], attribution: "© OpenStreetMap contributors", unavailable: true });
  }
}
