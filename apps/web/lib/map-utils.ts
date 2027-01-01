import type { Geometry, Position } from "geojson";

export type MapVerification = "reported" | "verified" | "inspected";
export type OperationalLayerKey = "assets" | "boundaries" | "inspections" | "maintenance" | "rainfall";
export type LocationContext = "public" | "operational";

/** Describe how a point was sourced without calling every non-approximate point exact. */
export function locationSourceLabel(source?: string | null, context: LocationContext = "public"): string {
  if (source === "approximate") return context === "public" ? "Approximate public location" : "Approximate reported location";
  if (source === "gps") return "GPS-captured location";
  if (source === "manual") return "Manually selected location";
  if (source === "exact") return context === "public" ? "Exact published location" : "Exact reported location";
  return "Location precision not supplied";
}

export type MapDataSource = {
  name: string;
  attribution: string;
  verificationStatus?: string;
  url?: string;
  licence?: string;
};

/** A real PostGIS feature returned to an authorised or public map client. */
export type OperationalLayerItem = {
  id: string;
  layer: OperationalLayerKey;
  name: string;
  geometry: Geometry;
  referenceNumber?: string;
  status?: string;
  category?: string | null;
  categoryName?: string;
  verification?: string;
  quality?: string;
  source?: MapDataSource | null;
  reportedAt?: string | null;
  inspectedAt?: string | null;
  observedAt?: string | null;
  dueDate?: string | null;
  priority?: string;
  rainfallMm?: number;
  locationSource?: string;
};

export type MapOperationResponse = {
  layers: Record<OperationalLayerKey, OperationalLayerItem[]>;
  availableLayers: OperationalLayerKey[];
  sources: MapDataSource[];
  total: number;
  attribution: string;
};

/** Public report states are also the states accepted by the publication RPC. */
export const publicReportStatuses = [
  "verified",
  "inspection_assigned",
  "inspected",
  "maintenance_recommended",
  "action_in_progress",
  "resolution_review",
  "resolved",
] as const;

/** Supabase represents one-to-one relations as an object in some responses and
 * an array in others. Normalize only that transport difference. */
export function firstRelation<T>(value: unknown): T | null {
  if (Array.isArray(value)) return value.length ? value[0] as T : null;
  return value && typeof value === "object" ? value as T : null;
}

/** Whitelist public-safe source metadata; never pass through a whole joined row. */
export function sourceFromRelation(value: unknown): MapDataSource | null {
  const relation = firstRelation<{
    name?: unknown;
    attribution?: unknown;
    verification_status?: unknown;
    url?: unknown;
    licence?: unknown;
  }>(value);
  if (!relation || typeof relation.attribution !== "string" || !relation.attribution.trim()) return null;
  return {
    name: typeof relation.name === "string" && relation.name.trim() ? relation.name : relation.attribution,
    attribution: relation.attribution,
    verificationStatus: typeof relation.verification_status === "string" ? relation.verification_status : undefined,
    url: typeof relation.url === "string" && relation.url.startsWith("https://") ? relation.url : undefined,
    licence: typeof relation.licence === "string" ? relation.licence : undefined,
  };
}

function isPosition(value: unknown): value is Position {
  return Array.isArray(value)
    && value.length >= 2
    && value.every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate))
    && validCoordinatePair(value[1], value[0]);
}

function isPositions(value: unknown): value is Position[] {
  return Array.isArray(value) && value.every(isPosition);
}

function isPolygonCoordinates(value: unknown): boolean {
  return Array.isArray(value) && value.every((ring) => isPositions(ring) && ring.length >= 4);
}

/** PostgREST can return PostGIS geometry as GeoJSON-like JSON or as a JSON
 * string depending on the PostgREST/PostGIS version. Validate the complete
 * structure before it reaches a renderer; never coerce malformed coordinates. */
export function geometryFromUnknown(value: unknown): Geometry | null {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      return geometryFromUnknown(JSON.parse(value));
    } catch {
      return null;
    }
  }
  if (typeof value !== "object" || !("type" in value) || typeof value.type !== "string") return null;
  const geometry = value as Geometry;
  switch (geometry.type) {
    case "Point": return isPosition(geometry.coordinates) ? geometry : null;
    case "MultiPoint":
    case "LineString": return isPositions(geometry.coordinates) && geometry.coordinates.length >= (geometry.type === "LineString" ? 2 : 0) ? geometry : null;
    case "Polygon": return isPolygonCoordinates(geometry.coordinates) ? geometry : null;
    case "MultiLineString":
      return Array.isArray(geometry.coordinates) && geometry.coordinates.every((line) => isPositions(line) && line.length >= 2) ? geometry : null;
    case "MultiPolygon":
      return Array.isArray(geometry.coordinates) && geometry.coordinates.every(isPolygonCoordinates) ? geometry : null;
    case "GeometryCollection":
      return Array.isArray(geometry.geometries) && geometry.geometries.every((item) => geometryFromUnknown(item) !== null) ? geometry : null;
    default: return null;
  }
}

/** Return a validated latitude/longitude only for point geometries. Linear and
 * polygon assets remain available through their GeoJSON geometry. */
export function pointFromGeometry(geometry: Geometry | null | undefined): { latitude: number; longitude: number } | null {
  if (geometry?.type !== "Point") return null;
  const [longitude, latitude] = geometry.coordinates;
  return validCoordinatePair(latitude, longitude) ? { latitude, longitude } : null;
}

export function pointFromUnknownGeometry(value: unknown): { latitude: number; longitude: number } | null {
  return pointFromGeometry(geometryFromUnknown(value));
}

/** Iterate positions in every GeoJSON geometry, including collections. */
export function geometryPositions(geometry: Geometry | null | undefined): Position[] {
  if (!geometry) return [];
  if (geometry.type === "GeometryCollection") return geometry.geometries.flatMap((item) => geometryPositions(item));
  if (geometry.type === "Point") return [geometry.coordinates];
  if (geometry.type === "MultiPoint" || geometry.type === "LineString") return geometry.coordinates;
  if (geometry.type === "MultiLineString" || geometry.type === "Polygon") return geometry.coordinates.flat();
  return geometry.coordinates.flat(2);
}

/** Compute map bounds without treating the Lusaka centre as data. */
export function geometryBounds(geometry: Geometry | null | undefined): [[number, number], [number, number]] | null {
  const positions = geometryPositions(geometry).filter((position) => validCoordinatePair(position[1], position[0]));
  if (!positions.length) return null;
  let minimumLongitude = Infinity;
  let maximumLongitude = -Infinity;
  let minimumLatitude = Infinity;
  let maximumLatitude = -Infinity;
  positions.forEach(([longitude, latitude]) => {
    minimumLongitude = Math.min(minimumLongitude, longitude);
    maximumLongitude = Math.max(maximumLongitude, longitude);
    minimumLatitude = Math.min(minimumLatitude, latitude);
    maximumLatitude = Math.max(maximumLatitude, latitude);
  });
  return [[minimumLongitude, minimumLatitude], [maximumLongitude, maximumLatitude]];
}

export function geometryCenter(geometry: Geometry | null | undefined): [number, number] | null {
  const bounds = geometryBounds(geometry);
  if (!bounds) return null;
  return [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
}

export function emptyMapOperationResponse(): MapOperationResponse {
  return {
    layers: { assets: [], boundaries: [], inspections: [], maintenance: [], rainfall: [] },
    availableLayers: [],
    sources: [],
    total: 0,
    attribution: "Map data: SmartDrain Zambia",
  };
}

/** Normalize records from real PostGIS tables without inventing positions.
 * The caller controls which authenticated record fields are exposed. */
export function normalizeOperationalLayers(
  records: Array<{
    id: string | number;
    layer: OperationalLayerKey;
    name?: string | null;
    geometry?: unknown;
    referenceNumber?: string | null;
    status?: string | null;
    category?: string | null;
    categoryName?: string | null;
    verification?: string | null;
    quality?: string | null;
    source?: MapDataSource | null;
    reportedAt?: string | null;
    inspectedAt?: string | null;
    observedAt?: string | null;
    dueDate?: string | null;
    priority?: string | null;
    rainfallMm?: number | null;
    locationSource?: string | null;
  }>,
): MapOperationResponse {
  const response = emptyMapOperationResponse();
  const seen = new Set<string>();
  const sources = new Map<string, MapDataSource>();
  for (const record of records) {
    const geometry = geometryFromUnknown(record.geometry);
    if (!geometry || !geometryBounds(geometry)) continue;
    const id = `${record.layer}:${record.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    if (record.source) sources.set(`${record.source.attribution}|${record.source.name}`, record.source);
    response.layers[record.layer].push({
      id,
      layer: record.layer,
      name: record.name || record.referenceNumber || `${record.layer} ${record.id}`,
      geometry,
      referenceNumber: record.referenceNumber ?? undefined,
      status: record.status || undefined,
      category: record.category,
      categoryName: record.categoryName ?? undefined,
      verification: record.verification || undefined,
      quality: record.quality || undefined,
      source: record.source,
      reportedAt: record.reportedAt,
      inspectedAt: record.inspectedAt,
      observedAt: record.observedAt,
      dueDate: record.dueDate,
      priority: record.priority || undefined,
      rainfallMm: typeof record.rainfallMm === "number" && Number.isFinite(record.rainfallMm) ? record.rainfallMm : undefined,
      locationSource: record.locationSource || undefined,
    });
  }
  response.availableLayers = (Object.keys(response.layers) as OperationalLayerKey[]).filter((layer) => response.layers[layer].length > 0);
  response.sources = Array.from(sources.values()).sort((a, b) => a.name.localeCompare(b.name));
  response.total = Object.values(response.layers).reduce((total, items) => total + items.length, 0);
  return response;
}

export function verificationFromReportStatus(status: string): MapVerification {
  if (["inspected", "maintenance_recommended", "action_in_progress", "resolution_review", "resolved"].includes(status)) return "inspected";
  if (["verified", "inspection_assigned"].includes(status)) return "verified";
  return "reported";
}

export function isPubliclyApprovableReportStatus(status: string): boolean {
  return (publicReportStatuses as readonly string[]).includes(status);
}

export function validCoordinatePair(latitude: unknown, longitude: unknown): latitude is number {
  return typeof latitude === "number" && Number.isFinite(latitude)
    && typeof longitude === "number" && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export type MapRecordFilter = { query: string; category: string; status: string; verification?: string };

/** Apply the same transparent filters to map markers and their accessible record list. */
export function filterMapRecords<
  T extends { reference_number: string; category: string; status: string; description?: string | null; verification?: string },
>(records: readonly T[], filters: MapRecordFilter): T[] {
  const search = filters.query.trim().toLowerCase();
  return records.filter((record) => {
    const matchesQuery = !search || `${record.reference_number} ${record.category} ${record.description ?? ""}`.toLowerCase().includes(search);
    const matchesCategory = filters.category === "all" || record.category === filters.category;
    const matchesStatus = filters.status === "all" || record.status === filters.status;
    const verification = record.verification ?? verificationFromReportStatus(record.status);
    const matchesVerification = !filters.verification || filters.verification === "all" || verification === filters.verification;
    return matchesQuery && matchesCategory && matchesStatus && matchesVerification;
  });
}

export function filterOperationalItems<
  T extends { name: string; referenceNumber?: string; category?: string | null; categoryName?: string; status?: string; verification?: string; quality?: string; source?: { name?: string; attribution?: string } | null },
>(records: readonly T[], filters: MapRecordFilter): T[] {
  const search = filters.query.trim().toLowerCase();
  return records.filter((record) => {
    const matchesQuery = !search || `${record.name} ${record.referenceNumber ?? ""} ${record.category ?? ""} ${record.categoryName ?? ""} ${record.status ?? ""} ${record.quality ?? ""} ${record.source?.name ?? ""} ${record.source?.attribution ?? ""}`.toLowerCase().includes(search);
    const matchesCategory = filters.category === "all" || record.category === filters.category || record.categoryName === filters.category;
    const matchesStatus = filters.status === "all" || record.status === filters.status;
    const verification = record.verification ?? (record.status ? verificationFromReportStatus(record.status) : undefined);
    const matchesVerification = !filters.verification || filters.verification === "all" || (Boolean(verification) && verification === filters.verification);
    return matchesQuery && matchesCategory && matchesStatus && matchesVerification;
  });
}
