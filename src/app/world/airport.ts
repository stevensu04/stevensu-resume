/**
 * The airport (WORLD2.md §14), as numbers: the two runways, the stand, the buildings, the paths the plane
 * and its tug follow, and the one clock that moves them. What happens round the parked plane is in
 * turnaround.ts, on the same clock. Plain data and functions with no imports, so
 * `scripts/world-air-check.mjs` can run a whole cycle. Metres; +x east, +z south; headings in radians,
 * 0 = north, clockwise.
 */
export const RUNWAY_B = { z: 141, x0: -46, x1: 46, half: 5 };
export const RUNWAY_T = { x: -80, z0: -37, z1: 55, half: 5 };
export const STAND = { x: 28, z: 124.5 };
export const TERMINAL = { x: 35, z: 101.5, w: 18, d: 7, h: 5.5 };
/** The control tower; its height is to the tip of the aerial on the roof. */
export const TOWER = { x: -42, z: 121, w: 4, d: 4, h: 15.5 };

/** The gap in the fence passengers walk through, and the terminal door behind it. */
export const GATE = { x: 28, z: 106.6 };

/** The apron's outline, and the fence that keeps people off it and the runway (posts along these lines). */
export const APRON: [number, number][] = [[-4.6, 136.2], [48.4, 136.2], [48.4, 107], [24.4, 107], [24.4, 110.8], [15.2, 110.8], [10.2, 112.9], [5, 113.8], [-4.6, 124.6]];
export const FENCES: [number, number][][] = [
    [[48.6, 106.6], [GATE.x + 1.6, 106.6]],
    [[GATE.x - 1.6, 106.6], [24, 106.6], [24, 110.3], [15, 110.3], [10, 112.3], [4.6, 113.2], [-5.2, 124.2], [-5.2, 129.3], [-47.6, 129.3]],
    // Taipei's, between the forecourt and the runway.
    [[-91.9, 57.2], [-91.9, 43]],
];

/**
 * Ground nothing may grow on: beside the runways (the wings reach 10 m from the centreline, and a crown
 * another 2), and the whole corner the plane turns in, which is also what the default camera sees first.
 */
export function onAirfield(x: number, z: number): boolean {
    return Math.abs(x - RUNWAY_T.x) < 13 || Math.abs(z - RUNWAY_B.z) < 13 || (x > -11 && z > 109) || (x > 22 && z > 105.5);
}

type At = { x: number; z: number; h: number };
type Track = { length: number; end: At; at: (s: number) => At };
type Leg = { len: number } | { turn: number; r: number };

/** A path of straights and arcs, from (x, z) facing `heading` degrees. */
function track(x: number, z: number, heading: number, legs: Leg[]): Track {
    const parts: { len: number; at: (s: number) => At }[] = [];
    let h = (heading * Math.PI) / 180;
    for (const leg of legs) {
        const [x0, z0, h0] = [x, z, h];
        let part: { len: number; at: (s: number) => At };
        if ("len" in leg) part = { len: leg.len, at: (s) => ({ x: x0 + Math.sin(h0) * s, z: z0 - Math.cos(h0) * s, h: h0 }) };
        else {
            const side = Math.sign(leg.turn);
            const cx = x0 + Math.cos(h0) * leg.r * side;
            const cz = z0 + Math.sin(h0) * leg.r * side;
            part = {
                len: (Math.abs(leg.turn) * Math.PI * leg.r) / 180,
                at: (s) => {
                    const a = h0 + (side * s) / leg.r;
                    return { x: cx - Math.cos(a) * leg.r * side, z: cz - Math.sin(a) * leg.r * side, h: a };
                },
            };
        }
        parts.push(part);
        ({ x, z, h } = part.at(part.len));
    }
    const length = parts.reduce((sum, p) => sum + p.len, 0);
    return {
        length,
        end: { x, z, h },
        at: (u) => {
            let s = Math.min(Math.max(u, 0), length);
            for (const p of parts) {
                if (s <= p.len) return p.at(s);
                s -= p.len;
            }
            return { x, z, h };
        },
    };
}

/** Somewhere to drive to: metres, and the way the vehicle faces, in degrees (0 = north, clockwise). */
export type Mark = [x: number, z: number, facing: number];
export type Road = { length: number; at: (s: number) => At };

/**
 * The vehicles' yard: they wait side by side in the apron's north-east corner, the only ground the plane's wings
 * never cross. Airport.tsx paints their bays from this, and turnaround.ts drives them out and home again.
 */
export const HOME_AT = {
    rearStairs: [38, 108.3, 270],
    fuel: [40.8, 110.7, 270],
    tractor: [38, 113.4, 270],
    loader: [41.8, 116.4, 270],
    frontStairs: [43.9, 119.5, 270],
} satisfies Record<string, Mark>;
/** Where the tug waits, facing south with its towbar behind it. */
export const TUG_AT: Mark = [46.9, 133.2, 180];
/** Beside the yard, on the grass at the island's edge: its floodlight, and the store for chargers, cones and chocks. */
export const FLOODLIGHT = { x: 49.3, z: 114.5, h: 8.2 };
export const YARD_STORE = { x: 49.3, z: 109.6, w: 1.2, d: 3.6, h: 1.6 };

/**
 * A smooth drive through some marks, by distance. `gear` −1 reverses: it moves the other way along its own
 * nose. Before the first mark and after the last it runs on straight, for whatever is being towed.
 */
export function road(marks: Mark[], gear: 1 | -1 = 1): Road {
    const points: At[] = [];
    const dist: number[] = [];
    const way = (h: number): [number, number] => [Math.sin(h) * gear, -Math.cos(h) * gear];
    for (let i = 0; i + 1 < marks.length; i++) {
        const [ax, az, a] = marks[i];
        const [bx, bz, b] = marks[i + 1];
        const [ad, bd] = [way((a * Math.PI) / 180), way((b * Math.PI) / 180)];
        const l = Math.hypot(bx - ax, bz - az) * 0.4;
        const [cx, cz, dx, dz] = [ax + ad[0] * l, az + ad[1] * l, bx - bd[0] * l, bz - bd[1] * l];
        for (let k = i ? 1 : 0; k <= 32; k++) {
            const t = k / 32;
            const q = 1 - t;
            const x = q * q * q * ax + 3 * q * q * t * cx + 3 * q * t * t * dx + t * t * t * bx;
            const z = q * q * q * az + 3 * q * q * t * cz + 3 * q * t * t * dz + t * t * t * bz;
            const tx = q * q * (cx - ax) + 2 * q * t * (dx - cx) + t * t * (bx - dx);
            const tz = q * q * (cz - az) + 2 * q * t * (dz - cz) + t * t * (bz - dz);
            const last = points.at(-1);
            let h = Math.atan2(tx * gear, -tz * gear);
            if (last) h += Math.round((last.h - h) / (2 * Math.PI)) * 2 * Math.PI;
            dist.push(last ? dist[dist.length - 1] + Math.hypot(x - last.x, z - last.z) : 0);
            points.push({ x, z, h });
        }
    }
    const length = dist[dist.length - 1];
    return {
        length,
        at: (s) => {
            if (s <= 0 || s >= length) {
                const p = points[s <= 0 ? 0 : points.length - 1];
                const over = s <= 0 ? s : s - length;
                return { x: p.x + way(p.h)[0] * over, z: p.z + way(p.h)[1] * over, h: p.h };
            }
            let i = 1;
            while (dist[i] < s) i++;
            const [p, q] = [points[i - 1], points[i]];
            const k = (s - dist[i - 1]) / (dist[i] - dist[i - 1]);
            return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, h: p.h + (q.h - p.h) * k };
        },
    };
}

const Q = Math.SQRT1_2;
const OFF = RUNWAY_B.z - STAND.z;
// Off the runway: 45° left, straight, then 90° right on to the stand, nose to the south-east.
const [R1, R2] = [12, 7];
const STRAIGHT = (OFF - R1 * (1 - Q)) / Q;
const DX = R1 * Q + STRAIGHT * Q + 2 * R2 * Q;
const LEAD_X = STAND.x - DX;
const LEAD_IN = track(LEAD_X, RUNWAY_B.z, 90, [{ turn: -45, r: R1 }, { len: STRAIGHT }, { turn: 90, r: R2 }]);
// The tug pulls it forward: straight on, then 135° right on to the runway, facing west.
const R3 = 9.5;
const TOW = track(STAND.x, STAND.z, 135, [{ len: (OFF - R3 * (1 + Q)) / Q }, { turn: 135, r: R3 }]);
const LIFT_X = -30;
const TOUCH_X = -40;
const TAIPEI_Z = { touch: 47, stop: 8, lift: -36 };
/** On the way out it leaves the island, then climbs once round the Wheel (Steven, 22 Dec 2026: straight across took only 6 s). */
const LAP = { x: -50, r: 44 };
const OUT = track(LIFT_X, RUNWAY_B.z, 270, [
    { len: LIFT_X - LAP.x },
    { turn: 360, r: LAP.r },
    { turn: 90, r: LAP.x - RUNWAY_T.x },
    { len: RUNWAY_B.z - 30 - TAIPEI_Z.touch },
]);
const BACK = track(RUNWAY_T.x, TAIPEI_Z.lift, 0, [
    { len: 14 },
    { turn: -180, r: 20.5 },
    { len: RUNWAY_B.z - 36 + 50 },
    { turn: -90, r: 36 },
    { len: TOUCH_X - (RUNWAY_T.x - 41 + 36) },
]);
/** It joins the runway facing west; the tug lets go there. */
export const TRACKS = { LEAD_IN, TOW, OUT, BACK };

/**
 * The runway lights, [x, z, green at an end]: white along both edges, green across both ends, just off the tarmac,
 * and none where the plane and the tug cross the edge. They shine after dark (NightLife.tsx).
 */
export const RUNWAY_LIGHTS: [number, number, boolean][] = [];
{
    const lights: [u: number, across: number, green: boolean, alongX: boolean][] = [];
    for (const [a0, a1, half, alongX] of [[RUNWAY_B.x0, RUNWAY_B.x1, RUNWAY_B.half, true], [RUNWAY_T.z0, RUNWAY_T.z1, RUNWAY_T.half, false]] as const) {
        const n = Math.round((a1 - a0) / 7.7);
        for (let i = 0; i <= n; i++) for (const side of [-1, 1]) lights.push([a0 + ((a1 - a0) * i) / n, side * (half + 0.35), false, alongX]);
        for (const u of [a0 - 0.35, a1 + 0.35]) for (const k of [-0.6, -0.2, 0.2, 0.6]) lights.push([u, k * half, true, alongX]);
    }
    const crossed = (x: number, z: number) => [LEAD_IN, TOW].some((t) => Array.from({ length: Math.ceil(t.length) }, (_, s) => t.at(s)).some((p) => Math.hypot(p.x - x, p.z - z) < 4));
    for (const [u, across, green, alongX] of lights) {
        const [x, z] = alongX ? [u, RUNWAY_B.z + across] : [RUNWAY_T.x + across, u];
        if (!crossed(x, z)) RUNWAY_LIGHTS.push([x, z, green]);
    }
}

export const smooth = (k: number) => {
    const c = Math.min(Math.max(k, 0), 1);
    return c * c * (3 - 2 * c);
};
const altOut = (u: number) => 26 * Math.min(smooth(u / 90), smooth((OUT.length - u) / 110));
const altBack = (u: number) => 26 * Math.min(smooth(u / 115), smooth((BACK.length - u) / 110));

/** Speeds, m/s: out, back, and the taxi speed off the runway. */
const [V_OUT, V_BACK, V_TAXI] = [21.8, 21.8, 6];
const TAKE_OFF = TOW.end.x - LIFT_X;
const LANDING = LEAD_X - TOUCH_X;
const T_LAND = TAIPEI_Z.touch - TAIPEI_Z.stop;
const T_LIFT = TAIPEI_Z.stop - TAIPEI_Z.lift;

/** The timetable. It starts as the plane stops on its stand; what happens there is in turnaround.ts. */
const DURATION = {
    parked: 60,
    hitch: 5,
    tow: 9,
    unhitch: 9,
    takeOff: (2 * TAKE_OFF) / V_OUT,
    out: OUT.length / V_OUT,
    landTaipei: (2 * T_LAND) / V_OUT,
    taipei: 10,
    liftTaipei: (2 * T_LIFT) / V_BACK,
    back: BACK.length / V_BACK,
    landing: (2 * LANDING) / (V_BACK + V_TAXI),
    leadIn: (2 * LEAD_IN.length) / V_TAXI,
};
export type AirPhase = keyof typeof DURATION;
export const AIR_PHASES = Object.entries(DURATION) as [AirPhase, number][];
export const AIR_CYCLE = AIR_PHASES.reduce((sum, [, d]) => sum + d, 0);

const startOf = (phase: AirPhase) => AIR_PHASES.slice(0, AIR_PHASES.findIndex(([name]) => name === phase)).reduce((sum, [, d]) => sum + d, 0);
/**
 * The window seat, each way: aboard from `from`, for `seconds`, on the side that looks into the big turn. On the way
 * out that is the right, over South Bank's Wheel; on the way back the left, over Taipei 101 and then Brisbane.
 */
export const FLIGHTS = {
    taipei: { from: startOf("takeOff") - 3, seconds: startOf("taipei") + 1 - (startOf("takeOff") - 3), side: 1 },
    brisbane: { from: startOf("liftTaipei") - 2.5, seconds: AIR_CYCLE + 0.5 - (startOf("liftTaipei") - 2.5), side: -1 },
} as const;

export type PlanePose = { x: number; y: number; z: number; h: number; pitch: number; bank: number };
export type AirState = { phase: AirPhase; k: number; plane: PlanePose; tug: { x: number; z: number; h: number } };

const flat = (p: At): PlanePose => ({ x: p.x, y: 0, z: p.z, h: p.h, pitch: 0, bank: 0 });
/** In the air: nose follows the climb, wings lean into the turn (both read off the path itself), and it eases into each turn. */
function flying(t: Track, alt: (u: number) => number, u: number): PlanePose {
    const p = t.at(u);
    return { ...flat(p), h: headingAt(t, u), y: alt(u), pitch: Math.atan2(alt(Math.min(u + 1, t.length)) - alt(Math.max(u - 1, 0)), 2) * 0.7, bank: (t.at(u + 7).h - t.at(u - 7).h) * 0.85 };
}
/** The path goes from straight to round at once. The nose takes 14 m over it (less at the end), or the view from the seat would jerk. */
const headingAt = (t: Track, u: number) => {
    const reach = Math.min(7, Math.max(t.length - u, 0)) / 7;
    let sum = 0;
    for (let k = -7; k <= 7; k++) sum += t.at(u + k * reach).h;
    return sum / 15;
};
/** Straight along a runway, speeding up from rest or slowing from v0 to v1, over `len` metres. */
const run = (k: number, len: number, v0: number, v1: number) => (len * (v0 * k + ((v1 - v0) * k * k) / 2)) / ((v0 + v1) / 2);

/** The tug's place with its towbar on the nose: 15 m ahead of the plane's middle. */
const TUG_AHEAD = 15.5;
const ahead = (p: { x: number; z: number; h: number }, d: number) => ({ x: p.x + Math.sin(p.h) * d, z: p.z - Math.cos(p.h) * d, h: p.h });
const HOOKED = ahead(TOW.at(0), TUG_AHEAD);
const LET_GO = ahead(TOW.end, TUG_AHEAD);
// Out to line up with the plane, then backwards until the towbar meets its nose.
const TUG_OUT = road([TUG_AT, [45.4, 141, 150]]);
const TUG_BACK = road([[45.4, 141, 150], [HOOKED.x, HOOKED.z, 135]], -1);
// Off the runway to the north, clear of the wing, and home along the apron.
const TUG_HOME = road([[LET_GO.x, LET_GO.z, 270], [LET_GO.x - 6.5, 134, 360], [LET_GO.x, 127.6, 450], [41.4, 127, 450], [TUG_AT[0], TUG_AT[1], 540]]);

/** Everything that moves at the airport, at `t` seconds: one clock, so nothing can drift. */
export function airAt(t: number): AirState {
    let s = ((t % AIR_CYCLE) + AIR_CYCLE) % AIR_CYCLE;
    let phase: AirPhase = "parked";
    let k = 0;
    for (const [name, d] of AIR_PHASES) {
        phase = name;
        k = d ? s / d : 1;
        if (s < d) break;
        s -= d;
    }
    const stand = flat(TOW.at(0));
    const line = flat(TOW.end);
    const runway = (x: number, h: number): PlanePose => ({ x, y: 0, z: RUNWAY_B.z, h, pitch: 0, bank: 0 });
    const west = (3 * Math.PI) / 2;
    let tug: AirState["tug"] = TUG_OUT.at(0);
    let plane = stand;
    if (phase === "hitch") {
        tug = k < 0.45 ? TUG_OUT.at(TUG_OUT.length * smooth(k / 0.45)) : TUG_BACK.at(TUG_BACK.length * smooth((k - 0.45) / 0.55));
    } else if (phase === "tow") {
        plane = flat(TOW.at(TOW.length * smooth(k)));
        tug = ahead(plane, TUG_AHEAD);
    } else if (phase === "unhitch") {
        plane = line;
        tug = TUG_HOME.at(TUG_HOME.length * smooth(k));
    } else if (phase === "takeOff") plane = runway(TOW.end.x - run(k, TAKE_OFF, 0, V_OUT), west);
    else if (phase === "out") plane = flying(OUT, altOut, OUT.length * k);
    else if (phase === "landTaipei") plane = { ...stand, x: RUNWAY_T.x, z: TAIPEI_Z.touch - run(k, T_LAND, V_OUT, 0), h: 2 * Math.PI };
    else if (phase === "taipei") plane = { ...stand, x: RUNWAY_T.x, z: TAIPEI_Z.stop, h: 0 };
    else if (phase === "liftTaipei") plane = { ...stand, x: RUNWAY_T.x, z: TAIPEI_Z.stop - run(k, T_LIFT, 0, V_BACK), h: 0 };
    else if (phase === "back") plane = flying(BACK, altBack, BACK.length * k);
    else if (phase === "landing") {
        const x = TOUCH_X + run(k, LANDING, V_BACK, V_TAXI);
        plane = runway(x, headingAt(LEAD_IN, x - LEAD_X)); // it leaves the runway in a bend, which starts here
    } else if (phase === "leadIn") {
        const u = run(k, LEAD_IN.length, V_TAXI, 0);
        plane = { ...flat(LEAD_IN.at(u)), h: headingAt(LEAD_IN, u) };
    }
    return { phase, k, plane, tug };
}

/**
 * The way from Taipei to Brisbane as the plane flies it, for the tour's gold line: up Taipei's runway, round
 * behind Taipei 101, down on to the airport's runway and in to the stand. [x, height, z], metres.
 */
export function flightHome(step = 4): [number, number, number][] {
    const out: [number, number, number][] = [[RUNWAY_T.x, 0, RUNWAY_T.z1 - 3]];
    for (let u = 0; u < BACK.length + step; u += step) {
        const p = BACK.at(u);
        out.push([p.x, altBack(Math.min(u, BACK.length)), p.z]);
    }
    for (let u = 0; u < LEAD_IN.length + step; u += step) {
        const p = LEAD_IN.at(u);
        out.push([p.x, 0, p.z]);
    }
    return out;
}
