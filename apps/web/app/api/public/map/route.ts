import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PublicIncident } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Public map data is deliberately projected through a server-only allowlist.
 * Reports remain private at the database level; only approved, non-sensitive
 * fields are returned here.
 */
export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("reports")
      .select("id, reference_number, category, status, description, location, created_at")
      .in("status", ["verified", "inspection_assigned", "inspected", "maintenance_recommended", "action_in_progress", "resolution_review", "resolved"])
      .order("created_at", { ascending: false })
      .limit(250);

    if (error) throw error;

    const incidents: PublicIncident[] = (data ?? []).flatMap((report) => {
      const location = report.location as { coordinates?: [number, number] } | null;
      const longitude = location?.coordinates?.[0];
      const latitude = location?.coordinates?.[1];
      if (typeof latitude !== "number" || typeof longitude !== "number") return [];
      return [{
        id: report.id,
        reference_number: report.reference_number,
        category: String(report.category).replaceAll("_", " "),
        status: report.status,
        description: report.description,
        latitude,
        longitude,
        created_at: report.created_at,
        source: "community" as const,
        verification: report.status === "inspected" || report.status === "resolved" ? "inspected" as const : "verified" as const,
      }];
    });

    return NextResponse.json({ incidents, attribution: "© OpenStreetMap contributors" });
  } catch (error) {
    // An unconfigured or unavailable backend must not fabricate public records.
    console.error("Public map unavailable:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ incidents: [], attribution: "© OpenStreetMap contributors", unavailable: true });
  }
}
