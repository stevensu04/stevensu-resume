/**
 * The second layout of `/world` (WORLD2.md §14), as numbers: two islands with the river between them,
 * an airport, and Taipei on the west. **Phase 0, the spike:** it is on only in development, at
 * `/world?layout=2`; production always gets the layout visitors know. Plain data and functions, no
 * three.js, so a script can check it. Metres; +x east, +z south; headings in radians, 0 = north,
 * clockwise.
 */
export const LAYOUT2 =
    process.env.NODE_ENV === "development" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("layout") === "2";

/** The water's surface: 7 m down, so the ferry passes under a bridge whose deck is at road level. */
export const WATER2 = -7;

/** Rounded rectangles, as Island.tsx draws them. */
export const BRISBANE2 = { cx: 0, cz: 18.75, hw: 50.5, hd: 42.75, r: 6 }; // z −24…61.5
export const SOUTH2 = { cx: 0, cz: 119, hw: 50.5, hd: 32, r: 6 }; // the new island, z 87…151
export const TAIPEI2 = { cx: -90.5, cz: 9, hw: 20.5, hd: 49, r: 6 }; // x −111…−70
export const PLATFORM_MAIN = { cx: 0, cz: 63.5, hw: 57, hd: 94, r: 16 };
export const PLATFORM_TAIPEI = { cx: -90.5, cz: 9, hw: 27, hd: 55.5, r: 14 };

/** How far E.SUN and StarLens move from the old ferry landing to Taipei. */
export const TAIPEI_SHIFT = LAYOUT2 ? { x: -73.3, z: 65.3 } : { x: 0, z: 0 };

/** The Star's lot, in the north-west corner. */
export const STAR2 = { x: -31, z: -18 };

/* ---------------------------------------------------------------- the bridge */

/** Truss ends, piers, and the height of the top chord over them and in the middle. */
export const BRIDGE2 = { x: -4, z0: 60, z1: 88.5, pierA: 65.25, pierB: 83.25, peak: 6.4, dip: 1.25, half: 4.1, path: 1.7 };
const ANCHOR = BRIDGE2.pierA - BRIDGE2.z0;

/** The top chord's height above the road: up to each pier, sagging between them (Steven's photo). */
export function chord2(z: number): number {
    const { pierA: a, pierB: b, peak, dip } = BRIDGE2;
    if (z < a || z > b) {
        const t = Math.min(1, (z < a ? a - z : z - b) / ANCHOR);
        return 0.25 + (peak - 0.25) * Math.pow(1 - t, 1.12);
    }
    const t = Math.min(z - a, b - z) / ((b - a) / 2);
    return dip + (peak - dip) * Math.pow(1 - t, 2.5);
}

/* ---------------------------------------------------------------- roads and buses */

/** The bus loop on the new island: down the bridge, east, south, back west. Lane centrelines. */
export const LOOP2 = { z1: 93, z2: 107, x2: 20 };

/** Bus A's waypoints: today's ring, with the bridge and the loop let into its south side. */
export function busA2(ring: { west: number; east: number; north: number; south: number }, lane: number): [number, number][] {
    const { x } = BRIDGE2;
    const { z1, z2, x2 } = LOOP2;
    return [
        [ring.west - lane, ring.north - lane],
        [ring.east + lane, ring.north - lane],
        [ring.east + lane, ring.south + lane],
        [x + lane, ring.south + lane],
        [x + lane, z1],
        [x2, z1],
        [x2, z2],
        [x - lane, z2],
        [x - lane, ring.south + lane],
        [ring.west - lane, ring.south + lane],
    ];
}

/* ---------------------------------------------------------------- the ferry */

export const FERRY2 = { lane: 74.3, dockX: 26, pontoon: { minX: 11, maxX: 27, minZ: 66.9, maxZ: 70.9 } };

/* ---------------------------------------------------------------- the airport */

export const RUNWAY_B = { z: 141, x0: -46, x1: 46, half: 5 };
export const RUNWAY_T = { x: -80, z0: -37, z1: 55, half: 5 };
export const STAND = { x: 28, z: 124 };
export const AIRPORT = {
    terminal: { x: 35, z: 101.5, w: 18, d: 7, h: 5.5 },
    tower: { x: -42, z: 121, w: 4, d: 4, h: 14 },
    stop: { x: 24.3, z: 101 },
    southBankStop: { x: 4, z: 110.8 },
};
export const WHEEL2 = { x: -40, z: 98.5 };
export const LETTERS2 = { x0: -29.5, z: 125.5 };
/** Streets Beach turns a quarter and moves here (its own centre). */
export const BEACH2 = { x: -20, z: 106 };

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
 * The spike's timetable. The full turnaround (Phase 5) keeps the plane on the stand for 78 s; with no
 * bags or passengers to watch yet, it waits only 10 s here.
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

/** The spike's few trees on the new ground (x, z). None within 11 m of a runway's centreline: the wings reach 10 m. */
export const TREES2: [number, number][] = [
    [-47, 90.5], [-34, 111], [-47, 109], [-36, 121], [-47, 126.5], [31, 91.5], [38, 90.5], [45, 93], [47, 100], [8, 100], [13.5, 100], [-8, 118], [-32, 90.5], [-7.5, 126.5],
    [-109, 38], [-108.5, 54], [-99.8, 54.5], [-109, 20], [-109, -8], [-109, -22], [-109, -32], [-94, -37],
];

/* ---------------------------------------------------------------- walking */

/** Where Steven can stand past Brisbane: the bridge's two footpaths and the new island, short of the apron. */
export const AREAS2 = [
    ...[-1, 1].map((side) => {
        const x = BRIDGE2.x + side * (BRIDGE2.half + 0.2 + BRIDGE2.path / 2);
        return { minX: x - 1.1, maxX: x + 1.1, minZ: 60, maxZ: 88.8 };
    }),
    { minX: -46.5, maxX: 23, minZ: 88.5, maxZ: 110 },
    { minX: 22.5, maxX: 46.5, minZ: 88.5, maxZ: 106 },
    { minX: -46.5, maxX: -4, minZ: 109.5, maxZ: 129 },
];

/** What he can't walk through there (centre, width, depth), as in placements.ts. */
export const SOLIDS2 = [
    { x: STAR2.x, z: STAR2.z + 1, w: 24, d: 13 },
    AIRPORT.terminal,
    AIRPORT.tower,
    { x: WHEEL2.x + 4.6, z: WHEEL2.z - 4.6, w: 3.6, d: 3.6 },
    { x: WHEEL2.x - 4.6, z: WHEEL2.z + 4.6, w: 3.6, d: 3.6 },
    { x: WHEEL2.x + 6.5, z: WHEEL2.z + 5.5, w: 2.6, d: 1.8 },
    { x: BEACH2.x - 1, z: BEACH2.z, w: 10.4, d: 22.4 },
    { x: LETTERS2.x0 + 9.5, z: LETTERS2.z, w: 19, d: 1 },
    { x: AIRPORT.stop.x, z: AIRPORT.stop.z, w: 1.2, d: 3.2 },
    { x: AIRPORT.southBankStop.x, z: AIRPORT.southBankStop.z, w: 3.2, d: 1.2 },
];
