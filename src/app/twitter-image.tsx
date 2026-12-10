import { BRAND_IMAGE_SIZE, brandImage } from "./brand-image";

export const alt = "Maqady: find a movie, pick your seats, book in seconds.";
export const size = BRAND_IMAGE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return brandImage();
}
