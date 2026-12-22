/**
 * The Brisbane Metro's two rounds, and how an articulated bus lies along one (scene/Transit.tsx drives them).
 * Plain numbers with no three.js, so scripts/world-bus-check.mjs can drive the same bus round the same roads.
 */
import { LANE, busAWay } from "./land";
import { RING } from "./zones";

/** How round the corners are. */
const BEND = { a: 6.5, b: 3.5 };

/** Rear to front: the long car carries the cab. */
export const CARS = [3.8, 4.4, 8];
export const BELLOWS = 0.9;
export const TOTAL = CARS.reduce((a, b) => a + b, 0) + BELLOWS * (CARS.length - 1);
export const NOSE = TOTAL / 2;
/** The front door, measured back from the nose. */
export const FRONT_DOOR = 1.3;
/** Half its width, over the wheels. */
export const BUS_HALF = 1.27;

type Pt = [number, number];
/** A corner of a route, and the radius of its bend where that isn't the route's own. */
type Corner = [x: number, z: number, r?: number];
type Segment = { len: number; at: (s: number) => { x: number; z: number; hx: number; hz: number } };

/**
 * A closed route through `way` (right-angled corners, walked in order), with each corner rounded by a
 * quarter circle of its own radius, or `bend`. Returns the segments and the total length.
 */
function route(way: Corner[], bend: number): { segments: Segment[]; length: number } {
    const n = way.length;
    const dir = (i: number): Pt => {
        const [ax, az] = way[i];
        const [bx, bz] = way[(i + 1) % n];
        const l = Math.hypot(bx - ax, bz - az);
        return [(bx - ax) / l, (bz - az) / l];
    };
    const segments: Segment[] = [];
    for (let i = 0; i < n; i++) {
        const d = dir(i);
        const [ax, az] = way[i];
        const [bx, bz, r = bend] = way[(i + 1) % n];
        // The straight run, trimmed by the bends at both ends.
        const from = way[i][2] ?? bend;
        const x0 = ax + d[0] * from;
        const z0 = az + d[1] * from;
        const len = Math.hypot(bx - ax, bz - az) - from - r;
        segments.push({ len, at: (s) => ({ x: x0 + d[0] * s, z: z0 + d[1] * s, hx: d[0], hz: d[1] }) });
        // The arc at the next corner, from heading d to the heading after it.
        const dOut = dir((i + 1) % n);
        const cx = bx - d[0] * r + dOut[0] * r;
        const cz = bz - d[1] * r + dOut[1] * r;
        const a: Pt = [-dOut[0], -dOut[1]];
        const b: Pt = d;
        segments.push({
            len: (Math.PI / 2) * r,
            at: (s) => {
                const t = (s / ((Math.PI / 2) * r)) * (Math.PI / 2);
                const c = Math.cos(t);
                const sn = Math.sin(t);
                return {
                    x: cx + r * (a[0] * c + b[0] * sn),
                    z: cz + r * (a[1] * c + b[1] * sn),
                    hx: -a[0] * sn + b[0] * c,
                    hz: -a[1] * sn + b[1] * c,
                };
            },
        });
    }
    return { segments, length: segments.reduce((sum, s) => sum + s.len, 0) };
}

export type Pose = { x: number; z: number; hx: number; hz: number };
export type Route = ReturnType<typeof route> & { place: (u: number) => Pose };

function makeRoute(way: Corner[], bend: number): Route {
    const base = route(way, bend);
    return {
        ...base,
        place: (u) => {
            let s = ((u % base.length) + base.length) % base.length;
            for (const seg of base.segments) {
                if (s <= seg.len) return seg.at(s);
                s -= seg.len;
            }
            return base.segments[0].at(0);
        },
    };
}

const { west, east, north, south } = RING;
/**
 * Bus A: clockwise, in the outer lanes (the left-hand side of the road for it), and from the night street
 * over the Story Bridge, round the southern island's loop and back.
 */
export const ROUTE_A = makeRoute(busAWay(RING), BEND.a);
/** Bus B: anticlockwise, in the inner lanes. */
export const ROUTE_B = makeRoute(
    [
        [east - LANE, north + LANE],
        [west + LANE, north + LANE],
        [west + LANE, south - LANE],
        [east - LANE, south - LANE],
    ],
    BEND.b,
);

/**
 * Where each piece of an articulated bus is (27 Nov 2026), in `busPieces` order: the cars rear to
 * front, then the bellows. Worked back from the nose: each car's front and rear ends both sit on the
 * route, a straight car-length apart, and each bellows spans the gap from one car's rear to the next
 * car's front. So the joints stay joined and the bus folds round a bend, where placing every piece
 * by its own centre's tangent pulled the cars apart (they looked as if the bus were coming apart).
 */
export function articulate(route: Route, u: number): Pose[] {
    const cars: Pose[] = [];
    const bellows: Pose[] = [];
    let front = u + NOSE;
    let pf = route.place(front);
    /** The route distance behind `sf` whose point is a straight `len` from `p`. */
    const behind = (sf: number, p: Pose, len: number) => {
        let sr = sf - len;
        for (let k = 0; k < 4; k++) {
            const q = route.place(sr);
            sr -= len - Math.hypot(p.x - q.x, p.z - q.z);
        }
        return sr;
    };
    const span = (a: Pose, b: Pose): Pose => {
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const d = Math.hypot(dx, dz) || 1;
        return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hx: dx / d, hz: dz / d };
    };
    for (let i = CARS.length - 1; i >= 0; i--) {
        const rear = behind(front, pf, CARS[i]);
        const pr = route.place(rear);
        cars[i] = span(pf, pr);
        if (i > 0) {
            const next = behind(rear, pr, BELLOWS);
            const pn = route.place(next);
            bellows[i - 1] = span(pr, pn);
            front = next;
            pf = pn;
        }
    }
    return [...cars, ...bellows];
}

/** How far ahead a bus looks for someone in its way, and how far short of them it stops, metres. */
const LOOK = 10;
const SHORT = 1.5;

/**
 * How far a bus at `u` can go before someone at (x, z) is in its way; Infinity if they aren't. It looks along the
 * road it is about to drive, and only for someone it would touch (`reach`). Looking straight ahead of its nose, as it
 * did until 22 Dec 2026, stopped it for good on a bend for anyone standing off the road that way, such as Steven
 * at his starting place, and a wider reach stopped it short of its own stop for someone waiting at the kerb.
 */
export function roomBefore(route: Route, u: number, x: number, z: number, reach: number): number {
    const nose = route.place(u + NOSE);
    if (Math.hypot(x - nose.x, z - nose.z) > NOSE + LOOK + reach) return Infinity;
    // From the middle of the bus, for someone already beside it.
    for (let s = -NOSE; s < LOOK; s += 0.5) {
        const at = route.place(u + NOSE + s);
        if (Math.hypot(x - at.x, z - at.z) < reach) return Math.max(0, s - SHORT);
    }
    return Infinity;
}
