import * as ImageManipulator from "expo-image-manipulator";

export const REPORT_PHOTO_WIDTH = 1600;
export const REPORT_PHOTO_QUALITY = 0.8;

/** Convert camera/library images to a bounded JPEG immediately before upload. */
export async function prepareReportPhoto(uri: string): Promise<string> {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: REPORT_PHOTO_WIDTH } }],
    { compress: REPORT_PHOTO_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  );
  return result.uri;
}
