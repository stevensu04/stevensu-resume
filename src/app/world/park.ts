/**
 * Journey park (WORLD.md §3, zone 7), as data: JourneyMate's stop, and the island's only park. JourneyMate
 * plans a trip, so the park is laid out as one: a trail from the pavilion past three stops, one for each of
 * the kinds of place the app suggests most (a sight, somewhere green, somewhere to eat).
 *
 * The model is `scene/JourneyPark.tsx`; `scene/Ground.tsx` draws the trail with the other footpaths, and the
 * walk grid takes `PARK_SOLIDS` through `placements.ts`. Metres; +z is south, towards the default camera.
 */

/** The lawn, which is also the zone. */
export const PARK = { x: -23.4, z: 24.55, w: 18, d: 12.1 };
/** How high the lawn and the trail on it stand. */
export const LAWN_Y = 0.04;
export const TRAIL_Y = 0.075;

/** Where the trip starts, and its rain plan: a roof on four posts, open all round. The trail runs through it. */
export const PAVILION = { x: -28.1, z: 21.6, w: 4.8, d: 3.6 };

/** From the promenade, through the pavilion, past the stops, round the pond and out to the back path. */
export const TRAIL: [number, number][] = [
    [-28.4, 17.2], [-28.1, 20], [-28, 23.4], [-26.2, 25], [-24.1, 23.8], [-22.4, 22.3], [-20, 22], [-17, 22.4],
    [-15.7, 25], [-17, 27.8], [-20.2, 28.6], [-24, 28.9], [-27.6, 29], [-29.3, 30.2], [-29.6, 32.3],
];

/** The three stops: where the trail meets each one, and where its map pin stands. In the order of the trip. */
export const PARK_STOPS: { id: "sight" | "nature" | "food"; at: [number, number]; pin: [number, number] }[] = [
    { id: "sight", at: [-20, 22], pin: [-17.2, 20.6] },
    { id: "nature", at: [-15.7, 25], pin: [-17.2, 25.1] },
    { id: "food", at: [-25.4, 28.95], pin: [-28.3, 27.2] },
];

/** The sight: a deck with an empty picture frame to look through. */
export const LOOKOUT = { x: -20.4, z: 20.1, w: 4, d: 1.9 };
/** Somewhere green: the pond, an ellipse. */
export const POND = { x: -20.5, z: 25.3, rx: 2.6, rz: 1.45 };
/** Somewhere to eat: a picnic table under a parasol. */
export const PICNIC = { x: -25.6, z: 27.1, w: 1.9, d: 1.8 };

/** What Steven walks round (metres, XZ footprint). The lawn, the trail, the deck and the pavilion's floor are open. */
export const PARK_SOLIDS: { x: number; z: number; w: number; d: number }[] = [
    // The pavilion's posts, with a bench between each pair at the sides.
    ...[-1, 1].map((side) => ({ x: PAVILION.x + side * (PAVILION.w / 2 - 0.35), z: PAVILION.z, w: 0.6, d: PAVILION.d - 0.3 })),
    { x: LOOKOUT.x, z: LOOKOUT.z - 0.45, w: 3.4, d: 0.3 },
    // The pond, in steps along its curve.
    { x: POND.x, z: POND.z, w: POND.rx * 2, d: POND.rz * 1.1 },
    { x: POND.x, z: POND.z, w: POND.rx * 1.4, d: POND.rz * 2 },
    PICNIC,
    // As wide as the pins' heads, not their points: at eye level the head is what he would walk into.
    ...PARK_STOPS.map(({ pin: [x, z] }) => ({ x, z, w: 1, d: 1 })),
];
