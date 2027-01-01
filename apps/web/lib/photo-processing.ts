import { supportedReportImageTypes } from "./report-validation";
import { REPORT_PHOTO_QUALITY, scaledPhotoDimensions } from "./photo-dimensions";

type DecodedPhoto = {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
};

async function decodePhoto(file: File): Promise<DecodedPhoto> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, cleanup: () => bitmap.close() };
    } catch {
      // Some browsers reject bitmap options; the image-element path below works
      // with those browsers and still applies normal image orientation.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, cleanup: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/** Resize and re-encode a selected photo before it enters the upload FormData. */
export async function prepareReportPhoto(file: File): Promise<File> {
  if (!supportedReportImageTypes.has(file.type)) {
    throw new Error("Photos must be JPEG, PNG or WebP images.");
  }
  const decoded = await decodePhoto(file);
  try {
    const dimensions = scaledPhotoDimensions(decoded.width, decoded.height);
    const canvas = document.createElement("canvas");
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser could not prepare the photograph.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, dimensions.width, dimensions.height);
    context.drawImage(decoded.source, 0, 0, dimensions.width, dimensions.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("The photograph could not be compressed.")), "image/jpeg", REPORT_PHOTO_QUALITY);
    });
    const baseName = file.name.replace(/\.[^.]+$/, "") || "report-photo";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  } finally {
    decoded.cleanup();
  }
}
