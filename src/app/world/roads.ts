/**
 * The hand-made roads between the night street and the southern island (WORLD2.md §14), as outlines on the
 * ground: scene/Roads.tsx draws them, and scripts/world-bus-check.mjs holds the bus to them. Only plain numbers.
 * A `d` moves a line that far off the kerb, away from the road.
 */
import { BRIDGE, FOOTPATH, LOOP_ISLAND, LOOP_ROAD, STOPS } from "./land";

export type Line = [x: number, z: number][];

/** An arc about (cx, cz), in degrees: 0 points east, 90 south. */
function arc(cx: number, cz: number, r: number, from: number, to: number): Line {
    const n = Math.max(3, Math.ceil(Math.abs(to - from) / 7.5));
    return Array.from({ length: n + 1 }, (_, i) => {
        const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
        return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
    });
}
const degrees = (sine: number) => (Math.asin(sine) * 180) / Math.PI;

/* ---------------------------------------------------------------- the junction */

/**
 * Where the bridge's road meets the night street. It takes the place of three of the kit's 8 m tiles: the one the
 * road joins, and one each side, whose footpaths the round corners cut into (the west one has the zebra crossing).
 */
export const JUNCTION = { minX: BRIDGE.x - 12, maxX: BRIDGE.x + 12, street: 52, end: BRIDGE.z0 + 0.1 };
const CORNER = 7;

/** The kerb on the street's south side, from the edge of the junction round to the bridge. West is −1, east 1. */
export function junctionKerb(side: -1 | 1, d = 0): Line {
    const [cx, cz] = [4 + CORNER, JUNCTION.street + 3.2 + CORNER];
    const line: Line = [[12, cz - CORNER + d], ...arc(cx, cz, CORNER - d, -90, -180 + degrees((cz - JUNCTION.end) / (CORNER - d)))];
    return line.map(([x, z]) => [BRIDGE.x + side * x, z]);
}

/** The far edge of the footpath there: it widens to meet the bridge's own. */
export function junctionPath(side: -1 | 1): Line {
    const reach = BRIDGE.half + 0.2 + BRIDGE.path;
    const r = JUNCTION.end - JUNCTION.street - 4;
    const line: Line = [[12, JUNCTION.street + 4], ...arc(reach + r, JUNCTION.end, r, -90, -180)];
    return line.map(([x, z]) => [BRIDGE.x + side * x, z]);
}

/* ---------------------------------------------------------------- the loop */

/** Where the loop road begins, just under the bridge's end. */
export const LOOP_START = BRIDGE.z1 - 0.1;
/** The bus turns off the bridge round this corner, and the loop's other three. */
const OFF = { r: 7, x: BRIDGE.x + 4 + 6.8, z: LOOP_ROAD.minZ - 7 };
const EAST = (LOOP_ROAD.maxZ - LOOP_ROAD.minZ) / 2;
const WEST = 7.55;

function roundLoop(d: number): Line {
    const { minX, maxX, minZ, maxZ } = LOOP_ROAD;
    return [
        ...arc(maxX - EAST, minZ + EAST, EAST + d, -90, 90),
        ...arc(minX + WEST, maxZ - WEST, WEST + d, 90, 180),
    ];
}

/** Up the west side the kerb eases out to the bridge's width, past the South Bank stop. */
function ease(d: number): Line {
    const [from, to, n] = [LOOP_ROAD.minX - d, BRIDGE.x - 4 - d, 10];
    return Array.from({ length: n + 1 }, (_, i) => [from + (to - from) * (i / n) ** 2 * (3 - (2 * i) / n), LOOP_START + 4.4 * (1 - i / n)]);
}

/** The kerb round the outside, from the bridge's east side all the way round to its west side. */
export function loopKerb(d = 0): Line {
    return [...arc(OFF.x, OFF.z, OFF.r - d, 180 - degrees((LOOP_START - OFF.z) / (OFF.r - d)), 90), ...roundLoop(d), ...ease(d)];
}

/** The far edge of the footpath: wide where it meets the bridge's, and out to the back of the two bus shelters. */
export function loopPath(): Line {
    const reach = BRIDGE.half + 0.2 + BRIDGE.path;
    const back = LOOP_ROAD.minZ - FOOTPATH;
    const [ax, az] = [STOPS.airport.x, STOPS.airport.z - 0.75];
    const bz = STOPS.southBank.z + 1.9;
    const r = back - LOOP_START;
    return [
        ...arc(BRIDGE.x + reach + r, LOOP_START, r, 180, 90),
        [ax - 1.9, back],
        [ax - 1.9, az],
        [ax + 2.1, az],
        [ax + 2.1, back],
        ...roundLoop(FOOTPATH),
        [LOOP_ROAD.minX - FOOTPATH, bz],
        [BRIDGE.x - reach, bz],
        [BRIDGE.x - reach, LOOP_START],
    ];
}

/** The green island in the middle, a long oval. */
export function islandKerb(d = 0): Line {
    const { minX, maxX, minZ, maxZ } = LOOP_ISLAND;
    const r = (maxZ - minZ) / 2;
    return [...arc(maxX - r, minZ + r, r + d, -90, 90), ...arc(minX + r, minZ + r, r + d, 90, 270)];
}
