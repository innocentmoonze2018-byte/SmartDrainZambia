import { createHash } from "node:crypto";

/** Only the hash of a submission secret is persisted in the database. */
export function hashSubmissionSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function reportTrackingUrl(referenceNumber: string, accessToken: string): string {
  return `/track?reference=${encodeURIComponent(referenceNumber)}#access=${encodeURIComponent(accessToken)}`;
}

/** Supabase/PostgREST exposes Postgres unique violations as code 23505. */
export function isSubmissionUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: unknown; message?: unknown; constraint?: unknown };
  const constraint = typeof candidate.constraint === "string" ? candidate.constraint : "";
  const message = typeof candidate.message === "string" ? candidate.message : "";
  return candidate.code === "23505"
    && (constraint.includes("guest_tracking_token_hash") || message.includes("guest_tracking_token_hash"));
}
