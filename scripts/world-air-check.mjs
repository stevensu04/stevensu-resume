// Runs the airport's clock through one whole cycle (WORLD2.md §14) and checks two things: nothing jumps
// from one frame to the next, and the plane never comes within MIN_GAP of anything solid.
//
//   node --experimental-strip-types scripts/world-air-check.mjs
//
// Reads src/app/world/layout2.ts directly, so it needs no browser. Exits 1 on a failure. Things the
// layout doesn't list (E.SUN, StarLens, the skyline, The Star) are written out below: keep them in step.
const L = await import(new URL("../src/app/world/layout2.ts", import.meta.url).href);

const MIN_GAP = 1; // metres
const LIMITS = { "plane speed, m/s": 30, "plane turn, °/s": 80, "pitch step, °/frame": 0.6, "bank step, °/frame": 1.6, "tug speed, m/s": 13, "tug turn, °/s": 90 };
const FPS = 60;
const deg = 180 / Math.PI;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* Jumps */
const worst = {};
let prev = L.airAt(0);
for (let t = 1 / FPS; t <= L.AIR_CYCLE + 1 / FPS; t += 1 / FPS) {
    const s = L.airAt(t);
    const [p, q, g, h] = [s.plane, prev.plane, s.tug, prev.tug];
    const note = (k, value) => (worst[k]?.value >= value ? 0 : (worst[k] = { value: +value.toFixed(2), limit: LIMITS[k], phase: s.phase }));
    note("plane speed, m/s", Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) * FPS);
    note("plane turn, °/s", Math.abs(wrap(p.h - q.h)) * FPS * deg);
    note("pitch step, °/frame", Math.abs(p.pitch - q.pitch) * deg);
    note("bank step, °/frame", Math.abs(p.bank - q.bank) * deg);
    note("tug speed, m/s", Math.hypot(g.x - h.x, g.z - h.z) * FPS);
    note("tug turn, °/s", Math.abs(wrap(g.h - h.h)) * FPS * deg);
    prev = s;
}

/* Gaps: points along the fuselage and the wings against boxes. */
const box = (name, x, z, w, d, h) => ({ name, x, z, w, d, h });
const { terminal, tower, stop } = L.AIRPORT;
const at = L.TAIPEI_SHIFT.x ? L.TAIPEI_SHIFT : { x: -73.3, z: 65.3 }; // the shift is 0 outside the new layout
const solids = [
    box("terminal", terminal.x, terminal.z, terminal.w + 2, terminal.d + 2, terminal.h + 0.4),
    box("tower", tower.x, tower.z, 5.4, 5.4, tower.h),
    box("bus stop", stop.x, stop.z, 1.2, 3.2, 2.6),
    box("bus loop", L.LOOP2.x2, 100, 6, 20, 3.3),
    box("bridge", L.BRIDGE2.x, 74, 12, 29, 6.6),
    box("StarLens", -22 + at.x, -18 + at.z, 7.2, 7.8, 10.5),
    box("E.SUN", -31 + at.x, -17.7 + at.z, 7.2, 8, 9.4),
    box("Taipei 101", -102, 4, 6.4, 6.4, 28),
    box("skyline", -102, 0, 8, 80, 16),
    ...[-33, -25, -17, -9, 0, 9, 17, 25, 33].map((z) => box(`skyline tree at z ${z}`, -93.5, z, 2.6, 2.6, 6)),
    box("The Star", L.STAR2.x, L.STAR2.z, 26, 14, 9),
    box("The Star's tall tower", L.STAR2.x + 10.5, L.STAR2.z - 1.6, 8, 7, 31),
    box("Wheel", L.WHEEL2.x, L.WHEEL2.z, 20, 20, 23),
    box("letters", L.LETTERS2.x0 + 9.5, L.LETTERS2.z, 19, 1.2, 3),
    ...L.TREES2.map(([x, z]) => box(`tree at ${x}, ${z}`, x, z, 3.4, 3.4, 4.6)),
    // Where Steven can walk, on the new island: he must not be under a wing.
    ...L.AREAS2.slice(2).map((a, i) => box(`walkable area ${i + 1}`, (a.minX + a.maxX) / 2, (a.minZ + a.maxZ) / 2, a.maxX - a.minX, a.maxZ - a.minZ, 1.7)),
];
const body = [];
for (let f = -11.8; f <= 10.8; f += 0.6) body.push([f, 0, 0.85]);
for (let s = -10.2; s <= 10.2; s += 0.5) body.push([-0.4 - Math.abs(s) * 0.25, s, 0.4]);
const gaps = new Map();
for (let t = 0; t < L.AIR_CYCLE; t += 1 / 30) {
    const { plane: p, phase } = L.airAt(t);
    const [sin, cos] = [Math.sin(p.h), Math.cos(p.h)];
    for (const b of solids) {
        if (p.y > b.h) continue;
        for (const [f, s, r] of body) {
            const x = p.x + sin * f + cos * s;
            const z = p.z - cos * f + sin * s;
            const gap = Math.hypot(Math.max(Math.abs(x - b.x) - b.w / 2, 0), Math.max(Math.abs(z - b.z) - b.d / 2, 0)) - r;
            if (!(gaps.get(b.name)?.gap <= gap)) gaps.set(b.name, { gap: +gap.toFixed(2), phase });
        }
    }
}
const closest = [...gaps].sort((a, b) => a[1].gap - b[1].gap).slice(0, 8);

console.log(`One cycle: ${L.AIR_CYCLE.toFixed(1)} s`);
console.table(worst);
console.table(Object.fromEntries(closest));
const failed = [...Object.entries(worst).filter(([, w]) => w.value > w.limit).map(([k]) => k), ...closest.filter(([, g]) => g.gap < MIN_GAP).map(([k]) => `too close: ${k}`)];
console.log(failed.length ? `FAILED: ${failed.join("; ")}` : "OK");
process.exit(failed.length ? 1 : 0);
