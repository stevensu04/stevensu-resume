/**
 * The things you can tap (WORLD.md §3 table, "Objects (cards)"): one hit area per card, placed
 * over the model or prop that stands for it in `placements.ts` / `Props.tsx`. The geometry carries
 * the honesty grammar (§4); the card says it in words.
 *
 * Plain data, no three.js, so the server page can check that every card has an object and every
 * object has a card before the route builds.
 */
import { GALLERY_OPEN } from "./gallery";
import { TERMINAL } from "./airport";
import { ARRIVALS, ESUN, STARLENS } from "./land";
import { PARK, PAVILION } from "./park";

export type WorldObject = {
    /** The card id: a project slug, or a key in `src/lib/world.ts`. */
    id: string;
    /** Centre of the hit area's footprint, its size, and its height. Metres. */
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    /** Where Steven stands for it, if not just south of it. */
    stand?: [number, number];
    /** Open ground that belongs to it (a park's lawn): a tap there opens it in Global view, and walks there in Explore. */
    grounds?: { x: number; z: number; w: number; d: number };
};

const ALL_OBJECTS: WorldObject[] = [
    // 1 · Taipei
    { id: "esun", ...ESUN, w: 7.2, d: 8.0, h: 9.4 },
    { id: "starlens", ...STARLENS, w: 7.2, d: 7.8, h: 10.5 },
    // The airport's terminal, where the crossing between the two cities ends. He stands at the corner by the
    // bus stop: the south side is the apron's, and the default camera can't see the north.
    { id: "crossing", ...TERMINAL, stand: [ARRIVALS.brisbane.x, ARRIVALS.brisbane.z] },
    // 2 · UQ corner
    { id: "degree", x: 2, z: -17.5, w: 16.8, d: 10.9, h: 15.4 },
    { id: "timetable", x: 4.5, z: -10.6, w: 2.8, d: 1, h: 2.6 },
    { id: "eventnow", x: -7.25, z: -11.5, w: 7, d: 3.6, h: 4 },
    // 3 · Government tower
    { id: "finance-forms", x: 27, z: -17.5, w: 10.4, d: 11.3, h: 42 },
    // 4 · 3D Storefront: Formosa Bauhaus itself, and the fitting mirror out front for "one more thing"
    { id: "formosa-bauhaus", x: 26.25, z: 7.5, w: 13.6, d: 7.2, h: 7 },
    { id: "one-more-thing", x: 33.75, z: 12, w: 1.3, d: 0.9, h: 2.4 },
    // 5 · Skyveil: the museum and theatre, with its archery targets in the forecourt
    { id: "skyveil", x: 0, z: 7.4, w: 12, d: 9.6, h: 7.6 },
    // 6 · Open-source shed
    { id: "eco-router", x: -26, z: 7.2, w: 9.8, d: 8.4, h: 5 },
    // 7 · Journey park: its pavilion, where the trip starts, with the lawn round it
    { id: "journeymate", x: PAVILION.x, z: PAVILION.z, w: PAVILION.w + 0.9, d: PAVILION.d + 0.9, h: 4.8, grounds: PARK },
    // 8 · Club Velvet: the club, with its queue and bouncer out front (the hit area covers the plaza)
    { id: "club-velvet", x: -16, z: 42.3, w: 14, d: 11.2, h: 6 },
    // 9, 10 · Two part-time jobs: the restaurants' fronts, with the cart and bench out front
    { id: "seoul-garden", x: 2.5, z: 41.9, w: 11.6, d: 8, h: 4.8 },
    { id: "dw-steakhouse", x: 13.5, z: 41.9, w: 8.2, d: 8, h: 4.8 },
    // 11 · BrisPark: the park and ride (live, so a whole building). He stands at the tower's door, not in the road.
    { id: "brispark", x: 21, z: 24.2, w: 9.6, d: 10.6, h: 8.4, stand: [17.65, 28.6] },
    // 12 · BrisPulse: the transit control centre (live, so a whole building, door open)
    { id: "brispulse", x: 34, z: 31.2, w: 9.8, d: 8.8, h: 7.6 },
    // Facilities
    { id: "gallery", x: 0, z: 23.5, w: 12.4, d: 8, h: 7.4 },
    // In front of the transit control centre, the last stop, facing the night street (18 Dec 2026).
    { id: "exit", x: 31, z: 42.5, w: 4.6, d: 1, h: 3.2 },
];

/** The Gallery's hit area exists only while it's open (`GALLERY_OPEN`: once its photos do). */
export const OBJECTS: WorldObject[] = ALL_OBJECTS.filter((o) => o.id !== "gallery" || GALLERY_OPEN);

/**
 * The guided tour (§2): one card per place, in route order. Steven walks it himself and each card
 * opens in turn. It starts at the bank in Taipei, then the crossing at the airport (WORLD2.md §14,
 * decision A3); finishing the tour counts every zone as explored.
 */
export const TOUR: string[] = [
    "esun",
    "crossing",
    "degree",
    "finance-forms",
    "formosa-bauhaus",
    "skyveil",
    "eco-router",
    "journeymate",
    "club-velvet",
    "seoul-garden",
    "dw-steakhouse",
    "brispark",
    "brispulse",
    // Not the Gallery (WORLD2.md §13, decision G2): from 12 it would fly to the middle and back to the
    // exit. It has its label in Global view, and Explore walks in.
    "exit",
];

/** Where Steven stands for an object: just south of it (towards the default camera), clear of its footprint. */
export function objectStandPoint(o: WorldObject): [number, number] {
    return o.stand ?? [o.x, o.z + o.d / 2 + 0.9];
}
