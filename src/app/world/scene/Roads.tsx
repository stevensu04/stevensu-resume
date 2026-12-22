"use client";

import { useMemo } from "react";
import { BoxGeometry, ExtrudeGeometry, MeshLambertMaterial, Path, Shape, Vector2, type BufferGeometry } from "three";
import { BRIDGE, LOOP, LOOP_ISLAND, LOOP_ROAD } from "../land";
import { JUNCTION, LOOP_START, islandKerb, junctionKerb, junctionPath, loopKerb, loopPath, type Line } from "../roads";
import { RING } from "../zones";
import { mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * The four corners of the ring road (added 26 Nov 2026), where the two streets meet the two
 * connectors at the slab's margins. Kenney's road kit has only a straight tile and a crossing, so
 * the bends are hand-made, as flat boxes in the kit's own measurements and colours.
 *
 * A straight tile is 8 m wide and 0.16 m tall: asphalt ±2.4 m with a thin pale centre line, a darker
 * gutter from 2.4 to 3.2 m, and a footpath from 3.2 to 4 m standing 0.08 m above the road. Those
 * numbers (and the colours below) were read from the tile in public/world/kit.glb, so a corner
 * lines up with the straight tiles on either side of it.
 *
 * A corner is drawn once, for a bend that exits east and south, and mirrored for the other three.
 * The outer sides keep the gutter and footpath; the inside corner is left as asphalt so a bus can
 * turn without climbing a kerb.
 *
 * Since 22 Dec 2026 also the junction where the Story Bridge's road meets the night street, and the loop past the
 * bridge (WORLD2.md §14), in the same measurements. Their outlines are in roads.ts, where the bus is checked
 * against them.
 *
 * Draw calls: one merged mesh for all of it.
 */

const C = {
    base: "#a7afd2",
    asphalt: "#666b80",
    gutter: "#515566",
    footpath: "#bec7ee",
    line: "#8e95b3",
    mark: "#e9ebf4",
};

const slab = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    paint(new BoxGeometry(w, h, d).translate(x, y, z), color);

/** One corner, centred on (cx, cz), exits towards sx (+1 east, −1 west) and sz (+1 south, −1 north). */
function corner(cx: number, cz: number, sx: 1 | -1, sz: 1 | -1): BufferGeometry[] {
    // Pieces are written for sx = sz = +1 as [centre x, centre z, width, depth], then mirrored.
    const at = (x: number, z: number, w: number, d: number, y: number, h: number, color: string) => slab(w, h, d, cx + sx * x, y, cz + sz * z, color);
    return [
        // The base slab the road surface sits on, as a straight tile's side faces show it.
        at(0, 0, 8, 8, 0.03, 0.06, C.base),
        // Asphalt: the east arm and the bottom of the south arm, ending in an open inside corner.
        at(0.8, 0, 6.4, 4.8, 0.07, 0.02, C.asphalt),
        at(0.8, 3.2, 6.4, 1.6, 0.07, 0.02, C.asphalt),
        // The gutter round the outer (north and west) sides.
        at(0.4, -2.8, 7.2, 0.8, 0.07, 0.02, C.gutter),
        at(-2.8, 0.8, 0.8, 6.4, 0.07, 0.02, C.gutter),
        // The footpath beyond it, standing 0.08 m above the road.
        at(0, -3.6, 8, 0.8, 0.08, 0.16, C.footpath),
        at(-3.6, 0.4, 0.8, 7.2, 0.08, 0.16, C.footpath),
        // The centre line of each arm, as far as the middle of the bend.
        at(2, 0, 4, 0.08, 0.085, 0.01, C.line),
        at(0, 2, 0.08, 4, 0.085, 0.01, C.line),
    ];
}

/* ---------------------------------------------------------------- the junction and the loop */

/** The heights of a road tile's three surfaces. */
const ROAD_TOP = 0.08;
const KERB_TOP = 0.16;
const GUTTER = 0.8;

/** An outline on the ground, `h` metres thick, with holes in it. */
function plate(outline: Line, h: number, color: string, holes: Line[] = []): BufferGeometry {
    // A shape lies in XY; turning it −90° about X takes (x, y) to (x, −y) on the ground.
    const points = (line: Line) => line.map(([x, z]) => new Vector2(x, -z));
    const shape = new Shape(points(outline));
    shape.holes = holes.map((hole) => new Path(points(hole)));
    return paint(new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), color);
}
/** The strip between two lines that run the same way. */
const strip = (a: Line, b: Line, h: number, color: string) => plate([...a, ...[...b].reverse()], h, color);
/** A painted line on the road, from a to b along x or z. */
const paintLine = (x0: number, x1: number, z0: number, z1: number, color: string) => slab(x1 - x0, 0.012, z1 - z0, (x0 + x1) / 2, ROAD_TOP + 0.006, (z0 + z1) / 2, color);

function junction(): BufferGeometry[] {
    const { minX, maxX, street } = JUNCTION;
    const { x } = BRIDGE;
    const [west, east] = [-1, 1].map((side) => ({ kerb: junctionKerb(side as -1 | 1), gutter: junctionKerb(side as -1 | 1, -GUTTER), path: junctionPath(side as -1 | 1) }));
    const north = (z0: number, z1: number, h: number, color: string) => slab(maxX - minX, h, z1 - z0, x, h / 2, (z0 + z1) / 2, color);
    const out = [
        north(street - 4, street - 3.2, KERB_TOP, C.footpath),
        north(street - 3.2, street - 2.4, ROAD_TOP, C.gutter),
        plate([[minX, street - 2.4], [maxX, street - 2.4], ...east.gutter, ...[...west.gutter].reverse()], ROAD_TOP, C.asphalt),
        // The street's middle line stops at the junction; the bridge's starts there.
        paintLine(minX, x - 7.5, street - 0.04, street + 0.04, C.line),
        paintLine(x + 7.5, maxX, street - 0.04, street + 0.04, C.line),
        paintLine(x - 0.04, x + 0.04, street + 4.4, JUNCTION.end, C.line),
    ];
    for (const { kerb, gutter, path } of [west, east]) out.push(strip(kerb, gutter, ROAD_TOP, C.gutter), strip(path, kerb, KERB_TOP, C.footpath));
    // Give way: a broken line across the lane that comes off the bridge.
    for (let i = 0; i < 6; i++) out.push(paintLine(x - 3.7 + i * 0.6, x - 3.35 + i * 0.6, street + 3.5, street + 3.75, C.mark));
    // The zebra crossing, as the kit's own tile has it (CrossingSignals.tsx stands at its ends).
    for (let i = 0; i < ZEBRA.stripes; i++) out.push(slab(ZEBRA.w, 0.012, ZEBRA.d, ZEBRA.x, ROAD_TOP + 0.006, street + (i - (ZEBRA.stripes - 1) / 2) * ZEBRA.gap, ZEBRA.color));
    return out;
}

/** By Club Velvet, on the junction's west side. */
const ZEBRA = { x: -12, w: 2.4, d: 0.5, gap: 0.94, stripes: 6, color: "#8e95b3" };

function loop(): BufferGeometry[] {
    const { x } = BRIDGE;
    const gutter = loopKerb(-GUTTER);
    const out = [
        plate(gutter, ROAD_TOP, C.asphalt, [islandKerb(0.3 + GUTTER)]),
        strip(loopKerb(), gutter, ROAD_TOP, C.gutter),
        strip(loopPath(), loopKerb(), KERB_TOP, C.footpath),
        // The island's own gutter and kerb; the grass inside is the ground's.
        plate(islandKerb(0.3 + GUTTER), ROAD_TOP, C.gutter, [islandKerb(0.3)]),
        plate(islandKerb(0.3), KERB_TOP, C.footpath, [islandKerb()]),
        paintLine(x - 0.04, x + 0.04, LOOP_START, LOOP.z1 - 3.4, C.line),
    ];
    // One way, clockwise: arrows on the road, past the airport's stop and on the way back.
    const arrow = (ax: number, az: number, quarter: number) => {
        const line: Line = [[-1.1, -0.09], [0.2, -0.09], [0.2, -0.36], [1.1, 0], [0.2, 0.36], [0.2, 0.09], [-1.1, 0.09]];
        const turned: Line = line.map(([u, w]) => (quarter === 0 ? [ax + u, az + w] : [ax - u, az - w]));
        return plate(turned, ROAD_TOP + 0.012, C.mark);
    };
    const inside = LOOP_ISLAND.minZ - LOOP_ROAD.minZ;
    out.push(arrow(5.5, LOOP_ROAD.minZ + inside / 2 + 0.6, 0), arrow(6, LOOP_ROAD.maxZ - inside / 2 - 0.6, 2));
    return out;
}

export default function Roads() {
    const geometry = useMemo(
        () =>
            mergeParts([
                ...corner(RING.west, RING.north, 1, 1),
                ...corner(RING.east, RING.north, -1, 1),
                ...corner(RING.west, RING.south, 1, -1),
                ...corner(RING.east, RING.south, -1, -1),
                ...junction(),
                ...loop(),
            ]),
        [],
    );
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    return <mesh geometry={geometry} material={material} raycast={() => null} />;
}
