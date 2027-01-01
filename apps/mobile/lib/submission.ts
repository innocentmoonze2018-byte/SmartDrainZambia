import * as Crypto from "expo-crypto";

const submissionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function createSubmissionId(): string {
  return Crypto.randomUUID().toLowerCase();
}

export function ensureSubmissionId(value?: string | null): string {
  const normalized = value?.trim().toLowerCase();
  return normalized && submissionIdPattern.test(normalized) ? normalized : createSubmissionId();
}
