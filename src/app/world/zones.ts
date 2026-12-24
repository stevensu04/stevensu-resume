/**
 * The block's layout (WORLD.md §3) as data. Metres, on the XZ plane: +x is east along the river,
 * +z is south, away from it. The snake route runs row by row: 1 → 3 along the river, 4 → 6 across
 * the street, then 7 at the back, and 8 on the night street beyond them (added 26 Nov 2026,
 * which took the slab from 80 × 64 m to 80 × 88 m, +37.5%). The slab later grew again, to 96 m wide
 * for the ring road's connectors. The exit noticeboard moved from the back row to the block's south-west
 * corner on 27 Nov 2026, then on 18 Dec 2026 to the lawn in front of the transit control centre (now 12),
 * next to the tour's last stop. On 22 Dec 2026 stop 1 left the riverbank for Taipei, its own island to the
 * west, and an airport opened on a new island to the south (WORLD2.md §14; the land itself is `land.ts`).
 *
 * A zone is a footprint: walking into it explores it (§5), and it greys out until then. What stands
 * in it lives in `placements.ts`; what you can tap lives in `objects.ts`; the copy lives in content.
 */
import { TERMINAL } from "./airport";
import { ESUN, STARLENS } from "./land";
import { PARK } from "./park";

export type Zone = {
    id: string;
    /** 1–12 for content zones; null for the airport, the Gallery and the exit, which are facilities (§3). */
    number: number | null;
    name: string;
    /** Centre of the footprint, its size, and height. Metres. */
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
};

export const ZONES: Zone[] = [
    // Still id "ferry" (content files point at it): it was the ferry landing until 22 Dec 2026.
    { id: "ferry", number: 1, name: "Taipei", x: (ESUN.x + STARLENS.x) / 2, z: ESUN.z - 1.3, w: 20, d: 14, h: 10 },
    // The way between the two cities: no number, so it doesn't count (§3).
    { id: "airport", number: null, name: "Airport", ...TERMINAL },
    // The Forgan Smith Building on the Great Court (GreatCourt.tsx); named "UQ corner" until 18 Dec 2026.
    { id: "uq", number: 2, name: "UQ Library", x: 0, z: -16, w: 24, d: 13, h: 15 },
    { id: "gov", number: 3, name: "Government tower", x: 27, z: -16, w: 13, d: 13, h: 33 },
    // Still id "site" (content files point at it); the building site became a finished storefront.
    { id: "site", number: 4, name: "3D Storefront", x: 26, z: 8, w: 17, d: 12, h: 9 },
    { id: "garage", number: 5, name: "Skyveil museum", x: 0, z: 8.5, w: 15, d: 11, h: 9 },
    { id: "shed", number: 6, name: "Open-source shed", x: -26, z: 8, w: 11, d: 11, h: 9 },
    // JourneyMate's park, laid out as a trip (park.ts); named "Prototype park" until 25 Dec 2026.
    { id: "park", number: 7, name: "Journey park", ...PARK, h: 4.8 },
    // Zone 8 stands on its own street south of the back row, so the first seven keep their order.
    { id: "club", number: 8, name: "Club Velvet", x: -16, z: 42, w: 22, d: 14, h: 6 },
    // Zones 9 and 10 are two part-time restaurant jobs, in the night street's row beside Club Velvet.
    { id: "seoul", number: 9, name: "Seoul Garden", x: 2.5, z: 41.9, w: 12, d: 8.8, h: 5 },
    { id: "dw", number: 10, name: "D.W. Steakhouse", x: 13.5, z: 41.9, w: 9, d: 8.8, h: 5 },
    // Zones 11 and 12 are BrisPark's and BrisPulse's own buildings, side by side east of the gallery, once each
    // was live rather than a prototype. Numbered last so the tour reads 1 to 12 in order: the night street's row
    // first, then the east side. (BrisPulse was 11 until BrisPark moved in on the way to it, 24 Dec 2026.)
    { id: "parkride", number: 11, name: "Park and ride", x: 21, z: 24.3, w: 10.4, d: 11, h: 8.6 },
    { id: "transit", number: 12, name: "Transit control centre", x: 34, z: 31.2, w: 11.4, d: 9.6, h: 10.5 },
    { id: "gallery", number: null, name: "Gallery", x: 0, z: 24, w: 14, d: 9, h: 9 },
    // In front of the transit control centre, so the tour's last step from 12 is a short one (moved
    // 18 Dec 2026; it stood on the block's south-west corner, across the island, from 27 Nov).
    { id: "exit", number: null, name: "Exit noticeboard", x: 31, z: 43.5, w: 8, d: 4, h: 4 },
];

/** The street between the river row and the middle row. */
export const STREET = { z: -4 };
/** The night street along the south edge, in front of Club Velvet (zone 8). */
export const STREET_SOUTH = { z: 52 };
/**
 * The ring road (added 26 Nov 2026): the two streets, joined at the slab's east and west margins by
 * a connector each, so traffic can go round. These are the road centrelines, metres.
 */
export const RING = { west: -44, east: 44, north: STREET.z, south: STREET_SOUTH.z };
