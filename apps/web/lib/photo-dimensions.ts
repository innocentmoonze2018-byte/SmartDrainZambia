export const REPORT_PHOTO_MAX_WIDTH = 1600;
export const REPORT_PHOTO_MAX_HEIGHT = 1600;
export const REPORT_PHOTO_QUALITY = 0.8;

export function scaledPhotoDimensions(
  width: number,
  height: number,
  maxWidth = REPORT_PHOTO_MAX_WIDTH,
  maxHeight = REPORT_PHOTO_MAX_HEIGHT,
): { width: number; height: number } {
  if (![width, height, maxWidth, maxHeight].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error("Image dimensions must be positive numbers.");
  }
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
