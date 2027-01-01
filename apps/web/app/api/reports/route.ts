import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const reportSchema = z.object({
  category: z.string().min(1),
  description: z.string().trim().min(10).max(5000),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  locationSource: z.enum(["gps", "manual", "approximate"]).default("manual"),
  accuracy: z.coerce.number().positive().max(100000).optional().or(z.literal("")),
  contactName: z.string().trim().max(200).optional().default(""),
  contactEmail: z.string().trim().max(320).optional().default(""),
  contactPhone: z.string().trim().max(80).optional().default(""),
});

export async function POST(request: NextRequest) {
  let reportId: string | null = null;
  try {
    const supabase = createSupabaseAdminClient();
    const form = await request.formData();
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
      return NextResponse.json({ error: "Please check the report fields and location.", issues: parsed.error.issues }, { status: 400 });
    }
    const input = parsed.data;
    if (input.contactEmail && !z.string().email().safeParse(input.contactEmail).success) {
      return NextResponse.json({ error: "Enter a valid contact email address." }, { status: 400 });
    }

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
    for (const photo of photos) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type)) {
        return NextResponse.json({ error: "Photos must be JPEG, PNG or WebP images." }, { status: 400 });
      }
      if (photo.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Each photograph must be smaller than 10 MB." }, { status: 400 });
    }

    // Authenticated reporters are linked to their profile. Guest reports remain
    // anonymous and receive a high-entropy tracking token instead.
    let reportedBy: string | null = null;
    const authorization = request.headers.get("authorization");
    if (authorization) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (url && key) {
        const { createClient } = await import("@supabase/supabase-js");
        const userClient = createClient(url, key, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
        const { data: userData } = await userClient.auth.getUser();
        reportedBy = userData.user?.id ?? null;
      }
    }

    const trackingToken = randomBytes(32).toString("base64url");
    const trackingHash = createHash("sha256").update(trackingToken).digest("hex");
    const { data: report, error: reportError } = await supabase
      .from("reports")
      .insert({
        category_id: category.id,
        description: input.description,
        location: { type: "Point", coordinates: [input.longitude, input.latitude] },
        location_accuracy_m: input.accuracy === "" || input.accuracy === undefined ? null : input.accuracy,
        location_source: input.locationSource,
        reported_by: reportedBy,
        guest_tracking_token_hash: trackingHash,
        source: "community",
        status: "submitted",
      })
      .select("id, reference_number")
      .single();
    if (reportError) throw reportError;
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

    for (const photo of photos) {
      const extension = photo.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${report.id}/${randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("report-photos").upload(path, Buffer.from(await photo.arrayBuffer()), {
        contentType: photo.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const { error: photoError } = await supabase.from("report_photos").insert({
        report_id: report.id,
        storage_path: path,
        mime_type: photo.type,
        size_bytes: photo.size,
        uploaded_by: reportedBy,
      });
      if (photoError) throw photoError;
    }

    const trackingUrl = `/track?reference=${encodeURIComponent(report.reference_number)}#access=${encodeURIComponent(trackingToken)}`;
    return NextResponse.json({ referenceNumber: report.reference_number, trackingUrl }, { status: 201 });
  } catch (error) {
    // Avoid leaving a partial report if a related write or upload fails.
    if (reportId) {
      try {
        const supabase = createSupabaseAdminClient();
        await supabase.from("reports").delete().eq("id", reportId);
      } catch {
        // The original error is more useful to the submitter.
      }
    }
    console.error("Report submission failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The report could not be saved. Please try again; no submission confirmation was issued." }, { status: 503 });
  }
}
