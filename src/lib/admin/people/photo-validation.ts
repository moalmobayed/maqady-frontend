import { validateAdminPhotoFile } from "@/lib/admin/photo-validation";

/** `uploadPersonPhoto`: square within 2 %, at least 600 × 600. */
export const PERSON_PHOTO_MIN_SIDE = 600;
const PERSON_PHOTO_SHAPE_TOLERANCE = 0.02;

export const PERSON_PHOTO_HELP =
  "JPG or PNG · square ±2% · at least 600 × 600 · max 10 MB · max 40 MP";

/**
 * Checks a person photo against the contract before it is uploaded, so the
 * admin hears about a wrong file at once. The backend still has the last word.
 */
export async function validatePersonPhotoFile(
  file: File,
): Promise<string | null> {
  const basicError = await validateAdminPhotoFile(file);
  if (basicError) return basicError;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return "This file could not be decoded as an image.";
  }

  const { width, height } = bitmap;
  bitmap.close();
  if (width < PERSON_PHOTO_MIN_SIDE || height < PERSON_PHOTO_MIN_SIDE) {
    return `Photos must be at least ${PERSON_PHOTO_MIN_SIDE} × ${PERSON_PHOTO_MIN_SIDE} pixels (this one is ${width} × ${height}).`;
  }
  if (Math.abs(width / height - 1) > PERSON_PHOTO_SHAPE_TOLERANCE) {
    return `Photos must be square, within 2% (this one is ${width} × ${height}).`;
  }
  return null;
}
