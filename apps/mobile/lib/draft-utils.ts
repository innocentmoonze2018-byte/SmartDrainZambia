/** Normalize the identity field while preserving the rest of a persisted draft. */
export function normalizeDraftIdentity<T extends object>(
  draft: T,
  resolveId: (value?: string | null) => string,
): { draft: T & { submissionId: string }; changed: boolean } {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
    throw new Error("Invalid draft.");
  }
  const candidate = draft as T & { submissionId?: unknown };
  const current = typeof candidate.submissionId === "string" ? candidate.submissionId : null;
  const submissionId = resolveId(current);
  return {
    draft: { ...candidate, submissionId },
    changed: submissionId !== candidate.submissionId,
  };
}
