"use client";

import { Suspense, lazy, useMemo, useState } from "react";
import { BoxGeometry, ExtrudeGeometry, MeshLambertMaterial, Quaternion, Shape, Vector3, type BufferGeometry } from "three";
import { BRIDGE, WATER_LEVEL, chordAt } from "../land";
import { mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";
import Optional from "./Optional";

// Fetched the first time night falls: nobody sees the lamps before that.
const BridgeLights = lazy(() => import("./BridgeLights"));

/**
 * The Story Bridge (WORLD2.md §14), from Brisbane's night street to the southern island, after Steven's photo
 * (22 Dec 2026): silver-grey steel whose top edge hangs in one curve between two peaks, on pale concrete piers with
 * a round arch through each. The deck is at road level and the water 7 m down, so the ferry passes under it. The
 * numbers and the curve are in land.ts.
 *
 * - **Its lengths are in the real proportions**, at 1:15.6; its height isn't, or the bus wouldn't fit under it. The
 *   lowest steel over the road is 4.9 m up, and the bus is 3.2 m tall.
 * - **Two lanes between the trusses, a footpath outside each.** Buses brake for anyone near their lane, so a
 *   path inside would hold every one. Steven can walk both paths (land.ts WALK).
 * - scripts/world-bus-check.mjs measures how close the bus comes to the steel.
 *
 * Draw calls: none of its own by day (it is batched with the other models); its lamps at night, BridgeLights.tsx.
 */
const C = {
    steel: "#c9d1d8",
    rail: "#b4bec7",
    girder: "#6f8580",
    pier: "#d8d2c4",
    cap: "#e3ded2",
    bearing: "#4d5a5c",
    path: "#c9c4b6",
    asphalt: "#666b80",
    line: "#8e95b3",
};

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => paint(new BoxGeometry(w, h, d).translate(x, y, z), color);
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const ALONG = v(0, 0, 1);
/** A square member from a to b, t thick. */
function bar(a: Vector3, b: Vector3, t: number, color = C.steel): BufferGeometry {
    const d = b.clone().sub(a);
    const g = new BoxGeometry(t, t, d.length()).applyQuaternion(new Quaternion().setFromUnitVectors(ALONG, d.normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    return paint(g.translate(m.x, m.y, m.z), color);
}

/** The road's surface, as the kit's tiles have it. */
const ROAD_Y = 0.08;
/** Nothing crosses over the road below this. */
const HEADROOM = 4.6;
/** The panels' ends along z: 5, 16 and 5 of them. */
const PANELS = (() => {
    const { z0, z1, pierA, pierB } = BRIDGE;
    const span = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
    return [...span(z0, pierA, 5), ...span(pierA, pierB, 16), ...span(pierB, z1, 5), z1];
})();

/** The road, the footpaths and what carries them. */
function deck(): BufferGeometry[] {
    const { x, z0, z1, half: h, path: w } = BRIDGE;
    const [len, mid] = [z1 - z0, (z0 + z1) / 2];
    const out = [box(2 * h - 0.2, 0.35, len, x, ROAD_Y - 0.175, mid, C.asphalt)];
    for (let z = z0 + 1.1; z < z1 - 2; z += 4) out.push(box(0.08, 0.012, 2.2, x, ROAD_Y + 0.006, z + 1.1, C.line));
    // Floor beams, out under the footpaths, and two stringers along them.
    for (let z = z0 + 1.6; z < z1 - 1; z += 2.2) out.push(box(2 * (h + w) + 0.3, 0.3, 0.22, x, -0.5, z, C.girder));
    for (const side of [-1, 1]) {
        const tx = x + side * h;
        const px = x + side * (h + 0.2 + w / 2);
        const rx = x + side * (h + w + 0.14);
        out.push(
            box(0.35, 0.75, len, tx, -0.42, mid, C.girder),
            box(0.18, 0.3, len, x + side * 1.6, -0.3, mid, C.girder),
            box(w, 0.18, len, px, 0, mid, C.path),
            box(0.16, 0.34, len, rx, -0.12, mid, C.girder),
        );
        // The handrail: three rails on posts, turned out at each end where the path meets the ground.
        for (const y of [0.4, 0.72, 1.05]) out.push(box(y > 1 ? 0.09 : 0.05, 0.05, len, rx, y, mid, C.rail));
        for (let z = z0; z <= z1 + 0.01; z += 1.5) out.push(box(0.07, 1.02, 0.07, rx, 0.55, z, C.rail));
        for (const [z, way] of [[z0, -1], [z1, 1]]) {
            const end = v(rx + side * 0.75, 0, z + way * 0.75);
            for (const y of [0.4, 0.72, 1.05]) out.push(bar(v(rx, y, z), end.clone().setY(y), y > 1 ? 0.08 : 0.05, C.rail));
            out.push(box(0.09, 1.1, 0.09, end.x, 0.55, end.z, C.rail));
        }
    }
    return out;
}

/** One truss: the hanging top edge, a post and a diagonal in each panel, and a tie half way up the tall ones. */
function truss(side: -1 | 1): BufferGeometry[] {
    const { x, z0, z1, pierA, pierB, half } = BRIDGE;
    const tx = x + side * half;
    const top = (z: number) => v(tx, chordAt(z), z);
    const bottom = (z: number) => v(tx, 0.1, z);
    const atPier = (z: number) => Math.min(Math.abs(z - pierA), Math.abs(z - pierB));
    const out = [box(0.3, 0.3, z1 - z0, tx, 0.1, (z0 + z1) / 2, C.steel)];
    for (let i = 0; i < PANELS.length - 1; i++) {
        const [a, b] = [PANELS[i], PANELS[i + 1]];
        for (let q = 0; q < 3; q++) out.push(bar(top(a + ((b - a) * q) / 3), top(a + ((b - a) * (q + 1)) / 3), 0.3));
        out.push(i % 2 ? bar(top(a), bottom(b), 0.15) : bar(bottom(a), top(b), 0.15));
        if (i) out.push(bar(bottom(a), top(a), atPier(a) < 0.01 ? 0.36 : 0.13));
        const low = Math.min(chordAt(a), chordAt(b));
        if (low > 2.6) out.push(bar(v(tx, low * 0.5, a), v(tx, low * 0.5, b), 0.1));
    }
    for (const z of [pierA, pierB]) {
        // Plates where the members meet: at the foot of the main post, and at the peak.
        out.push(box(0.38, 0.7, 1.1, tx, 0.42, z, C.steel), box(0.4, 0.5, 0.75, tx, chordAt(z) - 0.12, z, C.steel));
    }
    // The end of each truss sits on a block at the road's edge, outside the lane.
    for (const z of [z0, z1]) out.push(box(0.4, 0.62, 0.7, tx + side * 0.05, 0.2, z, C.cap));
    return out;
}

/** What ties the two trusses together over the road, near each peak: beams, crossed bracing between them, and a frame over the pier. */
function overhead(): BufferGeometry[] {
    const { x, half: h, pierA, pierB, peak } = BRIDGE;
    const out: BufferGeometry[] = [];
    const tall = PANELS.filter((z) => chordAt(z) >= HEADROOM);
    tall.forEach((z, i) => {
        const y = chordAt(z);
        out.push(bar(v(x - h, y, z), v(x + h, y, z), 0.18));
        const next = tall[i + 1];
        if (next === undefined || next - z > 2) return; // the other pier's
        const y1 = chordAt(next);
        out.push(bar(v(x - h, y, z), v(x + h, y1, next), 0.09), bar(v(x + h, y, z), v(x - h, y1, next), 0.09));
    });
    for (const z of [pierA, pierB]) {
        const low = peak - 1.4;
        out.push(bar(v(x - h, low, z), v(x + h, low, z), 0.16));
        for (const side of [-1, 1]) out.push(bar(v(x + side * h, low, z), v(x, peak, z), 0.12), bar(v(x + side * h, peak, z), v(x, low, z), 0.12));
    }
    return out;
}

/** A pale concrete pier with a round-headed arch through it, from the river bed up to the bearings under the girders. */
function pier(z: number): BufferGeometry[] {
    const { x, half } = BRIDGE;
    const [w, o, top, foot, spring] = [5.1, 2.9, -1.25, WATER_LEVEL - 0.5, WATER_LEVEL * 0.62];
    const s = new Shape();
    s.moveTo(-w - 0.5, foot);
    s.lineTo(-w, top);
    s.lineTo(w, top);
    s.lineTo(w + 0.5, foot);
    s.lineTo(o, foot);
    s.lineTo(o, spring);
    s.absarc(0, spring, o, 0, Math.PI, false);
    s.lineTo(-o, foot);
    s.closePath();
    const out = [
        paint(new ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false, curveSegments: 12 }).translate(x, 0, z - 0.85), C.pier),
        box(2 * w + 0.7, 0.3, 2.1, x, top + 0.15, z, C.cap),
        // Footings at the water, wider than the legs.
        ...[-1, 1].map((side) => box(3.2, 0.9, 2.5, x + side * 4.25, WATER_LEVEL - 0.05, z, C.cap)),
    ];
    for (const side of [-1, 1]) out.push(box(0.7, 0.16, 0.8, x + side * half, top + 0.38, z, C.bearing), box(0.45, 0.1, 0.5, x + side * half, top + 0.48, z, C.bearing));
    return out;
}

/** The abutments: a concrete face at the top of each cliff for the deck to land on, with a wing either side. */
function abutments(): BufferGeometry[] {
    const { x, z0, z1, half, path } = BRIDGE;
    const w = 2 * (half + path) + 1.4;
    return [[z0, 1], [z1, -1]].flatMap(([z, way]) => [
        box(w, 2, 2.5, x, -1.68, z + way * 1.55, C.pier),
        box(w + 0.4, 0.3, 2.7, x, -0.82, z + way * 1.55, C.cap),
    ]);
}

export default function StoryBridge({ night, still }: { night: boolean; still: boolean }) {
    const geometry = useMemo(() => mergeParts([...deck(), ...truss(-1), ...truss(1), ...overhead(), ...pier(BRIDGE.pierA), ...pier(BRIDGE.pierB), ...abutments()]), []);
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    // Kept once lit, so that they can fade out again.
    const [lit, setLit] = useState(night);
    if (night && !lit) setLit(true);
    return (
        <>
            <mesh geometry={geometry} material={material} raycast={() => null} />
            {lit && (
                <Optional>
                    <Suspense fallback={null}>
                        <BridgeLights night={night} still={still} />
                    </Suspense>
                </Optional>
            )}
        </>
    );
}
