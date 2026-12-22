"use client";

import { useMemo } from "react";
import {
    BoxGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    MeshLambertMaterial,
    Quaternion,
    Shape,
    ShapeGeometry,
    Vector2,
    Vector3,
    type BufferGeometry,
} from "three";
import { APRON, FENCES, GATE, RUNWAY_B, RUNWAY_T, TERMINAL, TOWER, TRACKS } from "../airport";
import { BRIDGE, FERRY, FOOTPATH, LOOP, ROAD_HALF, STAR, WATER_LEVEL, chordAt } from "../land";
import { mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * **Stand-ins (WORLD2.md §14).** Plain blocks for what isn't modelled yet: the Story Bridge and the ferry
 * terminal under the cliff (Phase 2), The Star (Phase 3), and the airport's buildings (Phase 4).
 * Each phase takes its own blocks out of here. The roads past the bridge, the runways, the apron and the
 * fences round them are drawn here too. What moves at the airport is in Airfield.tsx.
 *
 * It all goes into the block's one batched mesh (batch.ts).
 */
const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => paint(new BoxGeometry(w, h, d).translate(x, y, z), color);
/** A flat slab between two corners, its top at y. */
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, color: string) => box(x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, y - 0.03, (z0 + z1) / 2, color);
/** A square bar from a to b. */
function bar(a: Vector3, b: Vector3, t: number, color: string): BufferGeometry {
    const d = b.clone().sub(a);
    const g = new BoxGeometry(t, t, d.length()).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), d.clone().normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    return paint(g.translate(m.x, m.y, m.z), color);
}
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/* ---------------------------------------------------------------- roads */

const ROAD = { asphalt: "#666b80", gutter: "#515566", footpath: "#b3bbe0", line: "#8e95b3" };
/** The road surface's height, as the kit's straight tiles have it. */
const ROAD_Y = 0.08;

function roads(): BufferGeometry[] {
    const { x } = BRIDGE;
    const { z1, z2, x2 } = LOOP;
    const [H, F] = [ROAD_HALF, FOOTPATH];
    const [w, e, n, s] = [x - 4, x + 4, z1 - H, z2 + H];
    const E = x2 + H;
    return [
        // The junction on the night street, in place of the kit's crossing tile, and the way to the bridge.
        flat(w, e, 48, 48.8, 0.16, ROAD.footpath),
        flat(w, e, 48.8, 60.1, ROAD_Y, ROAD.asphalt),
        // Off the bridge, and round the loop.
        flat(w, e, 88.4, s, ROAD_Y, ROAD.asphalt),
        flat(e, E, n, z1 + H, ROAD_Y, ROAD.asphalt),
        flat(E - 2 * H, E, z1 + H, z2 - H, ROAD_Y, ROAD.asphalt),
        flat(e, E, z2 - H, s, ROAD_Y, ROAD.asphalt),
        // Footpaths along the outside.
        flat(w - F, w, 88.4, s + F, 0.16, ROAD.footpath),
        flat(w, E + F, s, s + F, 0.16, ROAD.footpath),
        flat(E, E + F, n - F, s, 0.16, ROAD.footpath),
        flat(e, E, n - F, n, 0.16, ROAD.footpath),
        // Centre lines.
        ...[56.5, 91, 97].map((z) => flat(x - 0.04, x + 0.04, z, z + 3, ROAD_Y + 0.01, ROAD.line)),
    ];
}

/* ---------------------------------------------------------------- the Story Bridge */

const STEEL = "#c9d1d8";
const STEEL_2 = "#b4bec7";
const GIRDER = "#6f8580";
const PIER = "#d8d2c4";

function bridge(): BufferGeometry[] {
    const { x, z0, z1, pierA, pierB, half: h, path: w, peak } = BRIDGE;
    const len = z1 - z0;
    const mid = (z0 + z1) / 2;
    const span = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
    const panels = [...span(z0, pierA, 5), ...span(pierA, pierB, 16), ...span(pierB, z1, 5), z1];
    const out: BufferGeometry[] = [box(8, 0.35, len, x, ROAD_Y - 0.175, mid, ROAD.asphalt)];
    for (let z = z0 + 1; z < z1; z += 2.2) out.push(box(2 * (h + w) + 0.4, 0.3, 0.22, x, -0.5, z, GIRDER));
    for (const side of [-1, 1]) {
        const tx = x + side * h;
        out.push(box(0.35, 0.75, len, tx, -0.42, mid, GIRDER), box(w, 0.18, len, x + side * (h + 0.2 + w / 2), 0, mid, "#c9c4b6"));
        for (const y of [0.6, 1.05]) out.push(box(0.05, 0.05, len, x + side * (h + w + 0.15), y, mid, STEEL_2));
        for (let z = z0; z <= z1; z += 1.5) out.push(box(0.06, 1, 0.06, x + side * (h + w + 0.15), 0.55, z, STEEL_2));
        out.push(box(0.3, 0.3, len, tx, 0.1, mid, STEEL));
        const top = (z: number) => v(tx, chordAt(z), z);
        const bottom = (z: number) => v(tx, 0.1, z);
        for (let i = 0; i < panels.length - 1; i++) {
            const [a, b] = [panels[i], panels[i + 1]];
            for (let q = 0; q < 3; q++) out.push(bar(top(a + ((b - a) * q) / 3), top(a + ((b - a) * (q + 1)) / 3), 0.3, STEEL));
            const up = i % 2 === 0;
            out.push(bar(up ? bottom(a) : top(a), up ? top(b) : bottom(b), 0.15, STEEL));
            if (i) out.push(bar(bottom(a), top(a), Math.min(Math.abs(a - pierA), Math.abs(a - pierB)) < 0.01 ? 0.36 : 0.13, STEEL));
        }
    }
    // Cross-bracing overhead, where a bus fits under it.
    for (const z of panels) if (chordAt(z) >= 4.6) out.push(bar(v(x - h, chordAt(z), z), v(x + h, chordAt(z), z), 0.16, STEEL));
    for (const z of [pierA, pierB]) {
        for (const side of [-1, 1]) out.push(bar(v(x + side * h, peak - 1.4, z), v(x - side * h, peak, z), 0.12, STEEL));
        // A pale concrete pier with a round-headed arch through it, down to the river bed.
        const [W, o, top, foot, spring] = [5.1, 2.9, -0.75, WATER_LEVEL - 0.5, WATER_LEVEL * 0.62];
        const s = new Shape();
        s.moveTo(-W - 0.5, foot);
        s.lineTo(-W, top);
        s.lineTo(W, top);
        s.lineTo(W + 0.5, foot);
        s.lineTo(o, foot);
        s.lineTo(o, spring);
        s.absarc(0, spring, o, 0, Math.PI, false);
        s.lineTo(-o, foot);
        s.closePath();
        out.push(paint(new ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false, curveSegments: 12 }).translate(x, 0, z - 0.85), PIER), box(2 * W + 0.7, 0.4, 2.1, x, top - 0.35, z, "#e3ded2"));
    }
    return out;
}

/* ---------------------------------------------------------------- The Star */

function theStar(): BufferGeometry[] {
    const { x, z } = STAR;
    const GOLD = "#d9ae62";
    // A half-ellipse, flat to the north and curved to the south, where the camera is.
    const half = (rx: number, rz: number, h: number, y: number, color: string) => {
        const s = new Shape();
        s.moveTo(-rx, 2.2);
        for (let i = 0; i <= 32; i++) s.lineTo(-Math.cos((i / 32) * Math.PI) * rx, -Math.sin((i / 32) * Math.PI) * rz);
        s.lineTo(rx, 2.2);
        s.closePath();
        return paint(new ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(x, y, z), color);
    };
    const oval = (rx: number, rz: number, h: number, dx: number, y: number, color: string) => paint(new CylinderGeometry(1, 1, h, 32).scale(rx, 1, rz).translate(x + dx, y + h / 2, z - 1.6), color);
    return [
        half(12, 8.2, 2.4, 0, "#c9a86a"),
        half(10.6, 7, 6.4, 2.4, "#4d3e30"),
        ...[4, 5.6, 7.2].map((y) => half(10.75, 7.12, 0.28, y, GOLD)),
        half(11.2, 7.5, 0.5, 8.8, "#d9d2c2"),
        oval(4, 3, 19.5, -9.5, 0, "#2b3e52"),
        ...[6, 9.5, 13, 16.5].map((y) => oval(4.06, 3.06, 0.22, -9.5, y, GOLD)),
        oval(4.1, 3.1, 0.5, -9.5, 19.4, GOLD),
        oval(3.9, 3.3, 30, 10.5, 0, "#274a63"),
        ...[6, 10, 14, 18, 22, 26].map((y) => oval(3.96, 3.36, 0.22, 10.5, y, GOLD)),
        oval(4.1, 3.5, 1.4, 10.5, 29, GOLD),
    ];
}

/* ---------------------------------------------------------------- the ferry terminal */

function ferryTerminal(): BufferGeometry[] {
    const { minX: x0, maxX: x1, minZ: z0, maxZ: z1 } = FERRY.pontoon;
    const zm = (z0 + z1) / 2;
    const out = [
        box(x1 - x0, 0.7, z1 - z0, (x0 + x1) / 2, WATER_LEVEL + 0.05, zm, "#454b58"),
        flat(x0, x1, z0, z1, WATER_LEVEL + 0.46, "#d9c9a8"),
        box(x1 - x0 - 3, 0.25, 4.6, (x0 + x1) / 2 + 1, WATER_LEVEL + 3.7, zm, "#2b303b"),
        box(2.6, 0.4, 5, x0 + 4, WATER_LEVEL + 0.5, z0 - 2.3, "#d9c9a8"),
    ];
    for (const x of [x0 + 3, x1 - 2]) out.push(box(0.3, 3.4, 0.3, x, WATER_LEVEL + 2, zm, "#ee8a2c"));
    // The stairs down the cliff.
    for (let i = 0; i < 22; i++) out.push(box(0.9, 0.3, 1.7, x0 + 3 + i * 0.85, WATER_LEVEL + 0.6 + (i * (-WATER_LEVEL - 0.6)) / 21, 62.9, "#d9c9a8"));
    return out;
}

/* ---------------------------------------------------------------- the airport */

const TARMAC = "#474c59";
const CONCRETE = "#9196a4";
const MARK = "#f4f4f0";

function runway(alongX: boolean, a0: number, a1: number, c: number, half: number): BufferGeometry[] {
    const put = (u0: number, u1: number, w0: number, w1: number, y: number, color: string) => (alongX ? flat(u0, u1, c + w0, c + w1, y, color) : flat(c + w0, c + w1, u0, u1, y, color));
    const out = [put(a0, a1, -half, half, 0.08, TARMAC)];
    for (let u = a0 + 13; u < a1 - 15; u += 7) out.push(put(u, u + 4, -0.18, 0.18, 0.1, MARK));
    for (const k of [-3.6, -2.4, -1.2, 1.2, 2.4, 3.6]) out.push(put(a0 + 2, a0 + 7, k - 0.35, k + 0.35, 0.1, MARK), put(a1 - 7, a1 - 2, k - 0.35, k + 0.35, 0.1, MARK));
    return out;
}

function polygon(points: [number, number][], y: number, color: string): BufferGeometry {
    return paint(new ShapeGeometry(new Shape(points.map(([x, z]) => new Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0), color);
}

/** The paved ground people arrive on: round the terminal's corner by the bus stop, and in front of Taipei's two buildings. */
const PAVING: [number, number][][] = [
    [[24.1, 96], [26, 96], [26, 105], [45, 105], [45, 106.4], [24.1, 106.4]],
    [[-108.6, 51.4], [-92.3, 51.4], [-92.3, 54.6], [-108.6, 54.6]],
];

/** A fence along a line: posts every 2 m or so, and two rails. */
function fence(line: [number, number][]): BufferGeometry[] {
    const out: BufferGeometry[] = [];
    for (let i = 0; i < line.length - 1; i++) {
        const [a, b] = [line[i], line[i + 1]];
        const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
        for (let k = i ? 1 : 0; k <= n; k++) out.push(box(0.09, 1.1, 0.09, a[0] + ((b[0] - a[0]) * k) / n, 0.55, a[1] + ((b[1] - a[1]) * k) / n, "#aeb5c0"));
        for (const y of [0.6, 1.02]) out.push(bar(v(a[0], y, a[1]), v(b[0], y, b[1]), 0.05, "#c5cad3"));
    }
    return out;
}

function airport(): BufferGeometry[] {
    const [t, tower] = [TERMINAL, TOWER];
    const out = [
        ...runway(true, RUNWAY_B.x0, RUNWAY_B.x1, RUNWAY_B.z, RUNWAY_B.half),
        ...runway(false, RUNWAY_T.z0, RUNWAY_T.z1, RUNWAY_T.x, RUNWAY_T.half),
        polygon(APRON, 0.05, CONCRETE),
        ...PAVING.map((p) => polygon(p, 0.04, "#d8d4cc")),
        ...FENCES.flatMap(fence),
        box(t.w, t.h, t.d, t.x, t.h / 2, t.z, "#eef1f4"),
        box(t.w + 2, 0.4, t.d + 2, t.x, t.h + 0.2, t.z, "#2b6cb0"),
        box(t.w - 2, 2, t.d + 0.1, t.x, 2.6, t.z, "#4b6c8c"),
        box(2.6, 11, 2.6, tower.x, 5.5, tower.z, "#e6e8ec"),
        paint(new CylinderGeometry(2.6, 2, 2.4, 8).translate(tower.x, 12.2, tower.z), "#33475c"),
        paint(new CylinderGeometry(2.7, 2.7, 0.4, 8).translate(tower.x, 13.6, tower.z), "#eef0f2"),
    ];
    // The yellow line the plane follows to its stand, then the tug to the runway.
    for (const track of [TRACKS.LEAD_IN, TRACKS.TOW])
        for (let s = 0; s < track.length; s += 1) {
            const [a, b] = [track.at(s), track.at(Math.min(s + 1.05, track.length))];
            out.push(bar(v(a.x, 0.06, a.z), v(b.x, 0.06, b.z), 0.1, "#f2c230"));
        }
    // The door passengers use, behind the gap in the fence.
    out.push(box(2.6, 2.5, 0.12, GATE.x, 1.25, t.z + t.d / 2 + 0.02, "#33475c"), box(0.08, 2.4, 0.14, GATE.x, 1.2, t.z + t.d / 2 + 0.03, "#eef1f4"));
    return out;
}

export default function StandIns() {
    const statics = useMemo(() => mergeParts([...roads(), ...bridge(), ...theStar(), ...ferryTerminal(), ...airport()]), []);
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    return <mesh geometry={statics} material={material} raycast={() => null} />;
}
