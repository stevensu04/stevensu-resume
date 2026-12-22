// The Gallery's photos (WORLD2.md §13): Steven's originals → public/world/gallery/photo-N.webp.
//
//   node scripts/gallery-photos.mjs <folder>
//
// The folder holds seven images named 1.* to 7.* (jpg, png or webp; export iPhone HEIC as JPEG
// first, since sharp's prebuilt binaries usually can't read it), in the order of
// GALLERY_PHOTOS in src/lib/world.ts: 1 is the headshot, in the middle of the back wall. Each is
// turned upright from its EXIF orientation, stripped of its metadata (GPS included), scaled to
// 1600 px on its long side and saved as WebP. The panel and the walls both use these files; the
// walls crop them to their frames in the browser. Then set each `src` in GALLERY_PHOTOS to the path
// printed here: once all seven are set, GALLERY_READY is true and the Gallery opens.
//
// sharp comes with Next (it isn't a dependency of the site itself).
import { readdirSync, mkdirSync } from "fs";
import { join, extname, basename, resolve } from "path";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const sharp = require("sharp");

const [, , folder] = process.argv;
if (!folder) {
    console.error("usage: node scripts/gallery-photos.mjs <folder with 1.* … 7.*>");
    process.exit(1);
}
const out = resolve("public/world/gallery");
mkdirSync(out, { recursive: true });
const files = readdirSync(folder).filter((f) => /^[1-7]$/.test(basename(f, extname(f))));
const missing = [1, 2, 3, 4, 5, 6, 7].filter((n) => !files.some((f) => basename(f, extname(f)) === String(n)));
if (missing.length) console.warn(`missing: ${missing.join(", ")} (those slots stay empty)`);

for (const file of files.sort()) {
    const n = basename(file, extname(file));
    const dest = join(out, `photo-${n}.webp`);
    // rotate() with no angle applies the EXIF orientation; sharp drops metadata unless asked to keep it.
    const info = await sharp(join(folder, file)).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(dest);
    console.log(`${n}: /world/gallery/photo-${n}.webp  ${info.width}×${info.height}  ${(info.size / 1024).toFixed(0)} kB`);
}
