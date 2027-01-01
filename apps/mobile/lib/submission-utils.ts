const submissionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isSubmissionId(value: unknown): value is string {
  return typeof value === "string" && submissionIdPattern.test(value.trim().toLowerCase());
}

/** Resolve a persisted ID without requiring native crypto in tests or migration code. */
export function resolveSubmissionId(value: unknown, createId: () => string): string {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  return normalized && submissionIdPattern.test(normalized) ? normalized : createId();
}
