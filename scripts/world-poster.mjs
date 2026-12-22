// Re-renders /world's poster from the scene, and the two images made from it (WORLD.md "Re-render
// the poster whenever the block changes"; WORLD2.md §13):
//
//   src/app/world/poster.webp          2560 × 1600 WebP q80, what /world paints first
//   public/projects/World.webp         the same file, the World project's image
//   src/app/world/og-background.jpg    1200 × 630, JPEG q82: the link preview's background, with the
//                                      islands moved right, clear of its text (satori can't read WebP;
//                                      see opengraph-image.tsx)
//
//   PLAYWRIGHT=<path to playwright> node scripts/world-poster.mjs [origin]   # default http://localhost:3000
//
// Needs `npm run dev`: `?poster` is development-only (the whole block, full colour, nothing moving,
// no UI). The canvas is transparent and the sky is the wrapper's CSS gradient, so the poster is a
// screenshot of the canvas's area rather than the canvas's pixels, with Next's dev badge hidden.
// Playwright isn't a dependency of the site; point PLAYWRIGHT at any installed copy, as for
// world-measure.mjs. sharp comes with Next.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const sharp = require("sharp");

const [, , origin = "http://localhost:3000"] = process.argv;
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 880 }, deviceScaleFactor: 2 });
await page.goto(`${origin}/world?poster`, { waitUntil: "networkidle", timeout: 120000 });
await page.getByRole("button", { name: "Enter the world" }).click();
await page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some((e) => /Loading the island/.test(e.textContent ?? "")), null, { timeout: 60000 });
// Long enough for the baked shadows and every model to settle.
await page.waitForTimeout(6000);
await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
await page.waitForTimeout(300);
const box = await page.locator("canvas").first().boundingBox();
const shot = await page.screenshot({ clip: box });
await browser.close();

const poster = await sharp(shot).resize(2560, 1600, { fit: "cover" }).webp({ quality: 80 }).toBuffer();
await sharp(poster).toFile("src/app/world/poster.webp");
await sharp(poster).toFile("public/projects/World.webp");
// The sky is the same all the way across, so its left edge can be drawn out to move the islands right.
const [OG_WIDTH, OG_SHIFT] = [1140, 155];
const og = await sharp(await sharp(poster).resize({ width: OG_WIDTH }).extend({ left: OG_SHIFT, extendWith: "copy" }).png().toBuffer())
    .extract({ left: 0, top: Math.round((OG_WIDTH / 1.6 - 630) / 2), width: 1200, height: 630 })
    .jpeg({ quality: 82 })
    .toFile("src/app/world/og-background.jpg");
console.log(`poster 2560×1600 ${(poster.length / 1024).toFixed(0)} kB; link preview ${og.width}×${og.height} ${(og.size / 1024).toFixed(0)} kB`);
