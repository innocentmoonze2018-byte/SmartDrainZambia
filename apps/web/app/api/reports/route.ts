import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseRequestClient } from "@/lib/supabase/request";
import {
  hasValidImageSignature,
  reportImageExtension,
  reportSchema,
  supportedReportImageTypes,
} from "@/lib/report-validation";
import { normalizeSubmissionId } from "@/lib/submission";
import { hashSubmissionSecret, isSubmissionUniqueViolation, reportTrackingUrl } from "@/lib/report-submission";

export const runtime = "nodejs";

function confirmation(referenceNumber: string, accessToken: string, duplicate = false) {
  return NextResponse.json(
    { referenceNumber, trackingUrl: reportTrackingUrl(referenceNumber, accessToken), duplicate },
    { status: duplicate ? 200 : 201, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  let reportId: string | null = null;
  const uploadedPaths: string[] = [];
  try {
    const supabase = createSupabaseAdminClient();
    const form = await request.formData();
    const rawSubmissionId = form.get("submissionId");
    if (rawSubmissionId !== null && typeof rawSubmissionId !== "string") {
      return NextResponse.json({ error: "Enter a valid submission ID." }, { status: 400 });
    }
    let submissionId: string;
    try {
      // Older API clients remain compatible; new clients supply a stable UUID.
      submissionId = rawSubmissionId === null ? randomUUID() : normalizeSubmissionId(rawSubmissionId);
    } catch {
      return NextResponse.json({ error: "Enter a valid submission ID." }, { status: 400 });
    }
    // For new reports the random submission ID is also the guest access secret.
    // Persist only its SHA-256 hash so retries can recreate the original URL.
    const trackingToken = submissionId;
    const trackingHash = hashSubmissionSecret(trackingToken);

    // A supplied bearer token must be valid; never silently downgrade it to a guest report.
    let reportedBy: string | null = null;
    if (request.headers.get("authorization")) {
      const userClient = await createSupabaseRequestClient(request);
      const { data: userData, error: userError } = await userClient.auth.getUser();
      if (userError || !userData.user) {
        return NextResponse.json({ error: "Your session is invalid or expired. Log in again or submit as a guest." }, { status: 401 });
      }
      reportedBy = userData.user.id;
    }

    const findExistingSubmission = async () => {
      const result = await supabase
        .from("reports")
        .select("id, reference_number")
        .eq("guest_tracking_token_hash", trackingHash)
        .maybeSingle();
      if (result.error) throw result.error;
      return result.data;
    };

    // Check before revalidating the payload so a retry still returns the original
    // confirmation if a category or other reference data changes later.
    const existing = await findExistingSubmission();
    if (existing) return confirmation(existing.reference_number, trackingToken, true);

    const parsed = reportSchema.safeParse({
      category: form.get("category"),
      description: form.get("description"),
      latitude: form.get("latitude"),
      longitude: form.get("longitude"),
      locationSource: form.get("locationSource") || "manual",
      accuracy: form.get("accuracy") || undefined,
      contactName: form.get("contactName") || "",
      contactEmail: form.get("contactEmail") || "",
      contactPhone: form.get("contactPhone") || "",
    });
    if (!parsed.success) {
      const issues = parsed.error.issues;
      const onlyEmailIssue = issues.length > 0 && issues.every((issue) => issue.path[0] === "contactEmail");
      return NextResponse.json({
        error: onlyEmailIssue ? "Enter a valid contact email address." : "Please check the report fields and location.",
        issues,
      }, { status: 400 });
    }
    const input = parsed.data;

    const { data: category, error: categoryError } = await supabase
      .from("incident_categories")
      .select("id")
      .eq("slug", input.category)
      .eq("active", true)
      .maybeSingle();
    if (categoryError) throw categoryError;
    if (!category) return NextResponse.json({ error: "Choose a valid incident category." }, { status: 400 });

    const photos = form.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
    if (photos.length > 5) return NextResponse.json({ error: "Upload no more than five photographs." }, { status: 400 });
    const photoBytes: Array<{ file: File; bytes: Uint8Array }> = [];
    for (const photo of photos) {
      if (!supportedReportImageTypes.has(photo.type)) {
        return NextResponse.json({ error: "Photos must be JPEG, PNG or WebP images." }, { status: 400 });
      }
      if (photo.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Each photograph must be smaller than 10 MB." }, { status: 400 });
      const bytes = new Uint8Array(await photo.arrayBuffer());
      if (!hasValidImageSignature(bytes, photo.type)) {
        return NextResponse.json({ error: "A photograph does not match its declared image format." }, { status: 400 });
      }
      photoBytes.push({ file: photo, bytes });
    }

    const { data: report, error: reportError } = await supabase
      .from("reports")
      .insert({
        category_id: category.id,
        description: input.description,
        location: { type: "Point", coordinates: [input.longitude, input.latitude] },
        location_accuracy_m: input.accuracy ?? null,
        location_source: input.locationSource,
        reported_by: reportedBy,
        guest_tracking_token_hash: trackingHash,
        source: "community",
        status: "submitted",
      })
      .select("id, reference_number")
      .single();
    if (reportError) {
      // Another request may have committed the same ID after our lookup.
      // The database unique constraint is the final concurrency guard.
      if (isSubmissionUniqueViolation(reportError)) {
        const concurrent = await findExistingSubmission();
        if (concurrent) return confirmation(concurrent.reference_number, trackingToken, true);
      }
      throw reportError;
    }
    reportId = report.id;

    if (input.contactName || input.contactEmail || input.contactPhone) {
      const { error: contactError } = await supabase.from("report_contact_details").insert({
        report_id: report.id,
        contact_name: input.contactName || null,
        contact_email: input.contactEmail || null,
        contact_phone: input.contactPhone || null,
      });
      if (contactError) throw contactError;
    }

    for (const { file, bytes } of photoBytes) {
      const path = `${report.id}/${randomUUID()}.${reportImageExtension(file.type)}`;
      const { error: uploadError } = await supabase.storage.from("report-photos").upload(path, Buffer.from(bytes), {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      uploadedPaths.push(path);
      const { error: photoError } = await supabase.from("report_photos").insert({
        report_id: report.id,
        storage_path: path,
        mime_type: file.type,
        size_bytes: file.size,
        uploaded_by: reportedBy,
      });
      if (photoError) throw photoError;
    }

    return confirmation(report.reference_number, trackingToken);
  } catch (error) {
    // Remove both database rows and any objects uploaded before a later failure.
    if (reportId) {
      try {
        const supabase = createSupabaseAdminClient();
        if (uploadedPaths.length) await supabase.storage.from("report-photos").remove(uploadedPaths);
        await supabase.from("reports").delete().eq("id", reportId);
      } catch {
        // The original error is more useful to the submitter; no confirmation was issued.
      }
    }
    console.error("Report submission failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The report could not be saved. Please try again; no submission confirmation was issued." }, { status: 503 });
  }
}
