// Runs the airport's clock through one whole cycle (WORLD2.md §14) and checks that:
//   - nothing jumps from one frame to the next, nor from the end of a cycle to the start of the next;
//   - the plane never comes within MIN_GAP of anything solid, of the ground vehicles, or of ground Steven can
//     walk on, and nothing planted (anywhere outside `onAirfield`) can be in its way;
//   - on the stand, the vehicles and the passengers keep clear of the plane, the fences and each other.
//
//   node --experimental-strip-types scripts/world-air-check.mjs
//
// Reads src/app/world/airport.ts, turnaround.ts and land.ts directly, so it needs no browser. Exits 1 on a failure. Sizes
// those files don't have (the skyline, The Star's towers) are written out below: keep them in step.
import { registerHooks } from "node:module";
// turnaround.ts imports "./airport", as the bundler wants it; node needs the extension.
registerHooks({ resolve: (name, context, next) => next(/^\.\/\w+$/.test(name) ? `${name}.ts` : name, context) });
const read = (file) => import(new URL(`../src/app/world/${file}`, import.meta.url).href);
const L = { ...(await read("airport.ts")), ...(await read("land.ts")), ...(await read("turnaround.ts")) };

const MIN_GAP = 1; // metres
const LIMITS = { "plane speed, m/s": 30, "plane speed change, m/s a frame": 0.6, "plane turn, °/s": 70, "plane turn change, °/s a frame": 6, "pitch step, °/frame": 0.6, "bank step, °/frame": 1.6, "tug speed, m/s": 13, "tug turn, °/s": 90 };
const FPS = 60;
const deg = 180 / Math.PI;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* Jumps. The changes are what someone in the window seat would feel as a jerk. */
const worst = {};
let going = { speed: 0, turn: 0 };
let prev = L.airAt(0);
for (let t = 1 / FPS; t <= L.AIR_CYCLE + 1 / FPS; t += 1 / FPS) {
    const s = L.airAt(t);
    const [p, q, g, h] = [s.plane, prev.plane, s.tug, prev.tug];
    const note = (k, value) => (worst[k]?.value >= value ? 0 : (worst[k] = { value: +value.toFixed(2), limit: LIMITS[k], phase: s.phase }));
    const now = { speed: Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) * FPS, turn: wrap(p.h - q.h) * deg * FPS };
    note("plane speed, m/s", now.speed);
    note("plane speed change, m/s a frame", Math.abs(now.speed - going.speed));
    note("plane turn change, °/s a frame", Math.abs(now.turn - going.turn));
    going = now;
    note("plane turn, °/s", Math.abs(wrap(p.h - q.h)) * FPS * deg);
    note("pitch step, °/frame", Math.abs(p.pitch - q.pitch) * deg);
    note("bank step, °/frame", Math.abs(p.bank - q.bank) * deg);
    note("tug speed, m/s", Math.hypot(g.x - h.x, g.z - h.z) * FPS);
    note("tug turn, °/s", Math.abs(wrap(g.h - h.h)) * FPS * deg);
    prev = s;
}

/* Gaps: points along the fuselage and the wings against boxes. */
const box = (name, x, z, w, d, h) => ({ name, x, z, w, d, h });
const { TERMINAL: terminal, TOWER: tower, STOPS, LOOP_ROAD: ROAD, BRIDGE, ESUN, STARLENS, STAR, WHEEL, LETTERS } = L;
const areas = Object.values(L.WALK).flatMap((w) => w.areas);
const solids = [
    box("terminal", terminal.x, terminal.z, terminal.w + 2, terminal.d + 2, terminal.h + 0.4),
    box("tower", tower.x, tower.z, 5.4, 5.4, tower.h),
    box("yard floodlight", L.FLOODLIGHT.x, L.FLOODLIGHT.z, 1, 2.4, L.FLOODLIGHT.h),
    box("yard store", L.YARD_STORE.x, L.YARD_STORE.z, L.YARD_STORE.w, L.YARD_STORE.d, L.YARD_STORE.h),
    box("airport bus stop", STOPS.airport.x, STOPS.airport.z, 3.2, 1.2, 2.6),
    box("South Bank bus stop", STOPS.southBank.x, STOPS.southBank.z, 1.2, 3.2, 2.6),
    box("bus loop", (ROAD.minX + ROAD.maxX) / 2, (ROAD.minZ + ROAD.maxZ) / 2, ROAD.maxX - ROAD.minX, ROAD.maxZ - ROAD.minZ, 3.3),
    box("bridge", BRIDGE.x, 74, 12, 29, 6.6),
    box("StarLens", STARLENS.x, STARLENS.z, 7.2, 7.8, 10.5),
    box("E.SUN", ESUN.x, ESUN.z, 7.2, 8, 9.4),
    box("Taipei 101", -102, 4, 6.4, 6.4, 28),
    box("skyline", -102, 0, 8, 80, 16),
    box("The Star", STAR.x, STAR.z + 1.5, 26, 13, 10),
    box("The Star's tall tower", STAR.x + 10.5, STAR.z - 1.6, 8.1, 6.9, 30),
    box("The Star's shorter tower", STAR.x - 9.7, STAR.z - 1.6, 8.6, 6, 20.7),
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

/* The turnaround (turnaround.ts): every vehicle, bag and passenger, against the plane, the fences and each other. */
const VEHICLE_LIMITS = { speed: 9, turn: 100 }; // m/s, °/s
const HEIGHTS = { frontStairs: 3.3, rearStairs: 3.3, fuel: 2.6, loader: 1.6, tractor: 1.5, cart1: 1.6, cart2: 1.6, tug: 2.2 };
const SIZES = { ...L.VEHICLES, tug: { l: 3.5, w: 2.1 } };
const NEXT_TO = { frontStairs: 0, rearStairs: 0, loader: 0 }; // these reach the plane: touching is right, overlapping is not
/** The plane near the ground, in its own metres: f0, f1, s0, s1, y0, y1. The wing goes in strips. */
const PLANE = [[-8, 10.8, -1.6, 1.6, 1.3, 4.5], ...[-1, 1].flatMap((d) => [
    [0.7, 3.3, d * 3.9 - 0.8, d * 3.9 + 0.8, 0.5, 2.2],
    [-3.6, -2.1, d * 10.1 - 0.1, d * 10.1 + 0.1, 2, 3.6],
    ...Array.from({ length: 18 }, (_, i) => {
        const k = (i + 0.5) / 18;
        const w = d * (1 + 9.2 * k);
        return [-1.6 - 2 * k, 2.6 - 4.7 * k, w - 0.26, w + 0.26, 2, 2.4];
    }),
])];
const rim = ({ l, w }) => {
    const out = [];
    for (let a = -l / 2; a <= l / 2 + 1e-6; a += l / 12) out.push([a, -w / 2], [a, w / 2]);
    for (let b = -w / 2; b <= w / 2 + 1e-6; b += w / 6) out.push([-l / 2, b], [l / 2, b]);
    return out;
};
const RIMS = Object.fromEntries(Object.entries(SIZES).map(([k, v]) => [k, rim(v)]));
const toWorld = (p, [f, s]) => [p.x + Math.sin(p.h) * f + Math.cos(p.h) * s, p.z - Math.cos(p.h) * f + Math.sin(p.h) * s];
const toLocal = (p, [x, z]) => [Math.sin(p.h) * (x - p.x) - Math.cos(p.h) * (z - p.z), Math.cos(p.h) * (x - p.x) + Math.sin(p.h) * (z - p.z)];
/** Signed distance from a point to a rectangle: negative inside it. */
const toBox = (f, s, f0, f1, s0, s1) => {
    const [a, b] = [Math.max(f0 - f, f - f1), Math.max(s0 - s, s - s1)];
    return a < 0 && b < 0 ? Math.max(a, b) : Math.hypot(Math.max(a, 0), Math.max(b, 0));
};
const ground = new Map();
const near = (name, gap, t, limit) => {
    if (!(ground.get(name)?.gap <= gap)) ground.set(name, { gap: +gap.toFixed(2), limit, t: +t.toFixed(1) });
};
/** Too far apart to matter (so the script stays quick): `d` metres between centres. */
const far = (a, b, d) => Math.abs(a.x - b.x) > d || Math.abs(a.z - b.z) > d;
const hard = solids.filter((b) => b.name === "fence" || b.name === "terminal" || b.name.startsWith("yard") || b.name.startsWith("walkable"));
const fast = new Map();
// From the last frame of one cycle to the first of the next, too: everything must be back in its place.
let before = { ...L.turnaroundAt(L.AIR_CYCLE - 1 / 15).vehicles, tug: L.airAt(L.AIR_CYCLE - 1 / 15).tug };
for (let t = 0; t < L.AIR_CYCLE; t += 1 / 15) {
    const { plane, tug } = L.airAt(t);
    const now = L.turnaroundAt(t);
    const all = { ...now.vehicles, tug };
    const names = Object.keys(all);
    const people = now.people.filter((p) => p.size > 0);
    for (const n of names) {
        const pts = RIMS[n].map((q) => toWorld(all[n], q));
        const [p, q, w] = [all[n], before[n], fast.get(n) ?? { speed: 0, turn: 0 }];
        fast.set(n, { speed: Math.max(w.speed, +(Math.hypot(p.x - q.x, p.z - q.z) * 15).toFixed(1)), turn: Math.max(w.turn, +(Math.abs(wrap(p.h - q.h)) * 15 * deg).toFixed(0)) });
        // The tug's towbar joins the nose, so it is only checked against the rest.
        if (plane.y < 3 && n !== "tug" && !far(plane, all[n], 20)) {
            const still = Math.hypot(plane.x - L.STAND.x, plane.z - L.STAND.z) < 0.01;
            for (const q of pts) {
                const [f, s] = toLocal(plane, q);
                for (const [f0, f1, s0, s1, y0] of PLANE) if (!still || HEIGHTS[n] > y0) near(`${n} – plane${still ? "" : " on the move"}`, toBox(f, s, f0, f1, s0, s1), t, still ? NEXT_TO[n] ?? 0.5 : MIN_GAP);
            }
        }
        const [others, edges] = [names.filter((m) => m !== n && !far(all[m], all[n], 9)), hard.filter((b) => !far(b, all[n], 5 + Math.max(b.w, b.d) / 2))];
        for (const q of pts) {
            for (const b of edges) near(`${n} – ${b.name.split(" ")[0]}`, toBox(q[0], q[1], b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2), t, 0.25);
            for (const m of others) {
                const hitched = ["tractor", "cart1", "cart2"].includes(n) && ["tractor", "cart1", "cart2"].includes(m);
                const { l, w } = SIZES[m];
                // The carts stand at the foot of the belt.
                const together = hitched || (n + m).includes("loader") && (n + m).includes("cart");
                near([n, m].sort().join(" – "), toBox(...toLocal(all[m], q), -l / 2, l / 2, -w / 2, w / 2), t, together ? 0 : 0.4);
            }
        }
        for (const p of people) {
            if (n.endsWith("Stairs") && p.y > 0.06) continue; // on the steps
            const { l, w } = SIZES[n];
            near(`people – ${n}`, toBox(...toLocal(all[n], [p.x, p.z]), -l / 2, l / 2, -w / 2, w / 2) - 0.25, t, n.endsWith("Stairs") ? -0.3 : 0.4);
        }
    }
    for (const p of people) {
        const [f, s] = toLocal(plane, [p.x, p.z]);
        if (p.y < 0.1) for (const [f0, f1, s0, s1, y0, y1] of PLANE) if (y0 < p.y + 1.9 && y1 > p.y) near("people – plane", toBox(f, s, f0, f1, s0, s1) - 0.25, t, 0.5);
        for (const b of solids) if (b.name === "fence") near("people – fence", toBox(p.x, p.z, b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2) - 0.25, t, 0.25);
        for (const o of people) if (o !== p) near("people – people", Math.hypot(o.x - p.x, o.z - p.z) - 0.5, t, 0.1);
    }
    before = all;
}
const tight = [...ground].sort((a, b) => a[1].gap - a[1].limit - (b[1].gap - b[1].limit));
console.table(Object.fromEntries(fast));
console.table(Object.fromEntries([...tight.slice(0, 12), ...tight.slice(12).filter(([k]) => k.endsWith("on the move"))]));

const closest = [...gaps].sort((a, b) => a[1].gap - b[1].gap).slice(0, 8);

console.log(`One cycle: ${L.AIR_CYCLE.toFixed(1)} s`);
console.table(worst);
console.table(Object.fromEntries(closest));
const failed = [
    ...[...fast].filter(([k, w]) => k !== "tug" && (w.speed > VEHICLE_LIMITS.speed || w.turn > VEHICLE_LIMITS.turn)).map(([k]) => `${k} moves too fast`),
    ...tight.filter(([, g]) => g.gap < g.limit).map(([k, g]) => `too close: ${k} (${g.gap} m at ${g.t} s)`),
    ...Object.entries(worst).filter(([, w]) => w.value > w.limit).map(([k]) => k), ...closest.filter(([, g]) => g.gap < MIN_GAP).map(([k]) => `too close: ${k}`), ...(planted.size ? [`a tree could be hit at ${[...planted].slice(0, 8).map(([k, v]) => `${k} (${v})`).join("; ")}`] : [])];
console.log(failed.length ? `FAILED: ${failed.join("; ")}` : "OK");
process.exit(failed.length ? 1 : 0);
