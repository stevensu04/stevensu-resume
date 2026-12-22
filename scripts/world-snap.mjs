// Screenshots of /world, several at once, for checking a layout by eye (WORLD2.md §14).
//
//   PLAYWRIGHT=<path to playwright> node scripts/world-snap.mjs <outDir> '<json>' ['<json>' …]
//
// Each JSON is one picture. Only `name` is required:
//   { "name": "bridge", "query": "?debug", "size": "1440x900", "cam": [58,26,112, -3,-2,75, 26],
//     "until": "window.__buses()[0].z > 62", "js": "…", "click": "Explore" }
//
//   cam    camera x,y,z, the point it looks at, and optionally its field of view. Stops the frame loop and
//          hides the HUD. Needs `debug` in the query, as `until` does when it reads window.__buses,
//          window.__world (player, walk grid, camera rig) or window.__r3f (three.js state).
//   until  waits up to 50 s for this expression, then takes the picture (a bus on the bridge, say).
//   js     runs in the page first; what it returns is printed.
//   click  the text of a button to press first ("Explore").
//   size   under 500 wide is a phone: touch, 2x.
//
// Needs `npm run dev`; ORIGIN overrides http://localhost:3000. Page errors are printed with each name.
// Playwright isn't a dependency of the site: any installed copy will do, as for world-measure.mjs.
import { createRequire } from "module";
import { mkdirSync } from "fs";
import { join } from "path";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");

const [, , outDir, ...specs] = process.argv;
if (!outDir || !specs.length) throw new Error("usage: world-snap.mjs <outDir> '<json>' …");
mkdirSync(outDir, { recursive: true });
const origin = process.env.ORIGIN || "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"] });

await Promise.all(
    specs.map(async (json) => {
        const { name, query = "?debug", size = "1440x900", cam, until, js, click } = JSON.parse(json);
        const [width, height] = size.split("x").map(Number);
        const phone = width < 500;
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1.4, hasTouch: phone, isMobile: phone });
        const notes = [];
        page.on("pageerror", (e) => notes.push(`page error: ${e.message.slice(0, 300)}`));
        page.on("console", (m) => m.type() === "error" && notes.push(m.text().slice(0, 300)));
        await page.goto(`${origin}/world${query}`, { waitUntil: "load" });
        await page.getByRole("button", { name: "Enter the world" }).click();
        await page
            .waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some((n) => /Loading the/.test(n.textContent || "")), null, { timeout: 45000 })
            .catch(() => notes.push("still loading after 45 s"));
        await page.waitForTimeout(3500);
        if (click) {
            await page.getByRole("button", { name: click, exact: true }).click();
            await page.waitForTimeout(2500);
        }
        if (js) {
            const result = await page.evaluate(js);
            if (result !== undefined) console.log(name, JSON.stringify(result));
        }
        if (until) await page.waitForFunction(until, null, { timeout: 50000, polling: 30 }).catch(() => notes.push(`never true: ${until}`));
        if (cam)
            await page.evaluate(([x, y, z, tx, ty, tz, fov = 24]) => {
                const s = window.__r3f;
                s.setFrameloop("never");
                s.camera.fov = fov;
                s.camera.position.set(x, y, z);
                s.camera.lookAt(tx, ty, tz);
                s.camera.updateProjectionMatrix();
                s.camera.updateMatrixWorld();
                s.gl.render(s.scene, s.camera);
                document.querySelectorAll("button, [class*=absolute]").forEach((e) => !e.querySelector("canvas") && !e.style.background && (e.style.visibility = "hidden"));
            }, cam);
        else await page.waitForTimeout(1200);
        await page.screenshot({ path: join(outDir, `${name}.png`) });
        console.log(name, notes.length ? notes.join("\n  ") : "ok");
        await page.close();
    }),
);
await browser.close();
