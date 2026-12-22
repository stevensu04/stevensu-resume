import { GATE, STAND, road, smooth, type Mark, type Road } from "./airport";

/**
 * What happens round the plane while it stands at Brisbane (WORLD2.md §14, "The turnaround"): stairs, fuel,
 * bags off and on, passengers off and on. Everything is a pure function of the airport's clock (airport.ts),
 * which starts as the plane stops, so nothing drifts and `scripts/world-air-check.mjs` can run it all.
 *
 * The jobs and their order come from the recording Steven chose. As on a real apron, passengers use the left
 * side of the plane, and bags and fuel the right. Nothing drives in before the plane has stopped, and
 * everything is home before the tug pulls it away.
 *
 * Places round the plane are given from its middle: `f` metres towards the nose, `s` to its right.
 */
const Q = Math.SQRT1_2;
const world = (f: number, s: number): [number, number] => [STAND.x + (f - s) * Q, STAND.z + (f + s) * Q];
/** A mark round the plane, facing `turn` degrees to the right of its nose (which points south-east, 135°). */
const mark = (f: number, s: number, turn: number): Mark => [...world(f, s), 135 + turn];

/** The two passenger doors (on the left), the hold's door (on the right) and the height of the floor inside. */
export const DOORS = { front: 7.6, rear: -6, hold: -4.8, floor: 2.28 };

export type Place = { x: number; y: number; z: number; h: number; pitch: number; size: number };
const HIDDEN: Place = { x: STAND.x, y: -20, z: STAND.z, h: 0, pitch: 0, size: 0 };

/* ---------------------------------------------------------------- vehicles */

/** Length and width on the ground, for the check and the soft shadows. */
export const VEHICLES = {
    frontStairs: { l: 4.6, w: 1.6 },
    rearStairs: { l: 4.6, w: 1.6 },
    fuel: { l: 6.4, w: 2.3 },
    loader: { l: 5.6, w: 1.8 },
    tractor: { l: 2.4, w: 1.4 },
    cart1: { l: 2.3, w: 1.5 },
    cart2: { l: 2.3, w: 1.5 },
};
export type Vehicle = keyof typeof VEHICLES;

/** One drive: along `way` between two moments, or back along it. */
type Drive = { from: number; to: number; way: Road; back?: boolean };

/*
 * They wait side by side in the apron's north-east corner, the only ground the plane's wings never cross.
 * The southernmost leaves first and comes home last, so nobody has to drive across a neighbour's row.
 * To work, they go round the tail in single file; to go home, round the nose.
 */
const HOME_AT = {
    rearStairs: [38, 108.3, 270],
    fuel: [40.8, 110.7, 270],
    tractor: [38, 113.4, 270],
    loader: [41.8, 116.4, 270],
    frontStairs: [43.9, 119.5, 270],
} satisfies Record<string, Mark>;
const TAIL: Mark = [20, 112.4, 268];
/** Out from under the nose, up the apron's east side, and left into a row, turning in from `turn` (z). */
const homeward = (home: Mark, turn: number): Mark[] => [[36, 136.8, 80], [43.4, 130, 0], [45.7, turn, 0], home];

const STAIRS_AT = -3.95;
const FRONT_IN = road([HOME_AT.frontStairs, mark(DOORS.front, STAIRS_AT, 90)]);
const REAR_IN = road([HOME_AT.rearStairs, mark(DOORS.rear, STAIRS_AT, 90)]);
const FUEL_IN = road([HOME_AT.fuel, TAIL, [10.4, 121.4, 180], mark(-8, 11.9, 0), mark(0.2, 11.9, 0)]);
const FUEL_OUT = road([mark(0.2, 11.9, 0), ...homeward(HOME_AT.fuel, 117.5)]);
const BAGS_IN = road([HOME_AT.tractor, TAIL, [10.6, 118, 180], mark(-9, 9.2, 0), mark(-0.6, 9.2, 0)]);
// The carts need the last metres straight: they are in line behind it when the next plane comes.
const BAGS_OUT = road([mark(-0.6, 9.2, 0), [36, 136.8, 80], [43.4, 130, 0], [47.1, 117.2, 0], [43.4, 113.4, -90], HOME_AT.tractor]);
const LOADER_IN = road([HOME_AT.loader, TAIL, [11, 119, 180], mark(DOORS.hold, 4.5, -90)]);
const LOADER_OFF = road([mark(DOORS.hold, 4.5, -90), mark(DOORS.hold, 10.5, -90)], -1);
const LOADER_OUT = road([mark(DOORS.hold, 10.5, -90), mark(2.5, 6.6, 0), ...homeward(HOME_AT.loader, 123)]);

const DRIVES: Record<"frontStairs" | "rearStairs" | "fuel" | "loader" | "tractor", Drive[]> = {
    frontStairs: [{ from: 0.4, to: 5, way: FRONT_IN }, { from: 55, to: 59.8, way: FRONT_IN, back: true }],
    rearStairs: [{ from: 0, to: 4.6, way: REAR_IN }, { from: 53, to: 58, way: REAR_IN, back: true }],
    loader: [{ from: 1.8, to: 12.4, way: LOADER_IN }, { from: 47.4, to: 49.4, way: LOADER_OFF }, { from: 49.4, to: 59.4, way: LOADER_OUT }],
    tractor: [{ from: 3.4, to: 14.4, way: BAGS_IN }, { from: 45.4, to: 56.4, way: BAGS_OUT }],
    fuel: [{ from: 5.4, to: 16.8, way: FUEL_IN }, { from: 43, to: 51.8, way: FUEL_OUT }],
};

/** Up to speed, along at a steady pace, and to a stop. */
const pace = (k: number) => {
    const [a, c] = [0.2, Math.min(Math.max(k, 0), 1)];
    const top = 1 / (1 - a);
    return c < a ? (top * c * c) / (2 * a) : c > 1 - a ? 1 - (top * (1 - c) * (1 - c)) / (2 * a) : top * (c - a / 2);
};

/** Where a vehicle is at `t`, or what it tows `behind` metres after it, on the same line. */
function drive(drives: Drive[], t: number, behind = 0): Place {
    let now = drives[0];
    for (const d of drives) if (t >= d.from) now = d;
    const k = pace((t - now.from) / (now.to - now.from));
    let s = now.way.length * (now.back ? 1 - k : k);
    // The carts still stand on the way in while the tractor is where the way out begins.
    let way = now.way;
    const before = drives[drives.indexOf(now) - 1];
    if (behind && s < behind && before) [way, s] = [before.way, before.way.length + s];
    return { ...way.at(s - behind), y: 0.06, pitch: 0, size: 1 };
}
const CART = 2.9;

/* ---------------------------------------------------------------- bags */

export const BAGS = 8;
/** The belt, from the hold's door down to the carts, in metres from the plane's middle line; and its height at each end. */
const BELT = { s0: 1.75, y0: 1.72, s1: 7.2, y1: 1 };
export const BELT_PITCH = Math.atan2(BELT.y0 - BELT.y1, BELT.s1 - BELT.s0);
const BELT_SECONDS = 2.2;
const HOP_SECONDS = 0.6;
const BAG_EVERY = 1.6;
const BAGS_OFF = 14.6;
const BAGS_ON = 30.6;

/** Eight bags on a cart: two by two, two high. The bottom ones first. */
const slot = (cart: Place, i: number): Place => {
    const [a, b, y] = [i & 1 ? 0.52 : -0.52, i & 2 ? 0.34 : -0.34, i & 4 ? 1.1 : 0.76];
    return { ...cart, x: cart.x + Math.sin(cart.h) * a + Math.cos(cart.h) * b, z: cart.z - Math.cos(cart.h) * a + Math.sin(cart.h) * b, y };
};
/** On the belt: k 0 at the hold, 1 at the bottom. */
const onBelt = (k: number): Place => {
    const [x, z] = world(DOORS.hold, BELT.s0 + (BELT.s1 - BELT.s0) * k);
    return { x, z, y: BELT.y0 + (BELT.y1 - BELT.y0) * k + 0.24, h: Math.PI / 4, pitch: BELT_PITCH, size: 1 };
};
const hop = (a: Place, b: Place, k: number): Place => {
    const m = (p: number, q: number) => p + (q - p) * k;
    return { x: m(a.x, b.x), y: m(a.y, b.y) + Math.sin(Math.PI * k) * 0.35, z: m(a.z, b.z), h: m(a.h, b.h), pitch: m(a.pitch, b.pitch), size: 1 };
};

/* ---------------------------------------------------------------- passengers */

export const PEOPLE = 12;
const WALK = 2.3;
type Walk = { length: number; at: (s: number) => Place };

/** A walk through points in the world, with heights. */
function walk(points: [number, number, number][]): Walk {
    const dist = [0];
    for (let i = 1; i < points.length; i++) dist.push(dist[i - 1] + Math.hypot(...points[i].map((v, k) => v - points[i - 1][k])));
    const length = dist[dist.length - 1];
    return {
        length,
        at: (s) => {
            let i = 1;
            while (i < points.length - 1 && dist[i] < s) i++;
            const [p, q] = [points[i - 1], points[i]];
            const k = (s - dist[i - 1]) / (dist[i] - dist[i - 1]);
            return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, z: p[2] + (q[2] - p[2]) * k, h: Math.atan2(q[0] - p[0], p[2] - q[2]), pitch: 0, size: 1 };
        },
    };
}
const up = ([x, z]: [number, number], y: number): [number, number, number] => [x, y, z];
/** From a seat to the terminal: the platform, the steps, clear of the left wing's tip, the gate, the door. */
const from = (door: number, ...round: [number, number, number][]) =>
    walk([up(world(door, -1.3), DOORS.floor), up(world(door, -2.9), DOORS.floor), up(world(door, -6.2), 0.08), ...round, [GATE.x, 0.05, GATE.z + 0.8], [GATE.x, 0.05, GATE.z - 2]]);
const HOME = [from(DOORS.front, [38.4, 0.05, 120.6], [35.8, 0.05, 113], [31, 0.05, 109.4]), from(DOORS.rear)];
/** Seven use the front door and five the back one. */
const doorOf = (i: number) => (i % 12 < 10 && i % 2 ? 1 : 0);
const place = (i: number) => Array.from({ length: i }, (_, k) => doorOf(k)).filter((d) => d === doorOf(i)).length;
const PEOPLE_OFF = 6.2;
const PEOPLE_ON = 29.6;

/* ---------------------------------------------------------------- the lot */

export type Turnaround = {
    vehicles: Record<Vehicle, Place>;
    /** The belt's tilt: flat to drive under the wing, up against the hold to work. */
    belt: number;
    /** The dark doorways, while they are open: front, rear, hold. And the fuel hose. */
    open: [boolean, boolean, boolean];
    hose: boolean;
    /** Eight coming off, then eight going on. */
    bags: Place[];
    /** Twelve getting off, then twelve getting on. */
    people: Place[];
};

/** Reduced motion stands still here: stairs up, bags half done, nobody mid-step. */
export const STILL_AT = 29.5;

export function turnaroundAt(t: number): Turnaround {
    const cart1 = drive(DRIVES.tractor, t, CART);
    const cart2 = drive(DRIVES.tractor, t, 2 * CART);
    const bags: Place[] = [];
    for (let i = 0; i < BAGS; i++) {
        // Off: hold, belt, second cart, and away with it. Emptied once the plane has gone.
        const k = t - (BAGS_OFF + i * BAG_EVERY);
        const to = slot(cart2, i);
        bags.push(
            k < 0
                ? HIDDEN
                : k < BELT_SECONDS
                  ? onBelt(k / BELT_SECONDS)
                  : k < BELT_SECONDS + HOP_SECONDS
                    ? hop(onBelt(1), to, (k - BELT_SECONDS) / HOP_SECONDS)
                    : { ...to, size: 1 - smooth(t - 80) },
        );
    }
    for (let i = 0; i < BAGS; i++) {
        // On: they come out on the first cart, the top ones first on to the belt.
        const k = t - (BAGS_ON + (BAGS - 1 - i) * BAG_EVERY);
        const at = slot(cart1, i);
        bags.push(k < 0 ? at : k < HOP_SECONDS ? hop(at, onBelt(1), k / HOP_SECONDS) : k < HOP_SECONDS + BELT_SECONDS ? onBelt(1 - (k - HOP_SECONDS) / BELT_SECONDS) : t < 81 ? HIDDEN : { ...at, size: smooth(t - 81) });
    }
    const people: Place[] = [];
    for (let i = 0; i < PEOPLE; i++) {
        const way = HOME[doorOf(i)];
        const s = (t - PEOPLE_OFF - place(i) * 0.95) * WALK;
        people.push(s < 0 || s > way.length ? HIDDEN : way.at(s));
    }
    for (let i = 0; i < PEOPLE; i++) {
        const way = HOME[doorOf(i)];
        const s = way.length - (t - PEOPLE_ON - i * 0.75) * WALK;
        const p = s < 0 || s > way.length ? HIDDEN : way.at(s);
        people.push(p.size ? { ...p, h: p.h + Math.PI } : p);
    }
    return {
        vehicles: {
            frontStairs: drive(DRIVES.frontStairs, t),
            rearStairs: drive(DRIVES.rearStairs, t),
            fuel: drive(DRIVES.fuel, t),
            loader: drive(DRIVES.loader, t),
            tractor: drive(DRIVES.tractor, t),
            cart1,
            cart2,
        },
        belt: BELT_PITCH * (smooth(t - 13) - smooth(t - 46)),
        open: [t > 5.2 && t < 54.6, t > 4.8 && t < 52.6, t > 13.4 && t < 46.2],
        hose: t > 17.4 && t < 42.4,
        bags,
        people,
    };
}
