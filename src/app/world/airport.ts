/**
 * The airport (WORLD2.md §14), as numbers: the two runways, the stand, the buildings, the paths the plane
 * and its tug follow, and the one clock that moves them. Plain data and functions with no imports, so
 * `scripts/world-air-check.mjs` can run a whole cycle. Metres; +x east, +z south; headings in radians,
 * 0 = north, clockwise.
 */
export const RUNWAY_B = { z: 141, x0: -46, x1: 46, half: 5 };
export const RUNWAY_T = { x: -80, z0: -37, z1: 55, half: 5 };
export const STAND = { x: 28, z: 124.5 };
export const TERMINAL = { x: 35, z: 101.5, w: 18, d: 7, h: 5.5 };
export const TOWER = { x: -42, z: 121, w: 4, d: 4, h: 14 };

/** The apron's outline, and the fence that keeps people off it and the runway (posts along these lines). */
export const APRON: [number, number][] = [[-4.6, 136.2], [46, 136.2], [46, 107], [24.4, 107], [24.4, 110.8], [15.2, 110.8], [10.2, 112.9], [5, 113.8], [-4.6, 124.6]];
export const FENCES: [number, number][][] = [
    [[47.6, 106.6], [24, 106.6], [24, 110.3], [15, 110.3], [10, 112.3], [4.6, 113.2], [-5.2, 124.2], [-5.2, 129.3], [-47.6, 129.3]],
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
const OUT = track(LIFT_X, RUNWAY_B.z, 270, [{ len: LIFT_X - (RUNWAY_T.x + 30) }, { turn: 90, r: 30 }, { len: RUNWAY_B.z - 30 - TAIPEI_Z.touch }]);
const BACK = track(RUNWAY_T.x, TAIPEI_Z.lift, 0, [
    { len: 14 },
    { turn: -180, r: 20.5 },
    { len: RUNWAY_B.z - 36 + 50 },
    { turn: -90, r: 36 },
    { len: TOUCH_X - (RUNWAY_T.x - 41 + 36) },
]);
export const TRACKS = { LEAD_IN, TOW, OUT, BACK };

const smooth = (k: number) => {
    const c = Math.min(Math.max(k, 0), 1);
    return c * c * (3 - 2 * c);
};
const altOut = (u: number) => 11 * smooth(u < OUT.length / 2 ? (2 * u) / OUT.length : (2 * (OUT.length - u)) / OUT.length);
const altBack = (u: number) => 26 * Math.min(smooth(u / 115), smooth((BACK.length - u) / 110));

/** Speeds, m/s: out, back, and the taxi speed off the runway. */
const [V_OUT, V_BACK, V_TAXI] = [21.8, 25.8, 6];
const TAKE_OFF = TOW.end.x - LIFT_X;
const LANDING = LEAD_X - TOUCH_X;
const T_LAND = TAIPEI_Z.touch - TAIPEI_Z.stop;
const T_LIFT = TAIPEI_Z.stop - TAIPEI_Z.lift;

/**
 * The timetable. The full turnaround (Phase 5) keeps the plane on the stand for 78 s; with no bags or
 * passengers to watch yet, it waits only 10 s here.
 */
const DURATION = {
    parked: 10,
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

export type PlanePose = { x: number; y: number; z: number; h: number; pitch: number; bank: number };
export type AirState = { phase: AirPhase; k: number; plane: PlanePose; tug: { x: number; z: number; h: number } };

const flat = (p: At): PlanePose => ({ x: p.x, y: 0, z: p.z, h: p.h, pitch: 0, bank: 0 });
/** In the air: nose follows the climb, wings lean into the turn (both read off the path itself). */
function flying(t: Track, alt: (u: number) => number, u: number): PlanePose {
    const p = t.at(u);
    return { ...flat(p), y: alt(u), pitch: Math.atan2(alt(Math.min(u + 1, t.length)) - alt(Math.max(u - 1, 0)), 2) * 0.7, bank: (t.at(u + 7).h - t.at(u - 7).h) * 1.1 };
}
/** Straight along a runway, speeding up from rest or slowing from v0 to v1, over `len` metres. */
const run = (k: number, len: number, v0: number, v1: number) => (len * (v0 * k + ((v1 - v0) * k * k) / 2)) / ((v0 + v1) / 2);

/** The tug's place with its towbar on the nose: 15 m ahead of the plane's middle. */
const TUG_AHEAD = 15.5;
const ahead = (p: { x: number; z: number; h: number }, d: number) => ({ x: p.x + Math.sin(p.h) * d, z: p.z - Math.cos(p.h) * d, h: p.h });
/** Where the tug waits, beside the apron. */
const YARD = { x: 43, z: 122, h: Math.PI };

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
    const mix = (a: number, b: number, q: number) => a + (b - a) * q;
    let tug: AirState["tug"] = YARD;
    let plane = stand;
    if (phase === "hitch") {
        const at = ahead(stand, TUG_AHEAD);
        const q = smooth(k);
        tug = { x: mix(YARD.x, at.x, q), z: mix(YARD.z, at.z, q), h: mix(YARD.h, at.h, q) };
    } else if (phase === "tow") {
        plane = flat(TOW.at(TOW.length * smooth(k)));
        tug = ahead(plane, TUG_AHEAD);
    } else if (phase === "unhitch") {
        plane = line;
        const at = ahead(line, TUG_AHEAD);
        // Off the runway to the north, then back along the apron.
        const q = smooth(k);
        tug = q < 0.4 ? { x: at.x - q * 8, z: mix(at.z, 131, q / 0.4), h: at.h + q * 1.6 } : { x: mix(at.x - 3.2, YARD.x, (q - 0.4) / 0.6), z: mix(131, YARD.z, (q - 0.4) / 0.6), h: mix(at.h + 0.64, YARD.h + 2 * Math.PI, (q - 0.4) / 0.6) };
    } else if (phase === "takeOff") plane = runway(TOW.end.x - run(k, TAKE_OFF, 0, V_OUT), west);
    else if (phase === "out") plane = flying(OUT, altOut, OUT.length * k);
    else if (phase === "landTaipei") plane = { ...stand, x: RUNWAY_T.x, z: TAIPEI_Z.touch - run(k, T_LAND, V_OUT, 0), h: 2 * Math.PI };
    else if (phase === "taipei") plane = { ...stand, x: RUNWAY_T.x, z: TAIPEI_Z.stop, h: 0 };
    else if (phase === "liftTaipei") plane = { ...stand, x: RUNWAY_T.x, z: TAIPEI_Z.stop - run(k, T_LIFT, 0, V_BACK), h: 0 };
    else if (phase === "back") plane = flying(BACK, altBack, BACK.length * k);
    else if (phase === "landing") plane = runway(TOUCH_X + run(k, LANDING, V_BACK, V_TAXI), Math.PI / 2);
    else if (phase === "leadIn") plane = flat(LEAD_IN.at(run(k, LEAD_IN.length, V_TAXI, 0)));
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
