import { GALLERY_READY } from "@/lib/world";

/**
 * The Gallery you can walk into (WORLD2.md §13), as data: the shell, the door, the room's layout and
 * what Steven can't walk through. The model is `scene/Gallery.tsx`; the walk grid takes
 * `GALLERY_SOLIDS` through `placements.ts`. Metres; the front faces +z, towards the night street.
 */

/** The building: centre, width (x), depth (z) and height. */
export const GALLERY = { x: 0, z: 23.5, w: 12, d: 7.6, h: 6.2 };
/** Wall thickness. */
export const GALLERY_WALL = 0.25;
/**
 * The ground floor's glazing across the front, and the open door in its middle. The walk grid grows
 * each wall by one 0.5 m cell for his body, so a 3 m door leaves him 2 m to walk through.
 */
export const GALLERY_GLASS = { w: 7.4, bottom: 0.35, top: 3.95 };
export const GALLERY_DOOR = 3;
/** The roof slab's thickness; the ceiling is its underside. */
export const GALLERY_ROOF = 0.3;

const { x, z, w, d, h } = GALLERY;
const T = GALLERY_WALL;
/** The room inside the walls. */
export const GALLERY_ROOM = {
    minX: x - w / 2 + T,
    maxX: x + w / 2 - T,
    minZ: z - d / 2 + T,
    maxZ: z + d / 2 - T,
    ceiling: h - GALLERY_ROOF,
};

/**
 * Where things hang. `photo-n` shows GALLERY_PHOTOS[n − 1] (src/lib/world.ts); `screen` shows the
 * films. `wall` is the side the frame hangs on: the back wall faces the door, so the headshot
 * (photo-1) in its middle is the first thing anyone walking in sees, and it shows through the door
 * from outside. The films' screen is on the east wall, with the bench facing it; two photos each on
 * the back and west walls, and one on the inside of each front pier, either side of the glazing.
 */
export type GalleryFrame = { id: string; wall: "back" | "west" | "east" | "front"; along: number; y: number; w: number; h: number };
export const GALLERY_FRAMES: GalleryFrame[] = [
    { id: "photo-1", wall: "back", along: x, y: 2.25, w: 1.5, h: 1.9 },
    { id: "photo-2", wall: "back", along: x - 3.5, y: 2.1, w: 1.6, h: 1.2 },
    { id: "photo-3", wall: "back", along: x + 3.5, y: 2.1, w: 1.6, h: 1.2 },
    { id: "photo-4", wall: "west", along: z - 1.7, y: 2.1, w: 1.6, h: 1.2 },
    { id: "photo-5", wall: "west", along: z + 1.7, y: 2.1, w: 1.6, h: 1.2 },
    { id: "photo-6", wall: "front", along: x - 4.75, y: 2.1, w: 1.2, h: 1.5 },
    { id: "photo-7", wall: "front", along: x + 4.75, y: 2.1, w: 1.2, h: 1.5 },
    { id: "screen", wall: "east", along: z, y: 2.35, w: 3.2, h: 1.8 },
];

/** Where a frame's picture sits, `off` metres out from its wall: its centre and which way it faces (a unit x, z). */
export function framePlace(f: GalleryFrame, off: number): { x: number; z: number; nx: number; nz: number } {
    if (f.wall === "back") return { x: f.along, z: GALLERY_ROOM.minZ + off, nx: 0, nz: 1 };
    if (f.wall === "front") return { x: f.along, z: GALLERY_ROOM.maxZ - off, nx: 0, nz: -1 };
    if (f.wall === "west") return { x: GALLERY_ROOM.minX + off, z: f.along, nx: 1, nz: 0 };
    return { x: GALLERY_ROOM.maxX - off, z: f.along, nx: -1, nz: 0 };
}

/**
 * What Explore can face inside (Proximity.tsx): each frame and the screen, a thin strip along its
 * wall. Ids are `gallery/<frame id>`; E opens the Gallery's card at that photo, or plays the film
 * the screen shows. Not cards, so not in objects.ts (whose objects must each have a card).
 */
export const GALLERY_FRAME_OBJECTS = GALLERY_FRAMES.map((f) => {
    const { x: fx, z: fz, nx } = framePlace(f, 0.15);
    const along = nx === 0;
    // Only from inside the room: Proximity ignores walls, and these hang on their inner faces.
    return { id: `gallery/${f.id}`, x: fx, z: fz, w: along ? f.w : 0.3, d: along ? 0.3 : f.w, within: GALLERY_ROOM };
});

/** The bench, facing the screen on the east wall. */
export const GALLERY_BENCH = { x: x + 3.1, z, w: 0.5, d: 2.4, h: 0.45 };

/**
 * Open (the door, the glass, a room inside) once the photos exist, so a public page never shows an
 * empty gallery (WORLD.md §1: finished, or not shipped). Until then it is the closed shell it always
 * was. In development, `/world?gallery` opens it early, for the spike and phase 2.
 */
export const GALLERY_OPEN =
    GALLERY_READY || (process.env.NODE_ENV === "development" && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("gallery"));

/** What Steven can't walk through: the whole block when shut; the walls (not the door) and the bench when open. */
export const GALLERY_SOLIDS: { x: number; z: number; w: number; d: number }[] = GALLERY_OPEN
    ? [
          { x, z: z - d / 2 + T / 2, w, d: T }, // back wall
          { x: x - w / 2 + T / 2, z, w: T, d }, // west wall
          { x: x + w / 2 - T / 2, z, w: T, d }, // east wall
          // The front either side of the door: the piers and the glazing.
          { x: x - (w / 2 + GALLERY_DOOR / 2) / 2, z: z + d / 2 - T / 2, w: w / 2 - GALLERY_DOOR / 2, d: T },
          { x: x + (w / 2 + GALLERY_DOOR / 2) / 2, z: z + d / 2 - T / 2, w: w / 2 - GALLERY_DOOR / 2, d: T },
          GALLERY_BENCH,
      ]
    : [{ x, z, w: w + 0.4, d: d + 0.4 }];

/** Rooms that are indoors, for the avatar's light (Avatar.tsx): the Gallery's, while it's open. */
export const GALLERY_INDOORS = GALLERY_OPEN ? [GALLERY_ROOM] : [];
