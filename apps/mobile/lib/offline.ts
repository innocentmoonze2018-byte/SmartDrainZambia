import AsyncStorage from "@react-native-async-storage/async-storage";
import { ensureSubmissionId } from "./submission";
import { normalizeDraftIdentity } from "./draft-utils";

export type ReportDraft = {
  /** Stable across retries and persisted offline queue entries. */
  submissionId: string;
  category: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  locationSource: "gps" | "manual" | "approximate";
  accuracy?: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  /** Local image URIs, never represented as uploaded photos. */
  photos: string[];
};

export type QueuedReport = {
  id: string;
  payload: ReportDraft;
  createdAt: string;
  attempts: number;
  lastError?: string;
};

export type InspectionDraft = {
  inspectionId: string;
  conditionRating: number;
  defectClassification: string;
  fieldNotes: string;
  recommendations: string;
  photoUris: string[];
};

export type QueuedInspection = {
  id: string;
  payload: InspectionDraft;
  createdAt: string;
  attempts: number;
  lastError?: string;
};

const REPORT_DRAFT_KEY = "smartdrain.report-draft.v1";
const QUEUE_KEY = "smartdrain.report-queue.v1";
const INSPECTION_DRAFT_PREFIX = "smartdrain.inspection-draft.v1.";
const INSPECTION_QUEUE_KEY = "smartdrain.inspection-queue.v1";

async function readArray<T>(key: string): Promise<T[]> {
  try {
    const value = await AsyncStorage.getItem(key);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch {
    return [];
  }
}

async function writeArray<T>(key: string, value: T[]) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function saveReportDraft(payload: ReportDraft) {
  const normalized = { ...payload, submissionId: ensureSubmissionId(payload.submissionId) };
  await AsyncStorage.setItem(REPORT_DRAFT_KEY, JSON.stringify({ ...normalized, savedAt: new Date().toISOString() }));
}

export async function getReportDraft(): Promise<(ReportDraft & { savedAt?: string }) | null> {
  try {
    const value = await AsyncStorage.getItem(REPORT_DRAFT_KEY);
    if (!value) return null;
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const normalized = normalizeDraftIdentity(parsed, ensureSubmissionId);
    const draft = normalized.draft as ReportDraft & { savedAt?: string };
    if (normalized.changed) await saveReportDraft(draft);
    return draft;
  } catch {
    return null;
  }
}

export async function clearReportDraft() {
  await AsyncStorage.removeItem(REPORT_DRAFT_KEY);
}

export async function queueReport(payload: ReportDraft): Promise<QueuedReport> {
  const queue = await getQueuedReports();
  const normalized = { ...payload, submissionId: ensureSubmissionId(payload.submissionId) };
  const existing = queue.find((item) => item.payload?.submissionId === normalized.submissionId);
  if (existing) return existing;
  const item: QueuedReport = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, payload: normalized, createdAt: new Date().toISOString(), attempts: 0 };
  await writeArray(QUEUE_KEY, [item, ...queue]);
  return item;
}

export async function getQueuedReports() {
  const queue = await readArray<QueuedReport>(QUEUE_KEY);
  const normalized = queue.map((item) => ({ ...item, payload: { ...item.payload, submissionId: ensureSubmissionId(item.payload?.submissionId) } }));
  if (JSON.stringify(normalized) !== JSON.stringify(queue)) await writeArray(QUEUE_KEY, normalized);
  return normalized;
}

export async function updateQueuedReport(id: string, update: Partial<QueuedReport>) {
  const queue = await readArray<QueuedReport>(QUEUE_KEY);
  await writeArray(QUEUE_KEY, queue.map((item) => item.id === id ? { ...item, ...update } : item));
}

export async function removeQueuedReport(id: string) {
  const queue = await readArray<QueuedReport>(QUEUE_KEY);
  await writeArray(QUEUE_KEY, queue.filter((item) => item.id !== id));
}

export async function saveInspectionDraft(payload: InspectionDraft) {
  await AsyncStorage.setItem(`${INSPECTION_DRAFT_PREFIX}${payload.inspectionId}`, JSON.stringify({ ...payload, savedAt: new Date().toISOString() }));
}

export async function getInspectionDraft(inspectionId: string): Promise<(InspectionDraft & { savedAt?: string }) | null> {
  try {
    const value = await AsyncStorage.getItem(`${INSPECTION_DRAFT_PREFIX}${inspectionId}`);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export async function clearInspectionDraft(inspectionId: string) {
  await AsyncStorage.removeItem(`${INSPECTION_DRAFT_PREFIX}${inspectionId}`);
}

export async function queueInspection(payload: InspectionDraft): Promise<QueuedInspection> {
  const queue = await readArray<QueuedInspection>(INSPECTION_QUEUE_KEY);
  const item: QueuedInspection = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, payload, createdAt: new Date().toISOString(), attempts: 0 };
  await writeArray(INSPECTION_QUEUE_KEY, [item, ...queue]);
  return item;
}

export async function getQueuedInspections() {
  return readArray<QueuedInspection>(INSPECTION_QUEUE_KEY);
}

export async function updateQueuedInspection(id: string, update: Partial<QueuedInspection>) {
  const queue = await readArray<QueuedInspection>(INSPECTION_QUEUE_KEY);
  await writeArray(INSPECTION_QUEUE_KEY, queue.map((item) => item.id === id ? { ...item, ...update } : item));
}

export async function removeQueuedInspection(id: string) {
  const queue = await readArray<QueuedInspection>(INSPECTION_QUEUE_KEY);
  await writeArray(INSPECTION_QUEUE_KEY, queue.filter((item) => item.id !== id));
}
