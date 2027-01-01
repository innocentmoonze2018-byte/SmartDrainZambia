const submissionIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isSubmissionId(value: unknown): value is string {
  return typeof value === "string" && submissionIdPattern.test(value.trim().toLowerCase());
}

export function normalizeSubmissionId(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!isSubmissionId(normalized)) throw new Error("Invalid submission ID.");
  return normalized;
}

/** Generate a cryptographically random UUID in browsers and modern Node runtimes. */
export function createSubmissionId(): string {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi) throw new Error("Secure random generation is unavailable in this browser.");
  if (typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();

  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
