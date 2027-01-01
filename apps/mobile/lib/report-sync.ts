import { apiUrl, supabase } from "./supabase";
import type { ReportDraft } from "./offline";

export type ReportConfirmation = { referenceNumber: string; trackingUrl: string };

export class ReportSyncError extends Error {
  status: number;
  constructor(message: string, status = 0) { super(message); this.status = status; }
}

export async function submitReport(payload: ReportDraft): Promise<ReportConfirmation> {
  if (!apiUrl) throw new ReportSyncError("The mobile API URL is not configured.", 503);
  const form = new FormData();
  form.append("category", payload.category);
  form.append("description", payload.description);
  if (payload.latitude !== null && payload.longitude !== null) {
    form.append("latitude", String(payload.latitude));
    form.append("longitude", String(payload.longitude));
  }
  form.append("locationSource", payload.locationSource);
  if (payload.accuracy) form.append("accuracy", String(payload.accuracy));
  form.append("contactName", payload.contactName);
  form.append("contactEmail", payload.contactEmail);
  form.append("contactPhone", payload.contactPhone);
  payload.photos.forEach((uri, index) => {
    const name = uri.split("/").pop() || `photo-${index + 1}.jpg`;
    form.append("photos", { uri, name, type: "image/jpeg" } as unknown as Blob);
  });
  const headers: Record<string, string> = {};
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/reports`, { method: "POST", headers, body: form });
  } catch {
    throw new ReportSyncError("Network unavailable. This report is still only a local draft.", 0);
  }
  const body = await response.json().catch(() => ({})) as { error?: string; referenceNumber?: string; trackingUrl?: string };
  if (!response.ok) throw new ReportSyncError(body.error || "The report could not be saved.", response.status);
  if (!body.referenceNumber || !body.trackingUrl) throw new ReportSyncError("The backend did not return a confirmation.", 502);
  return { referenceNumber: body.referenceNumber, trackingUrl: body.trackingUrl };
}
