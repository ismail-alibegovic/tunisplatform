/** Widths written by scripts/build-image-sizes.mjs. Keep the two in step. */
const WIDTHS = [320, 640, 828, 1200];
const PHOTO = /^\/images\/(.+\.webp)$/;

/** Points next/image at the smallest prepared photo that is wide enough. */
export default function imageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
}): string {
  const photo = PHOTO.exec(src);
  // `next dev` does not prepare sizes, so it serves the originals.
  if (!photo || process.env.NODE_ENV === "development") return src;
  const size = WIDTHS.find((w) => w >= width);
  return size ? `/img-sizes/${size}/${photo[1]}` : src;
}
