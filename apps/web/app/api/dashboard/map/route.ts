import { NextResponse } from "next/server";
import type { Geometry } from "geojson";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PublicIncident } from "@/lib/types";
import type { MapAsset } from "@/components/drainage-map";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const [reportResult, assetResult, areaResult] = await Promise.all([
      supabase.from("reports").select("id, reference_number, status, location, created_at, incident_categories(name, slug)").order("created_at", { ascending: false }).limit(500),
      supabase.from("drainage_assets").select("id, name, asset_type, location, verification_status").limit(500),
      supabase.from("administrative_areas").select("boundary").limit(100),
    ]);
    if (reportResult.error) throw reportResult.error;
    if (assetResult.error) throw assetResult.error;
    if (areaResult.error) throw areaResult.error;

    const incidents: PublicIncident[] = (reportResult.data ?? []).flatMap((report) => {
      const location = report.location as { coordinates?: [number, number] } | null;
      const longitude = location?.coordinates?.[0];
      const latitude = location?.coordinates?.[1];
      if (typeof latitude !== "number" || typeof longitude !== "number") return [];
      const relation = report.incident_categories as unknown as { slug?: string } | Array<{ slug?: string }> | null;
      const category = Array.isArray(relation) ? relation[0] : relation;
      return [{ id: report.id, reference_number: report.reference_number, category: category?.slug ?? "other", status: report.status, latitude, longitude, created_at: report.created_at, source: "community" as const, verification: ["inspected", "resolved"].includes(report.status) ? "inspected" as const : "verified" as const }];
    });
    const assets: MapAsset[] = (assetResult.data ?? []).flatMap((asset) => {
      const location = asset.location as Geometry | null;
      return [{ id: asset.id, name: asset.name ?? undefined, asset_type: asset.asset_type ?? undefined, geojson: location ?? undefined, verification: asset.verification_status ?? undefined }];
    });
    const boundaries = (areaResult.data ?? []).flatMap((area) => area.boundary ? [area.boundary as unknown as Geometry] : []);
    return NextResponse.json({ incidents, assets, boundaries });
  } catch (error) {
    console.error("Dashboard map failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The workspace map is temporarily unavailable." }, { status: 503 });
  }
}
