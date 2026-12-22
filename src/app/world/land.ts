/**
 * Where the land is (WORLD2.md §14), as numbers: Brisbane and the southern island with the river between
 * them, Taipei on the west, and what joins them. The airport's own numbers are in `airport.ts`, the
 * stops in `zones.ts`. Plain data and small functions with no imports, so a script can read it
 * (scripts/world-air-check.mjs). Metres; +x east, +z south, y up from the road.
 *
 * Not called `layout.ts`: inside `app/`, Next.js takes that name for a page layout.
 */

/* ---------------------------------------------------------------- land and water */

/** The water's surface: 7 m down, so the ferry passes under a bridge whose deck is at road level. */
export const WATER_LEVEL = -7;

/** A rounded rectangle: its centre, half its width and depth, and the corners' radius. */
export type Outline = { cx: number; cz: number; hw: number; hd: number; r: number };

export const BRISBANE: Outline = { cx: 0, cz: 18.75, hw: 50.5, hd: 42.75, r: 6 }; // z −24…61.5
export const SOUTH_ISLAND: Outline = { cx: 0, cz: 119, hw: 50.5, hd: 32, r: 6 }; // z 87…151
export const TAIPEI: Outline = { cx: -90.5, cz: 9, hw: 20.5, hd: 49, r: 6 }; // x −111…−70
/** The two blocks of water: Brisbane and the southern island stand in one, Taipei floats in its own. */
export const MAIN_PLATFORM: Outline = { cx: 0, cz: 63.5, hw: 57, hd: 94, r: 16 };
export const TAIPEI_PLATFORM: Outline = { cx: -90.5, cz: 9, hw: 27, hd: 55.5, r: 14 };

/* ---------------------------------------------------------------- what stands on it */

/** Stop 1's two buildings (their centres), side by side at Taipei's south end, facing south. */
export const ESUN = { x: -104.3, z: 47.6 };
export const STARLENS = { x: -95.3, z: 47.3 };
/** The Star's lot, in Brisbane's north-west corner. */
export const STAR = { x: -31, z: -18 };
/** South Bank, on the river facing the city. The letters start at x0 and run east. */
export const WHEEL = { x: -40, z: 98.5, radius: 10, hub: 12.5, turn: Math.PI / 4 }; // it faces the default camera
export const BEACH = { x: -20, z: 106, w: 20, d: 34 };
/** The tall lamps on the sand, and their height. */
export const BEACH_LAMPS = { h: 5.6, at: [[-27.6, 117.3], [-11.6, 114.4], [-27.8, 94.6], [-13.8, 92]] as [number, number][] };
export const LETTERS = { x0: -29.5, z: 125.5 };

/* ---------------------------------------------------------------- the bridge */

/**
 * The Story Bridge: the truss ends, the piers, the height of the top chord over them and in the middle,
 * half the width between the trusses, and the footpath outside each one.
 */
export const BRIDGE = { x: -4, z0: 60, z1: 88.5, pierA: 65.25, pierB: 83.25, peak: 6.4, dip: 1.25, half: 4.1, path: 1.7 };

/** The top chord's height above the road: up to each pier, sagging between them (Steven's photo). */
export function chordAt(z: number): number {
    const { z0, pierA: a, pierB: b, peak, dip } = BRIDGE;
    if (z < a || z > b) {
        const t = Math.min(1, (z < a ? a - z : z - b) / (a - z0));
        return 0.25 + (peak - 0.25) * Math.pow(1 - t, 1.12);
    }
    const t = Math.min(z - a, b - z) / ((b - a) / 2);
    return dip + (peak - dip) * Math.pow(1 - t, 2.5);
}

/* ---------------------------------------------------------------- roads, buses, the ferry */

/** On a two-way road a bus keeps this far to the left of the middle. */
export const LANE = 1.7;
/** The bus's line round the loop on the southern island: down the bridge, east, south, back west. One way. */
export const LOOP = { z1: 95, z2: 106, x2: 21 };
/** The bus's line back up to the bridge, on the loop's west side. */
const BACK = BRIDGE.x - LANE;
/**
 * The loop road, kerb to kerb, and the green island in the middle. The outer kerb is 0.3 m from the bus's side, as
 * on the ring, so that it stops at the kerb and not out in the road; inside there is room for it to cut its bends.
 */
export const LOOP_ROAD: GroundRect = { minX: BACK - 1.55, maxX: LOOP.x2 + 1.55, minZ: LOOP.z1 - 1.55, maxZ: LOOP.z2 + 1.55 };
export const LOOP_ISLAND: GroundRect = { minX: BACK + 3.2, maxX: LOOP.x2 - 3.2, minZ: LOOP.z1 + 3.2, maxZ: LOOP.z2 - 3.2 };
/** The footpath outside a road's kerb. */
export const FOOTPATH = 0.8;

/**
 * Bus A's waypoints, some with the radius of the bend there: the ring, with the bridge and the loop let into its
 * south side. An 18 m bus cuts inside its bends, so the two at the bridge's ends are tight and stay clear of the
 * trusses: with 6.5 m bends its side went 2 m through the steel (scripts/world-bus-check.mjs).
 */
export function busAWay(ring: { west: number; east: number; north: number; south: number }): [x: number, z: number, r?: number][] {
    const { x } = BRIDGE;
    const lane = LANE;
    const { z1, z2, x2 } = LOOP;
    return [
        [ring.west - lane, ring.north - lane],
        [ring.east + lane, ring.north - lane],
        [ring.east + lane, ring.south + lane],
        [x + lane, ring.south + lane, 4.5],
        [x + lane, z1, 4.5],
        [x2, z1, 5.5],
        [x2, z2, 5.5],
        [x - lane, z2, 6],
        [x - lane, ring.south + lane, 4.5],
        [ring.west - lane, ring.south + lane],
    ];
}

/**
 * The two bus stops past the bridge: the airport's on the loop's north side, where the road is straight and the
 * bus stands along the kerb, and South Bank's beside the beach on the way out. Any closer together and the bus has
 * hardly left one when it is at the other. Both shelters are 3.2 m from the bus's line.
 */
export const STOPS = { airport: { x: 13.4, z: LOOP.z1 - 3.2 }, southBank: { x: BACK - 3.2, z: 93 } };

/** The ferry's lane, where its middle stops, the pontoon it stops at, under Brisbane's cliff, the top of the stairs down to it, and the pontoon's lamps. */
export const FERRY = { lane: 74.3, dockX: 26, pontoon: { minX: 11, maxX: 27, minZ: 66.9, maxZ: 70.9 }, stairs: 27.8, lamps: { h: 4.4, at: [[16.2, 67.5], [26.3, 67.5]] as [number, number][] } };

/* ---------------------------------------------------------------- walking */

/** A rectangle on the ground. */
export type GroundRect = { minX: number; maxX: number; minZ: number; maxZ: number };

/** Brisbane's walkable ground: its land, less a margin at the shore. */
export const CITY_GROUND: GroundRect = { minX: -46.5, maxX: 46.5, minZ: -22.8, maxZ: 60.2 };

/**
 * Where Steven can walk. Two pieces, because no path joins them: he gets to Taipei by being set down
 * there (Scene.tsx). Each has a walk grid (nav.ts) over `grid`, open inside `areas`.
 */
export const WALK: Record<"brisbane" | "taipei", { grid: GroundRect; areas: GroundRect[] }> = {
    brisbane: {
        grid: { minX: -48, maxX: 48, minZ: -24, maxZ: 152 },
        areas: [
            CITY_GROUND,
            // The bridge's two footpaths.
            ...[-1, 1].map((side) => {
                const x = BRIDGE.x + side * (BRIDGE.half + 0.2 + BRIDGE.path / 2);
                return { minX: x - 1.1, maxX: x + 1.1, minZ: 60, maxZ: 88.8 };
            }),
            // The southern island, short of the apron and the runway: a fence runs along the edge (airport.ts FENCES).
            { minX: -46.5, maxX: 23.4, minZ: 88, maxZ: 110 },
            { minX: 22.5, maxX: 46.5, minZ: 88, maxZ: 106 },
            { minX: -46.5, maxX: -5.9, minZ: 109, maxZ: 128.8 },
        ],
    },
    // In front of the two buildings only: the runway's wings reach x −90.
    taipei: {
        grid: { minX: -112, maxX: -88, minZ: 40, maxZ: 60 },
        areas: [{ minX: -109, maxX: -92, minZ: 51, maxZ: 56.6 }],
    },
};
export type Place = keyof typeof WALK;

/** Which of the two a point is on (the water between them runs from x −70 to −50). */
export const placeOf = (x: number): Place => (x < -60 ? "taipei" : "brisbane");

/**
 * Where he is set down in each, and the way he looks in Explore (yaw: 0 faces north, a quarter turn π/2
 * faces west). In Brisbane, outside the airport terminal, looking at the bridge and the city; it is where
 * he starts too (WORLD2.md §14, Phase 1). In Taipei, in front of the two buildings.
 */
export const ARRIVALS: Record<Place, { x: number; z: number; yaw: number }> = {
    brisbane: { x: 24.7, z: 105.2, yaw: Math.PI / 4 },
    taipei: { x: -99.8, z: 55, yaw: 0.6 },
};
