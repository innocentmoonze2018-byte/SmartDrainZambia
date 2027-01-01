export type MapVerification = "reported" | "verified" | "inspected";

export function verificationFromReportStatus(status: string): MapVerification {
  if (["inspected", "resolved"].includes(status)) return "inspected";
  if (["verified", "inspection_assigned", "maintenance_recommended", "action_in_progress", "resolution_review"].includes(status)) return "verified";
  return "reported";
}

export function isPubliclyApprovableReportStatus(status: string): boolean {
  return ["verified", "inspection_assigned", "inspected", "maintenance_recommended", "action_in_progress", "resolution_review", "resolved"].includes(status);
}

export function validCoordinatePair(latitude: unknown, longitude: unknown): latitude is number {
  return typeof latitude === "number" && Number.isFinite(latitude)
    && typeof longitude === "number" && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export type MapRecordFilter = { query: string; category: string; status: string };

/** Apply the same transparent filters to map markers and their accessible record list. */
export function filterMapRecords<
  T extends { reference_number: string; category: string; status: string; description?: string | null },
>(records: readonly T[], filters: MapRecordFilter): T[] {
  const search = filters.query.trim().toLowerCase();
  return records.filter((record) => {
    const matchesQuery = !search || `${record.reference_number} ${record.category} ${record.description ?? ""}`.toLowerCase().includes(search);
    const matchesCategory = filters.category === "all" || record.category === filters.category;
    const matchesStatus = filters.status === "all" || record.status === filters.status;
    return matchesQuery && matchesCategory && matchesStatus;
  });
}
