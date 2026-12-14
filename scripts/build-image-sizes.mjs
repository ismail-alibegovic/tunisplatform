/**
 * Writes smaller copies of every photo to public/img-sizes/<width>/, so phones
 * do not download the full file. Runs before `next build`; see src/lib/imageLoader.ts.
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const WIDTHS = [320, 640, 828, 1200];
const SOURCE = path.join(process.cwd(), "public", "images");
const TARGET = path.join(process.cwd(), "public", "img-sizes");

const files = (await readdir(SOURCE, { recursive: true })).filter((file) =>
  file.endsWith(".webp"),
);
const modified = (file) => stat(file).then((s) => s.mtimeMs, () => 0);

let written = 0;
for (const file of files) {
  const source = path.join(SOURCE, file);
  const sourceTime = await modified(source);
  await Promise.all(
    WIDTHS.map(async (width) => {
      const target = path.join(TARGET, String(width), file);
      if ((await modified(target)) >= sourceTime) return;
      await mkdir(path.dirname(target), { recursive: true });
      await sharp(source)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 74 })
        .toFile(target);
      written += 1;
    }),
  );
}
console.log(`Image sizes: ${files.length} photos, ${written} files written`);
