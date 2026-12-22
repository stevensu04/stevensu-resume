import { BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry, Path, Shape, ShapeGeometry, SphereGeometry } from "three";
import { paint } from "./shading";

/**
 * The inside of the plane (WORLD2.md §14, Phase 6): what the window seat looks out of. The hull is only skinned
 * on the outside, so from in here it isn't there at all, and this is all there is between the seat and the sky.
 * It is drawn only while Steven is aboard (Airfield.tsx).
 *
 * In the plane's own metres, as planeParts() is: its nose towards +x, its right towards +z. The windows are half as
 * big again as those painted on the hull, so there is something to see.
 */
const MIDDLE = 2.9;
const R = 1.52;
/** From the back wall to the front one. */
const [X0, X1] = [-6.7, 6.5];
const FLOOR = 2.28;
/** A row of seats, and a window for each. */
const ROW = { first: -5.6, pitch: 0.92, count: 13 };
/** The flat band of wall the windows are cut from: between two angles of the curve, and how tall that makes it. */
const BAND = { a: 0.05, b: 0.63 };
const TALL = 2 * R * Math.sin((BAND.b - BAND.a) / 2);
/** A window: how far ahead of its row, its middle up the band, and half its size. */
const PANE = { ahead: 0.16, s: 0.44, w: 0.31, h: 0.32, corner: 0.14 };

const [WALL, RIM, TRIM, SEAT, CLOTH] = ["#eceff2", "#c9d0d8", "#d8dde3", "#31568f", "#eef1f4"];

/** Where his eye is: in the second row from the back, behind the wing, by the window. `side` 1 is the right. */
export const eyeAt = (side: number): [number, number, number] => [ROW.first + ROW.pitch + 0.1, 3.44, side * 0.97];

/** A point on the band, `s` metres up it, or `deep` metres behind it. */
const onBand = (x: number, s: number, side: number, deep = 0): [number, number, number] => {
    const lean = (BAND.a + BAND.b) / 2;
    const [y, z] = [MIDDLE + R * Math.sin(BAND.a) + s * Math.cos(lean) + deep * Math.sin(lean), R * Math.cos(BAND.a) - s * Math.sin(lean) + deep * Math.cos(lean)];
    return [x, y, side * z];
};

/** Triangles from corner points, each four a quad, facing a → b → c. */
function quads(points: [number, number, number][]): BufferGeometry {
    const at: number[] = [];
    for (let i = 0; i < points.length; i += 4) for (const k of [0, 1, 2, 0, 2, 3]) at.push(...points[i + k]);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    return g;
}

/** A strip of the cabin's skin along its whole length, between two angles (0 on the right, a quarter turn on top). */
function strip(a: number, b: number, n: number, color: string): BufferGeometry {
    const ring = (k: number): [number, number] => [MIDDLE + R * Math.sin(a + ((b - a) * k) / n), R * Math.cos(a + ((b - a) * k) / n)];
    return paint(
        quads(
            Array.from({ length: n }, (_, k) => {
                const [[y0, z0], [y1, z1]] = [ring(k), ring(k + 1)];
                return [[X0, y0, z0], [X0, y1, z1], [X1, y1, z1], [X1, y0, z0]] as [number, number, number][];
            }).flat(),
        ),
        color,
    );
}

const windows = Array.from({ length: ROW.count }, (_, i) => ROW.first + i * ROW.pitch + PANE.ahead);
function pane(x: number): Path {
    const { s, w, h, corner: c } = PANE;
    const p = new Path();
    p.moveTo(x - w + c, s - h).lineTo(x + w - c, s - h);
    p.absarc(x + w - c, s - h + c, c, -Math.PI / 2, 0, false).absarc(x + w - c, s + h - c, c, 0, Math.PI / 2, false);
    p.absarc(x - w + c, s + h - c, c, Math.PI / 2, Math.PI, false).absarc(x - w + c, s - h + c, c, Math.PI, 1.5 * Math.PI, false);
    return p;
}

/** One side's band of windows, with a rim as deep as the hull. */
function windowBand(side: number): BufferGeometry[] {
    const shape = new Shape().moveTo(X0, 0).lineTo(X1, 0).lineTo(X1, TALL).lineTo(X0, TALL) as Shape;
    shape.holes = windows.map(pane);
    const wall = new ShapeGeometry(shape, 3).toNonIndexed();
    const at = wall.attributes.position;
    for (let i = 0; i < at.count; i++) at.setXYZ(i, ...onBand(at.getX(i), at.getY(i), side));
    // A shape faces +z: that is into the cabin on the left, and out of it on the right.
    if (side > 0)
        for (let i = 0; i < at.count; i += 3) {
            const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
            at.setXYZ(i, at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1));
            at.setXYZ(i + 1, x, y, z);
        }
    wall.computeVertexNormals();
    const rims = windows.map((x) => {
        const points = pane(x).getPoints(3);
        return points.flatMap((p, i) => {
            const q = points[(i + 1) % points.length];
            const [a, b, c, d] = [onBand(p.x, p.y, side), onBand(q.x, q.y, side), onBand(q.x, q.y, side, 0.1), onBand(p.x, p.y, side, 0.1)];
            return side > 0 ? [a, b, c, d] : [b, a, d, c];
        });
    });
    return [paint(wall, WALL), paint(quads(rims.flat()), RIM)];
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => paint(new BoxGeometry(w, h, d).translate(x, y, z), color);

/** Other people on board: the row, which side, and window (0) or aisle (1). Never next to him. */
const OTHERS: [number, number, number, string, string][] = [
    [3, 1, 1, "#e07a5f", "#d9a37e"],
    [4, -1, 0, "#81b29a", "#f1c7a5"],
    [6, 1, 0, "#9c6ade", "#7a4b33"],
    [2, -1, 1, "#f2cc8f", "#a86b4c"],
    [8, -1, 1, "#118ab2", "#e8b896"],
];

export function cabinParts(): BufferGeometry[] {
    const [low, sill, lintel] = [Math.asin((FLOOR - MIDDLE) / R), BAND.a, BAND.b];
    const [length, middle] = [X1 - X0, (X0 + X1) / 2];
    const parts = [
        strip(low, sill, 2, TRIM),
        strip(lintel, Math.PI - lintel, 7, WALL),
        strip(Math.PI - sill, Math.PI - low, 2, TRIM),
        ...windowBand(1),
        ...windowBand(-1),
        box(length, 0.04, 2.8, middle, FLOOR - 0.02, 0, "#5d6675"),
        box(length, 0.05, 0.3, middle, 4.36, 0, "#ffffff"),
        paint(new CircleGeometry(R, 20).rotateY(Math.PI / 2).translate(X0, MIDDLE, 0), TRIM),
        paint(new CircleGeometry(R, 20).rotateY(-Math.PI / 2).translate(X1, MIDDLE, 0), TRIM),
        box(0.06, 1.75, 0.7, X1, FLOOR + 0.87, 0, SEAT),
    ];
    for (const side of [-1, 1]) {
        parts.push(box(length, 0.3, 0.46, middle, 4.02, side * 0.86, TRIM));
        for (let i = 0; i < ROW.count; i++) {
            const x = ROW.first + i * ROW.pitch;
            parts.push(box(0.5, 0.16, 1, x, 2.74, side * 0.73, SEAT));
            for (const z of [0.98, 0.47]) parts.push(box(0.13, 0.84, 0.46, x - 0.3, 3.12, side * z, SEAT), box(0.15, 0.2, 0.34, x - 0.3, 3.48, side * z, CLOTH));
        }
    }
    for (const [row, side, aisle, shirt, skin] of OTHERS) {
        const [x, z] = [ROW.first + row * ROW.pitch - 0.08, side * (aisle ? 0.47 : 0.95)];
        parts.push(paint(new CylinderGeometry(0.17, 0.2, 0.6, 7).translate(x, 3.1, z), shirt), paint(new SphereGeometry(0.15, 8, 6).translate(x, 3.54, z), skin));
    }
    // Nothing shades the cabin from the sun, so its walls would go bright and dark as the plane turns. Leaning every
    // surface's light towards the sky keeps it even.
    for (const g of parts) {
        const n = g.attributes.normal;
        for (let i = 0; i < n.count; i++) {
            const [x, y, z] = [n.getX(i) * 0.6, n.getY(i) * 0.6 + 1, n.getZ(i) * 0.6];
            const l = Math.hypot(x, y, z);
            n.setXYZ(i, x / l, y / l, z / l);
        }
    }
    return parts;
}
