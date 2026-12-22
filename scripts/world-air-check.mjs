// Runs the airport's clock through one whole cycle (WORLD2.md §14) and checks three things: nothing jumps
// from one frame to the next, the plane never comes within MIN_GAP of anything solid or of ground Steven
// can walk on, and nothing planted (anywhere outside `onAirfield`) can be in its way.
//
//   node --experimental-strip-types scripts/world-air-check.mjs
//
// Reads src/app/world/airport.ts and land.ts directly, so it needs no browser. Exits 1 on a failure. Sizes
// those files don't have (the skyline, The Star's towers) are written out below: keep them in step.
const read = (file) => import(new URL(`../src/app/world/${file}`, import.meta.url).href);
const L = { ...(await read("airport.ts")), ...(await read("land.ts")) };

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
const { TERMINAL: terminal, TOWER: tower, STOPS, LOOP, BRIDGE, ESUN, STARLENS, STAR, WHEEL, LETTERS } = L;
const areas = Object.values(L.WALK).flatMap((w) => w.areas);
const solids = [
    box("terminal", terminal.x, terminal.z, terminal.w + 2, terminal.d + 2, terminal.h + 0.4),
    box("tower", tower.x, tower.z, 5.4, 5.4, tower.h),
    box("airport bus stop", STOPS.airport.x, STOPS.airport.z, 1.2, 3.2, 2.6),
    box("South Bank bus stop", STOPS.southBank.x, STOPS.southBank.z, 3.2, 1.2, 2.6),
    box("bus loop", (BRIDGE.x + LOOP.x2) / 2, (LOOP.z1 + LOOP.z2) / 2, LOOP.x2 - BRIDGE.x + 6.4, LOOP.z2 - LOOP.z1 + 6.4, 3.3),
    box("bridge", BRIDGE.x, 74, 12, 29, 6.6),
    box("StarLens", STARLENS.x, STARLENS.z, 7.2, 7.8, 10.5),
    box("E.SUN", ESUN.x, ESUN.z, 7.2, 8, 9.4),
    box("Taipei 101", -102, 4, 6.4, 6.4, 28),
    box("skyline", -102, 0, 8, 80, 16),
    box("The Star", STAR.x, STAR.z, 26, 14, 9),
    box("The Star's tall tower", STAR.x + 10.5, STAR.z - 1.6, 8, 7, 31),
    box("Wheel", WHEEL.x, WHEEL.z, 20, 20, 23),
    box("letters", LETTERS.x0 + 9.5, LETTERS.z, 19, 1.2, 3),
    // The fences, a post every half metre.
    ...L.FENCES.flatMap((line) =>
        line.slice(1).flatMap(([bx, bz], i) => {
            const [ax, az] = line[i];
            const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
            return Array.from({ length: n + 1 }, (_, k) => box("fence", ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, 0.1, 0.1, 1.1));
        }),
    ),
    // Where Steven can walk: he must not be under a wing.
    ...areas.map((a, i) => box(`walkable area ${i + 1}`, (a.minX + a.maxX) / 2, (a.minZ + a.maxZ) / 2, a.maxX - a.minX, a.maxZ - a.minZ, 1.7)),
];
/** A tree could stand anywhere on land that isn't the airfield: 5 m tall, 2 m across its crown. */
const TREE = { h: 5, r: 2 };
const onLand = (x, z) => [L.BRISBANE, L.SOUTH_ISLAND, L.TAIPEI].some((o) => Math.abs(x - o.cx) < o.hw && Math.abs(z - o.cz) < o.hd);
const body = [];
for (let f = -11.8; f <= 10.8; f += 0.6) body.push([f, 0, 0.85]);
for (let s = -10.2; s <= 10.2; s += 0.5) body.push([-0.4 - Math.abs(s) * 0.25, s, 0.4]);
const gaps = new Map();
const planted = new Map();
for (let t = 0; t < L.AIR_CYCLE; t += 1 / 30) {
    const { plane: p, phase } = L.airAt(t);
    const [sin, cos] = [Math.sin(p.h), Math.cos(p.h)];
    if (p.y < TREE.h)
        for (const [f, s, r] of body) {
            const x = p.x + sin * f + cos * s;
            const z = p.z - cos * f + sin * s;
            for (let a = 0; a < 2 * Math.PI; a += Math.PI / 8) {
                const [tx, tz] = [x + Math.cos(a) * (r + TREE.r), z + Math.sin(a) * (r + TREE.r)];
                if (onLand(tx, tz) && !L.onAirfield(tx, tz)) planted.set(`${Math.round(tx)}, ${Math.round(tz)}`, phase);
            }
        }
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
const failed = [...Object.entries(worst).filter(([, w]) => w.value > w.limit).map(([k]) => k), ...closest.filter(([, g]) => g.gap < MIN_GAP).map(([k]) => `too close: ${k}`), ...(planted.size ? [`a tree could be hit at ${[...planted].slice(0, 8).map(([k, v]) => `${k} (${v})`).join("; ")}`] : [])];
console.log(failed.length ? `FAILED: ${failed.join("; ")}` : "OK");
process.exit(failed.length ? 1 : 0);
