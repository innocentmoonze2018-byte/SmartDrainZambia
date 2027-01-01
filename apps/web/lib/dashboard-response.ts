export type DashboardResponseBody = Record<string, unknown>;

/** Supabase returns collections as arrays, but a malformed transport must not
 * be rendered as though it were a verified record collection. */
export function isRecord(value: unknown): value is DashboardResponseBody {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isRecordArray(value: unknown): value is DashboardResponseBody[] {
  return Array.isArray(value) && value.every(isRecord);
}

/** Validate the response envelope shared by the dashboard API and its client.
 * Empty arrays and a missing settings profile remain valid; malformed rows do
 * not get silently converted into empty or partially trusted records. */
export function validDashboardResourceBody(resource: string, body: unknown): body is DashboardResponseBody {
  if (!isRecord(body)) return false;
  if (resource === "analytics") {
    return ["reports", "inspections", "maintenance"].every((key) => isRecordArray(body[key]));
  }
  if (resource === "settings") {
    return isRecordArray(body.memberships)
      && "profile" in body
      && (body.profile === null || isRecord(body.profile));
  }
  return isRecordArray(body.rows);
}
