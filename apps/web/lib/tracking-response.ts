export type TrackingHistoryItem = {
  previous_status: string | null;
  new_status: string;
  explanation: string | null;
  created_at: string;
};

function nullableString(value: unknown): boolean {
  return value === null || typeof value === "string";
}

export function isTrackingHistoryItem(value: unknown): value is TrackingHistoryItem {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return nullableString(item.previous_status)
    && typeof item.new_status === "string" && item.new_status.length > 0
    && nullableString(item.explanation)
    && typeof item.created_at === "string" && !Number.isNaN(Date.parse(item.created_at));
}

export function validTrackingHistory(value: unknown): value is TrackingHistoryItem[] {
  return Array.isArray(value) && value.every(isTrackingHistoryItem);
}
