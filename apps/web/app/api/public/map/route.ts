import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  emptyMapOperationResponse,
  firstRelation,
  isPubliclyApprovableReportStatus,
  normalizeOperationalLayers,
  publicReportStatuses,
  pointFromUnknownGeometry,
  sourceFromRelation,
  verificationFromReportStatus,
  type OperationalLayerItem,
} from "@/lib/map-utils";
import type { PublicIncident } from "@/lib/types";

export const dynamic = "force-dynamic";

const publicSources = new Set(["community", "imported", "modelled"]);

type CategoryRelation = { name?: string; slug?: string };
type AssetRow = {
  id: string;
  name?: string | null;
  asset_type?: string | null;
  location?: unknown;
  verification_status?: string | null;
  confidence_level?: string | null;
  date_collected?: string | null;
  data_sources?: unknown;
};
type AreaRow = {
  id: string;
  name?: string | null;
  level?: string | null;
  boundary?: unknown;
  data_sources?: unknown;
};
type RainfallRow = {
  id: string;
  station_name?: string | null;
  location?: unknown;
  rainfall_mm?: number | string | null;
  observed_at?: string | null;
  verification_status?: string | null;
  data_sources?: unknown;
};

function legacyAssets(items: OperationalLayerItem[]) {
  return items.map((item) => ({
    id: item.id.slice(item.id.indexOf(":") + 1),
    name: item.name,
    geojson: item.geometry,
    verification: item.verification,
  }));
}

/** Return only explicitly approved, non-sensitive fields for public GIS layers.
 * PostGIS geometry is read from the existing columns; no private report point,
 * contact, tracking hash, inspection, or maintenance table is queried. */
export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    const sourceSelect = "data_sources(name, attribution, verification_status, url, licence)";
    const [reportResult, assetResult, areaResult, rainfallResult] = await Promise.all([
      supabase
        .from("reports")
        .select("id, reference_number, status, source, public_map_location, public_map_location_source, public_map_approved_at, created_at, incident_categories!inner(name, slug)")
        .eq("public_map_approved", true)
        .in("status", [...publicReportStatuses])
        .order("created_at", { ascending: false })
        .limit(250),
      // The service role bypasses RLS, so repeat the anonymous policy filters
      // explicitly rather than relying on the database role to protect this route.
      supabase
        .from("drainage_assets")
        .select(`id, name, asset_type, location, verification_status, confidence_level, date_collected, ${sourceSelect}`)
        .in("verification_status", ["verified", "imported"])
        .limit(500),
      supabase
        .from("administrative_areas")
        .select(`id, name, level, boundary, ${sourceSelect}`)
        .limit(100),
      supabase
        .from("rainfall_observations")
        .select(`id, station_name, location, rainfall_mm, observed_at, verification_status, ${sourceSelect}`)
        .eq("verification_status", "verified")
        .order("observed_at", { ascending: false })
        .limit(500),
    ]);
    if (reportResult.error) throw reportResult.error;
    if (assetResult.error) throw assetResult.error;
    if (areaResult.error) throw areaResult.error;
    if (rainfallResult.error) throw rainfallResult.error;

    const incidents: PublicIncident[] = (reportResult.data ?? []).flatMap((report) => {
      const point = pointFromUnknownGeometry(report.public_map_location);
      // Never fall back to the private report point when publication data is absent.
      if (!point || !publicSources.has(report.source) || !isPubliclyApprovableReportStatus(report.status)) return [];
      const category = firstRelation<CategoryRelation>(report.incident_categories);
      return [{
        id: report.id,
        reference_number: report.reference_number,
        category: category?.slug ?? "other",
        status: report.status,
        latitude: point.latitude,
        longitude: point.longitude,
        created_at: report.created_at,
        source: report.source as PublicIncident["source"],
        verification: verificationFromReportStatus(report.status),
        locationSource: report.public_map_location_source === "approximate" ? "approximate" as const : "exact" as const,
        publishedAt: report.public_map_approved_at,
      }];
    });

    const assets = (assetResult.data ?? []) as unknown as AssetRow[];
    const areas = (areaResult.data ?? []) as unknown as AreaRow[];
    const rainfall = (rainfallResult.data ?? []) as unknown as RainfallRow[];
    const records: Parameters<typeof normalizeOperationalLayers>[0] = [
      ...assets.map((asset) => ({
        id: asset.id,
        layer: "assets" as const,
        name: asset.name || asset.asset_type || "Drainage asset",
        geometry: asset.location,
        category: asset.asset_type,
        categoryName: asset.asset_type?.replaceAll("_", " "),
        status: asset.verification_status,
        verification: asset.verification_status === "inspected" ? "inspected" : asset.verification_status === "verified" ? "verified" : "reported",
        quality: asset.confidence_level,
        source: sourceFromRelation(asset.data_sources),
        reportedAt: asset.date_collected,
      })),
      ...areas.map((area) => ({
        id: area.id,
        layer: "boundaries" as const,
        name: area.name || "Administrative area",
        geometry: area.boundary,
        category: area.level,
        categoryName: area.level ? `${area.level} boundary` : "Administrative boundary",
        source: sourceFromRelation(area.data_sources),
      })),
      ...rainfall.map((observation) => ({
        id: observation.id,
        layer: "rainfall" as const,
        name: observation.station_name || "Rainfall observation",
        geometry: observation.location,
        category: "rainfall",
        categoryName: "Rainfall observation",
        status: observation.verification_status,
        verification: "verified" as const,
        source: sourceFromRelation(observation.data_sources),
        observedAt: observation.observed_at,
        rainfallMm: typeof observation.rainfall_mm === "number" ? observation.rainfall_mm : typeof observation.rainfall_mm === "string" ? Number(observation.rainfall_mm) : undefined,
      })),
    ];
    const operations = normalizeOperationalLayers(records);
    // Keep the original fields as a compatibility convenience for existing
    // clients while the explorer uses the normalized layer collection.
    const response = {
      incidents,
      ...operations,
      total: incidents.length + operations.total,
      assets: legacyAssets(operations.layers.assets),
      boundaries: operations.layers.boundaries.map((item) => item.geometry),
      attribution: "Map data: SmartDrain Zambia",
    };
    return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public map unavailable:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ incidents: [], ...emptyMapOperationResponse(), unavailable: true }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
