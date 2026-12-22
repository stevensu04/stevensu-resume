import { WALK, type GroundRect, type Place } from "../land";

export type { GroundRect };

/**
 * The nearest point Steven may stand on (land.ts `WALK`), for a tap that lands on the water, the airfield
 * or off the edge; in one place only, if given. What stands on the ground, and the routes round it, are
 * nav.ts's job.
 */
export function clampToGround(x: number, z: number, place?: Place): [number, number] {
    const areas = place ? WALK[place].areas : Object.values(WALK).flatMap((w) => w.areas);
    let best: [number, number] = [x, z];
    let bestD = Infinity;
    for (const a of areas) {
        const cx = Math.min(Math.max(x, a.minX), a.maxX);
        const cz = Math.min(Math.max(z, a.minZ), a.maxZ);
        const d = (cx - x) ** 2 + (cz - z) ** 2;
        if (d < bestD) [best, bestD] = [[cx, cz], d];
    }
    return best;
}
