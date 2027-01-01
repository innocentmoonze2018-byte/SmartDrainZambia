import { NextResponse } from "next/server";
import type { Geometry } from "geojson";
import { canAccessDashboardModule } from "@/lib/dashboard-access";
import { getDashboardContext } from "@/lib/dashboard-auth";
import {
  emptyMapOperationResponse,
  firstRelation,
  geometryBounds,
  geometryFromUnknown,
  normalizeOperationalLayers,
  pointFromUnknownGeometry,
  sourceFromRelation,
  verificationFromReportStatus,
  type OperationalLayerItem,
} from "@/lib/map-utils";
import type { PublicIncident } from "@/lib/types";

export const dynamic = "force-dynamic";

const sourceSelect = "data_sources(name, attribution, verification_status, url, licence)";
const publicSources = new Set(["community", "imported", "modelled"]);

type CategoryRelation = { name?: string; slug?: string };
type ReportRow = {
  id: string;
  reference_number: string;
  status: string;
  description?: string;
  source?: string;
  location?: unknown;
  location_source?: string;
  location_accuracy_m?: number | null;
  created_at: string;
  incident_categories?: unknown;
};
type AssetRow = {
  id: string;
  asset_code?: string;
  name?: string | null;
  asset_type?: string | null;
  location?: unknown;
  verification_status?: string | null;
  confidence_level?: string | null;
  date_collected?: string | null;
  data_sources?: unknown;
};
type AreaRow = { id: string; name?: string | null; level?: string | null; boundary?: unknown; data_sources?: unknown };
type RainfallRow = {
  id: string;
  station_name?: string | null;
  location?: unknown;
  rainfall_mm?: number | string | null;
  observed_at?: string | null;
  verification_status?: string | null;
  data_sources?: unknown;
};
type RelatedReport = {
  reference_number?: string;
  location?: unknown;
  created_at?: string;
  incident_categories?: unknown;
};
type RelatedAsset = { name?: string | null; asset_type?: string | null; location?: unknown; data_sources?: unknown };
type InspectionRow = {
  id: string;
  status: string;
  scheduled_for?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at?: string;
  reports?: unknown;
  drainage_assets?: unknown;
};
type MaintenanceRow = {
  id: string;
  title: string;
  status: string;
  priority?: string | null;
  due_date?: string | null;
  completed_at?: string | null;
  created_at?: string;
  reports?: unknown;
  drainage_assets?: unknown;
};

function categoryFromReport(report: RelatedReport | null): CategoryRelation | null {
  return firstRelation<CategoryRelation>(report?.incident_categories);
}

function relatedGeometry(asset: RelatedAsset | null, report: RelatedReport | null): unknown {
  const assetGeometry = geometryFromUnknown(asset?.location);
  return assetGeometry && geometryBounds(assetGeometry) ? assetGeometry : report?.location;
}

function legacyAssets(items: OperationalLayerItem[]) {
  return items.map((item) => ({
    id: item.id.slice(item.id.indexOf(":") + 1),
    name: item.name,
    asset_type: item.category ?? undefined,
    geojson: item.geometry,
    verification: item.verification,
  }));
}

export async function GET() {
  try {
    const context = await getDashboardContext();
    if (!context.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (!canAccessDashboardModule("map", context.role, context.memberships)) {
      return NextResponse.json({ error: "Your role cannot access the workspace map." }, { status: 403 });
    }
    const supabase = context.supabase;
    // These are user-scoped queries, not service-role queries. RLS therefore
    // limits both the rows and every joined operational relation.
    const [reportResult, assetResult, areaResult, inspectionResult, maintenanceResult, rainfallResult] = await Promise.all([
      supabase.from("reports").select("id, reference_number, status, description, source, location, location_source, location_accuracy_m, created_at, incident_categories(name, slug)").order("created_at", { ascending: false }).limit(500),
      supabase.from("drainage_assets").select(`id, asset_code, name, asset_type, location, verification_status, confidence_level, date_collected, ${sourceSelect}`).limit(500),
      supabase.from("administrative_areas").select(`id, name, level, boundary, ${sourceSelect}`).limit(100),
      supabase.from("inspections").select(`id, status, scheduled_for, started_at, completed_at, created_at, reports(reference_number, location, created_at, incident_categories(name, slug)), drainage_assets(name, asset_type, location, ${sourceSelect})`).limit(500),
      supabase.from("maintenance_actions").select(`id, title, status, priority, due_date, completed_at, created_at, reports(reference_number, location, created_at, incident_categories(name, slug)), drainage_assets(name, asset_type, location, ${sourceSelect})`).limit(500),
      supabase.from("rainfall_observations").select(`id, station_name, location, rainfall_mm, observed_at, verification_status, ${sourceSelect}`).order("observed_at", { ascending: false }).limit(500),
    ]);
    for (const result of [reportResult, assetResult, areaResult, inspectionResult, maintenanceResult, rainfallResult]) {
      if (result.error) throw result.error;
    }

    const incidents: PublicIncident[] = ((reportResult.data ?? []) as unknown as ReportRow[]).flatMap((report) => {
      const point = pointFromUnknownGeometry(report.location);
      if (!point || !report.source || !publicSources.has(report.source)) return [];
      const category = firstRelation<CategoryRelation>(report.incident_categories);
      const locationSource = report.location_source === "gps" || report.location_source === "manual" || report.location_source === "approximate" ? report.location_source : "exact";
      return [{
        id: report.id,
        reference_number: report.reference_number,
        category: category?.slug ?? "other",
        status: report.status,
        description: report.description,
        latitude: point.latitude,
        longitude: point.longitude,
        created_at: report.created_at,
        source: report.source as PublicIncident["source"],
        verification: verificationFromReportStatus(report.status),
        locationSource,
        locationAccuracy: typeof report.location_accuracy_m === "number" && Number.isFinite(report.location_accuracy_m) ? report.location_accuracy_m : null,
      }];
    });

    const assets = (assetResult.data ?? []) as unknown as AssetRow[];
    const areas = (areaResult.data ?? []) as unknown as AreaRow[];
    const inspections = (inspectionResult.data ?? []) as unknown as InspectionRow[];
    const maintenance = (maintenanceResult.data ?? []) as unknown as MaintenanceRow[];
    const rainfall = (rainfallResult.data ?? []) as unknown as RainfallRow[];
    const records: Parameters<typeof normalizeOperationalLayers>[0] = [
      ...assets.map((asset) => ({
        id: asset.id,
        layer: "assets" as const,
        name: asset.name || asset.asset_code || asset.asset_type || "Drainage asset",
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
      ...inspections.flatMap((inspection) => {
        const report = firstRelation<RelatedReport>(inspection.reports);
        const asset = firstRelation<RelatedAsset>(inspection.drainage_assets);
        const geometry = relatedGeometry(asset, report);
        if (!geometryFromUnknown(geometry)) return [];
        const category = categoryFromReport(report);
        return [{
          id: inspection.id,
          layer: "inspections" as const,
          name: report?.reference_number ? `Inspection · ${report.reference_number}` : "Field inspection",
          referenceNumber: report?.reference_number,
          geometry,
          category: category?.slug ?? "inspection",
          categoryName: category?.name ?? "Field inspection",
          status: inspection.status,
          verification: inspection.status === "completed" ? "inspected" : "verified",
          source: sourceFromRelation(asset?.data_sources),
          reportedAt: report?.created_at,
          inspectedAt: inspection.completed_at ?? inspection.started_at ?? inspection.created_at,
          dueDate: inspection.scheduled_for,
        }];
      }),
      ...maintenance.flatMap((action) => {
        const report = firstRelation<RelatedReport>(action.reports);
        const asset = firstRelation<RelatedAsset>(action.drainage_assets);
        const geometry = relatedGeometry(asset, report);
        if (!geometryFromUnknown(geometry)) return [];
        const category = categoryFromReport(report);
        return [{
          id: action.id,
          layer: "maintenance" as const,
          name: action.title,
          referenceNumber: report?.reference_number,
          geometry,
          category: category?.slug ?? "maintenance",
          categoryName: category?.name ?? "Maintenance action",
          status: action.status,
          verification: action.status === "completed" ? "inspected" : "verified",
          source: sourceFromRelation(asset?.data_sources),
          reportedAt: report?.created_at ?? action.created_at,
          inspectedAt: action.completed_at,
          dueDate: action.due_date,
          priority: action.priority,
        }];
      }),
      ...rainfall.map((observation) => ({
        id: observation.id,
        layer: "rainfall" as const,
        name: observation.station_name || "Rainfall observation",
        geometry: observation.location,
        category: "rainfall",
        categoryName: "Rainfall observation",
        status: observation.verification_status,
        verification: observation.verification_status === "verified" ? "verified" : "reported",
        source: sourceFromRelation(observation.data_sources),
        observedAt: observation.observed_at,
        rainfallMm: typeof observation.rainfall_mm === "number" ? observation.rainfall_mm : typeof observation.rainfall_mm === "string" ? Number(observation.rainfall_mm) : undefined,
      })),
    ];
    const operations = normalizeOperationalLayers(records);
    const boundaries: Geometry[] = operations.layers.boundaries.map((item) => item.geometry);
    return NextResponse.json({
      incidents,
      ...operations,
      total: incidents.length + operations.total,
      assets: legacyAssets(operations.layers.assets),
      boundaries,
      attribution: "Map data: SmartDrain Zambia",
    }, { headers: { "Cache-Control": "no-store", "Vary": "Cookie, Authorization" } });
  } catch (error) {
    console.error("Dashboard map failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The workspace map is temporarily unavailable.", ...emptyMapOperationResponse() }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
