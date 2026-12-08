const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_PHOTO_PIXELS = 40_000_000;

export async function validateAdminPhotoFile(file: File): Promise<string | null> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") {
    return "Choose a JPG or PNG image.";
  }
  if (file.size === 0 || file.size > MAX_PHOTO_SIZE_BYTES) {
    return "Photo files must be larger than 0 and no more than 10 MB.";
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return "This file could not be decoded as an image.";
  }

  const pixelCount = bitmap.width * bitmap.height;
  bitmap.close();
  if (pixelCount > MAX_PHOTO_PIXELS) {
    return "Photos must be 40 megapixels or smaller.";
  }
  return null;
}
