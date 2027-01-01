/** Supabase can return a composite RPC result as an object or a one-row array.
 * Accept only that transport difference; never treat an empty or multi-row
 * response as a successful mutation. */
export function singleRpcRecord(value: unknown): Record<string, unknown> | null {
  let candidate = value;
  if (Array.isArray(candidate)) {
    if (candidate.length !== 1) return null;
    candidate = candidate[0];
  }
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return null;
  return candidate as Record<string, unknown>;
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
