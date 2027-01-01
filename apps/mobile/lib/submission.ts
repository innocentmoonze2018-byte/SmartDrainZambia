import * as Crypto from "expo-crypto";
import { resolveSubmissionId } from "./submission-utils";

export function createSubmissionId(): string {
  return Crypto.randomUUID().toLowerCase();
}

export function ensureSubmissionId(value?: string | null): string {
  return resolveSubmissionId(value, () => createSubmissionId());
}
