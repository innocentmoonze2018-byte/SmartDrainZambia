import { apiUrl, requireSupabase } from "./supabase";
import type { InspectionDraft } from "./offline";

export class InspectionSyncError extends Error {
  status: number;
  constructor(message: string, status = 0) { super(message); this.status = status; }
}

async function uploadInspectionPhotos(inspectionId: string, uris: string[]) {
  const client = requireSupabase();
  const paths: string[] = [];
  for (const [index, uri] of uris.entries()) {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const path = `${inspectionId}/inspection-${Date.now()}-${index}.jpg`;
      const { error } = await client.storage.from("inspection-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      paths.push(path);
    } catch (error) {
      throw new InspectionSyncError(`Could not upload inspection photograph ${index + 1}.`, 0);
    }
  }
  return paths;
}

export async function submitInspection(payload: InspectionDraft) {
  if (!apiUrl) throw new InspectionSyncError("The mobile API URL is not configured.", 503);
  const client = requireSupabase();
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session?.access_token) throw new InspectionSyncError("Log in before submitting an inspection.", 401);
  const photoPaths = await uploadInspectionPhotos(payload.inspectionId, payload.photoUris);
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/dashboard/inspections/${payload.inspectionId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session.access_token}` },
      body: JSON.stringify({
        conditionRating: payload.conditionRating,
        defectClassification: payload.defectClassification,
        fieldNotes: payload.fieldNotes,
        recommendations: payload.recommendations,
        photoPaths,
      }),
    });
  } catch {
    throw new InspectionSyncError("Network unavailable. The inspection remains a local draft.", 0);
  }
  const body = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new InspectionSyncError(body.error || "The inspection could not be submitted.", response.status);
  return body;
}
