import { z } from "zod";

const requiredCoordinate = (minimum: number, maximum: number) => z.preprocess(
  (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "") ? Number.NaN : value,
  z.coerce.number().finite().min(minimum).max(maximum),
);

const optionalAccuracy = z.preprocess(
  (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "") ? undefined : value,
  z.coerce.number().positive().max(100000).optional(),
);

const optionalContactEmail = z.preprocess(
  (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "") ? undefined : value,
  z.string().trim().max(320).email().optional().default(""),
);

export const reportSchema = z.object({
  category: z.string().trim().min(1).max(100),
  description: z.string().trim().min(10).max(5000),
  latitude: requiredCoordinate(-90, 90),
  longitude: requiredCoordinate(-180, 180),
  locationSource: z.enum(["gps", "manual", "approximate"]).default("manual"),
  accuracy: optionalAccuracy,
  contactName: z.string().trim().max(200).optional().default(""),
  contactEmail: optionalContactEmail,
  contactPhone: z.string().trim().max(80).optional().default(""),
});

export const supportedReportImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Verify the bytes as well as the browser-supplied MIME type. */
export function hasValidImageSignature(bytes: Uint8Array, mimeType: string): boolean {
  if (!supportedReportImageTypes.has(mimeType)) return false;
  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return bytes.length >= signature.length && signature.every((value, index) => bytes[index] === value);
  }
  return bytes.length >= 12
    && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
}

export function reportImageExtension(mimeType: string): string {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}
