"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    CanvasTexture,
    CatmullRomCurve3,
    CircleGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    MeshBasicMaterial,
    MeshLambertMaterial,
    PlaneGeometry,
    Shape,
    SRGBColorSpace,
    Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { atNight, mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * 12 · BrisPulse's building (WORLD.md §3, §4): a transit control centre. BrisPulse is a live dashboard
 * of South East Queensland public transport, built and deployed (status "Live · Deployed"), so it is
 * a whole building with its door open and lit.
 *
 * Redesigned on 25 Dec 2026, at Steven's request, to look like the product as it is since its own
 * redesign (22 Dec 2026). The first building was slate and teal with a dark screen, from before it.
 * - The body is the app's surface: off-white with round corners, and ink navy where the app fills a block.
 * - The roof is what the whole-island view sees, so it is Ride Mode: the Brisbane River in the app's map
 *   colours, the ferry's teal route with its stops, a CityCat on it and the Story Bridge.
 * - The dolphin, BrisPulse's logo, is on the east wall itself, with the pulse line from its forehead
 *   running along the wall behind it. It is not a sign on a stand: Steven keeps those for prizes, like
 *   the one on Formosa Bauhaus's roof.
 *
 * The screen over the door is the app's map in its light theme, with dots moving along routes, and a
 * "data age" bar that fills and starts again, because every figure in the product carries how fresh its
 * data is. It draws no numbers and no timetable: nothing on it can be read as real data (§4 rule 3).
 * The product keeps no history yet, so nothing here looks like stored data.
 *
 * Draw calls: one merged static mesh, and one for the screen and the dolphin together, which share a
 * canvas. The screen is redrawn ten times a second, and once only under prefers-reduced-motion.
 */

/** Footprint of the building, metres; the upper floor overhangs it by 0.3 or so. The front faces +z. */
export const CONTROL_CENTRE = { x0: 29.5, x1: 38.5, z0: 27, z1: 35 };

/** BrisPulse's own colours: its tokens.css, its map (basemap.ts), its Ride view and the dolphin. */
const C = {
    white: "#f9f9f7",
    base: "#d3d5d8",
    navy: "#0b1d3f",
    glass: "#27466f",
    door: "#f2d98a",
    land: "#fbfaf4",
    water: "#9fdcf5",
    park: "#c6e8ab",
    road: "#c3cad3",
    building: "#e9e4d8",
    buildingDark: "#d6cfbf",
    route: "#0f766e",
    steel: "#3b4654",
    blue: "#0b5cff",
    live: "#1fae3f",
    sky: "#b5e3f7",
};

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    paint(new BoxGeometry(w, h, d).translate(x, y, z), color);

/** The upper floor: its outline, how round its corners are, and its heights. */
const UPPER = { x: 34, z: 31.2, w: 9.6, d: 8.8, r: 1.1, y0: 3.4, roof: 7.0, top: 7.38 };
const UPPER_FRONT = UPPER.z + UPPER.d / 2;
const UPPER_EAST = UPPER.x + UPPER.w / 2;

function roundRect(w: number, h: number, r: number): Shape {
    const [x, y] = [w / 2, h / 2];
    const s = new Shape();
    s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
}

/** A storey with round corners, `grow` metres larger all round than the upper floor; with `wall`, only its outer ring. */
function storey(grow: number, y0: number, y1: number, color: string, wall = 0): BufferGeometry {
    const { x, z, w, d, r } = UPPER;
    const shape = roundRect(w + grow * 2, d + grow * 2, r + grow);
    if (wall) shape.holes.push(roundRect(w + (grow - wall) * 2, d + (grow - wall) * 2, r + grow - wall));
    return paint(new ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(x, y0, z), color);
}

/* ------------------------------------------------- the map, on the roof and on the screen */

type Point = readonly [number, number];
/** Inner Brisbane in kilometres: east from Toowong, south from Hamilton. North is up on the screen and −z on the roof. */
const MAP = { w: 8.1, h: 7 };
/** The river from Toowong to Hamilton, round Gardens Point, Kangaroo Point and New Farm. */
const RIVER: Point[] = [
    [-0.1, 6.2], [0.6, 5.6], [1.5, 4.5], [2.4, 4.05], [3.1, 4.5], [3.6, 5.27], [4.19, 5.57], [4.59, 5.05], [4.49, 4.22], [4.59, 3.61],
    [5.08, 3.5], [5.48, 4], [5.68, 4.83], [6.22, 5.33], [6.76, 4.83], [6.71, 3.77], [6.51, 2.77], [6.86, 1.78], [7.6, 1.2], [8.2, 0.9],
];
const RIVER_WIDTH = 0.6;
/** Three main roads, simplified: across the north side, over the Story Bridge, and over the Victoria Bridge. */
const ROADS: Point[][] = [
    [[0, 3], [2.2, 3.2], [3.5, 3.2], [5, 2.6], [6.1, 1.7], [6.9, 0.9], [7.3, 0]],
    [[4.4, 0], [4.3, 1.6], [4.72, 2.8], [4.84, 3.55], [5, 4.5], [5, 5.6], [4.6, 7]],
    [[2.9, 0], [3, 2], [2.9, 3.4], [2.9, 4.3], [2.7, 5.4], [2.3, 7]],
];
/** Parks: centre and radius. */
const PARKS: [number, number, number][] = [[2.25, 2.35, 0.5], [4.02, 4.98, 0.3], [6.2, 4.65, 0.3], [1.1, 6.35, 0.4], [6.1, 6.3, 0.45], [1.1, 2, 0.35]];
/** Some of the ferry's stops, as fractions of the way along the river. */
const STOPS = [0.1, 0.3, 0.42, 0.66, 0.8];

/** A smooth line through the points, as `n` + 1 evenly spaced ones. */
function smooth(points: Point[], n: number): Point[] {
    return new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), false, "centripetal").getSpacedPoints(n).map((p) => [p.x, p.y] as const);
}
const RIVER_LINE = smooth(RIVER, 72);
const ROAD_LINES = ROADS.map((road) => smooth(road, 24));

/** Where a fraction `k` (0–1) of the way along evenly spaced points is, and which way it heads. */
function along(points: Point[], k: number): { x: number; y: number; angle: number } {
    const at = Math.min(Math.max(k, 0), 1) * (points.length - 1);
    const i = Math.min(Math.floor(at), points.length - 2);
    const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
    return { x: ax + (bx - ax) * (at - i), y: ay + (by - ay) * (at - i), angle: Math.atan2(by - ay, bx - ax) };
}

/** Metres on the roof per kilometre on the map, and the map's corner. */
const SCALE = 8.8 / MAP.w;
const ROOF = { x: UPPER.x - (MAP.w * SCALE) / 2, z: UPPER.z - (MAP.h * SCALE) / 2, y: UPPER.roof };
const onRoof = ([x, y]: Point): Point => [ROOF.x + x * SCALE, ROOF.z + y * SCALE];

/** A flat strip along a line on the roof, `lift` metres above it. */
function strip(line: Point[], width: number, lift: number, color: string): BufferGeometry {
    const points = line.map(onRoof);
    const y = ROOF.y + lift;
    const sides = points.map(([x, z], i) => {
        const [ax, az] = points[Math.max(i - 1, 0)];
        const [bx, bz] = points[Math.min(i + 1, points.length - 1)];
        const l = Math.hypot(bx - ax, bz - az);
        const [nx, nz] = [(-(bz - az) / l) * (width / 2), ((bx - ax) / l) * (width / 2)];
        return [[x + nx, y, z + nz], [x - nx, y, z - nz]];
    });
    const at: number[] = [];
    for (let i = 0; i < sides.length - 1; i++) {
        const [[a, b], [c, d]] = [sides[i], sides[i + 1]];
        at.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geo.setAttribute("uv", new BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
    geo.computeVertexNormals();
    return paint(geo, color);
}

/** Blocks on the map: x, y in kilometres, width, depth and height in metres. The tall ones are the city. */
const BLOCKS: [number, number, number, number, number][] = [
    [3.35, 3.72, 0.3, 0.26, 0.55], [3.72, 3.62, 0.26, 0.28, 0.9], [4.08, 3.7, 0.24, 0.24, 0.7], [3.5, 4.12, 0.28, 0.24, 1.05], [3.86, 4.05, 0.24, 0.26, 1.35],
    [4.13, 4.18, 0.2, 0.3, 0.85], [3.72, 4.48, 0.3, 0.22, 0.75], [4.08, 4.55, 0.22, 0.2, 0.5],
    [2.4, 4.75, 0.34, 0.26, 0.3], [2.3, 5.3, 0.26, 0.34, 0.22], [3.05, 5.35, 0.24, 0.3, 0.34], [3.3, 6.05, 0.4, 0.26, 0.2], [3.95, 6.2, 0.3, 0.3, 0.28], [1.65, 5.35, 0.3, 0.3, 0.2],
    [1.3, 3.7, 0.34, 0.26, 0.24], [0.6, 4.2, 0.28, 0.3, 0.2], [2, 3.6, 0.26, 0.2, 0.3], [0.4, 2.4, 0.3, 0.3, 0.18], [1.9, 1.1, 0.34, 0.3, 0.2], [3.5, 1.2, 0.3, 0.34, 0.2], [3.55, 2.4, 0.3, 0.26, 0.3],
    [5.35, 2.95, 0.3, 0.26, 0.4], [5.75, 3.35, 0.26, 0.3, 0.3], [6.1, 3.8, 0.28, 0.28, 0.24], [5.5, 1.3, 0.34, 0.28, 0.22], [5.05, 4.95, 0.2, 0.24, 0.35], [5.45, 6, 0.3, 0.28, 0.2], [7.3, 5.4, 0.36, 0.28, 0.2], [7.35, 6.3, 0.28, 0.32, 0.18], [7.4, 4.1, 0.3, 0.3, 0.2],
];

/** Ride Mode on the roof: the land, the river, the roads, the route and its stops, the CityCat and the bridge. */
function roofMap(): BufferGeometry[] {
    const out: BufferGeometry[] = [storey(-0.2, UPPER.roof - 0.1, UPPER.roof, C.land)];
    const disc = ([x, y]: Point, r: number, lift: number, color: string, sides = 18) => {
        const [rx, rz] = onRoof([x, y]);
        return paint(new CircleGeometry(r, sides).rotateX(-Math.PI / 2).translate(rx, ROOF.y + lift, rz), color);
    };
    for (const [x, y, r] of PARKS) out.push(disc([x, y], r * SCALE, 0.012, C.park));
    // The river first, so the roads cross over it. After dark the water and the route glow a little.
    out.push(atNight(strip(RIVER_LINE, RIVER_WIDTH * SCALE, 0.026, C.water), 0.55));
    for (const road of ROAD_LINES) out.push(strip(road, 0.13, 0.04, C.road));
    out.push(strip(RIVER_LINE, 0.22, 0.054, C.white), atNight(strip(RIVER_LINE, 0.13, 0.068, C.route), 0.9));
    for (const k of STOPS) {
        const { x, y } = along(RIVER_LINE, k);
        out.push(disc([x, y], 0.21, 0.082, C.route), atNight(disc([x, y], 0.125, 0.096, C.white), 0.9));
    }
    for (const [x, y, w, d, h] of BLOCKS) {
        const [rx, rz] = onRoof([x, y]);
        out.push(box(w, h, d, rx, ROOF.y + h / 2, rz, h > 0.45 ? C.buildingDark : C.building));
    }
    return [...out, ...cityCat(), ...storyBridge()];
}

/** The CityCat under way, larger than life, as the app draws it: a white boat with a navy window band. */
function cityCat(): BufferGeometry[] {
    const { x, y, angle } = along(RIVER_LINE, 0.605);
    const [rx, rz] = onRoof([x, y]);
    const placed = (w: number, h: number, d: number, dx: number, dy: number, color: string) =>
        paint(new BoxGeometry(w, h, d).translate(dx, dy, 0).rotateY(-angle).translate(rx, ROOF.y + 0.1, rz), color);
    return [placed(1.05, 0.14, 0.4, 0, 0.07, C.navy), placed(0.98, 0.12, 0.42, -0.02, 0.2, C.white), placed(0.7, 0.13, 0.34, -0.06, 0.32, C.navy), placed(0.78, 0.06, 0.4, -0.06, 0.41, C.white), placed(0.2, 0.1, 0.22, 0.05, 0.48, C.white)];
}

/** The Story Bridge in a few bars: the deck, and on each side two peaks with the chord sagging between them. */
function storyBridge(): BufferGeometry[] {
    const [cx, cz] = onRoof([4.85, 3.55]);
    const deck = 0.3;
    const out = [box(0.26, 0.06, 1.7, cx, ROOF.y + deck, cz, C.steel)];
    /** The top chord, as distance along the deck and height over it. */
    const chord: Point[] = [[-0.85, 0], [-0.42, 0.5], [0, 0.16], [0.42, 0.5], [0.85, 0]];
    for (const side of [-0.13, 0.13]) {
        for (let i = 0; i < chord.length - 1; i++) {
            const [[az, ay], [bz, by]] = [chord[i], chord[i + 1]];
            const bar = new BoxGeometry(0.045, 0.06, Math.hypot(bz - az, by - ay) + 0.04).rotateX(-Math.atan2(by - ay, bz - az));
            out.push(paint(bar.translate(cx + side, ROOF.y + deck + (ay + by) / 2, cz + (az + bz) / 2), C.steel));
        }
        for (const z of [-0.42, 0.42]) out.push(box(0.045, 0.5, 0.05, cx + side, ROOF.y + deck + 0.25, cz + z, C.steel));
    }
    for (const z of [-0.42, 0.42]) out.push(box(0.3, deck, 0.1, cx, ROOF.y + deck / 2, cz + z, C.buildingDark));
    return out;
}

/* ---------------------------------------------------------------- the building */

/** Where the dolphin is on the east wall, and its size. */
const DOLPHIN = { y: 5.5, size: 3.5 };
/** The pulse line from its forehead, on either side of it: metres from the middle of the wall, and up or down. */
const PULSE: Point[][] = [
    [[-3.3, 0], [-2.95, 0], [-2.75, 0.3], [-2.58, 0], [-2.42, 0], [-2.08, 1.05], [-1.82, -0.95], [-1.45, 0.05], [-0.9, 0.05]],
    [[0.9, 0.05], [1.45, 0.05], [1.85, 1], [2.08, -1], [2.45, 0.12], [2.62, -0.28], [2.8, 0], [3.3, 0]],
];

/** That line on the east wall, reading left to right from outside. */
function pulseLine(): BufferGeometry[] {
    const thick = 0.15;
    const flat: BufferGeometry[] = [];
    for (const line of PULSE)
        line.forEach(([x, y], i) => {
            flat.push(paint(new CircleGeometry(thick / 2, 10).translate(x, y, 0), C.blue));
            if (!i) return;
            const [px, py] = line[i - 1];
            flat.push(paint(new PlaneGeometry(Math.hypot(x - px, y - py), thick).rotateZ(Math.atan2(y - py, x - px)).translate((x + px) / 2, (y + py) / 2, 0), C.blue));
        });
    return flat.map((g) => atNight(g.rotateY(Math.PI / 2).translate(UPPER_EAST + 0.03, DOLPHIN.y, UPPER.z), 0.85));
}

function parts(): BufferGeometry[] {
    const { x0, x1, z0, z1 } = CONTROL_CENTRE;
    const front = z1 - 0.5;
    const out: BufferGeometry[] = [
        // A low base, the ground floor set back in navy, and the upper floor over it.
        storey(0.05, 0, 0.14, C.base),
        box(x1 - x0 - 0.8, UPPER.y0 - 0.1, front - z0 - 0.4, (x0 + x1) / 2, UPPER.y0 / 2 + 0.05, (z0 + 0.4 + front) / 2, C.navy),
        storey(0.04, UPPER.y0 - 0.12, UPPER.y0 + 0.2, C.navy),
        storey(0, UPPER.y0 + 0.2, UPPER.roof, C.white),
        // The parapet round the roof map, with a navy line along its top.
        storey(0, UPPER.roof - 0.02, UPPER.top, C.white, 0.24),
        storey(0.04, UPPER.top, UPPER.top + 0.09, C.navy, 0.32),
    ];

    // The glazed front, left of the door, and glass round the other sides. It lights up after dark.
    const doorX = x1 - 1.6;
    const pane = (w: number, h: number, d: number, x: number, y: number, z: number) => atNight(box(w, h, d, x, y, z, C.glass), 1);
    const glass = { from: x0 + 0.8, to: doorX - 1.05 };
    out.push(pane(glass.to - glass.from, 2.4, 0.08, (glass.from + glass.to) / 2, 1.75, front + 0.04));
    for (let x = glass.from; x <= glass.to + 0.01; x += (glass.to - glass.from) / 4) out.push(box(0.08, 2.5, 0.14, x, 1.72, front + 0.07, C.white));
    out.push(box(1.7, 2.75, 0.16, doorX, 1.5, front + 0.08, C.sky), box(1.25, 2.4, 0.12, doorX, 1.34, front + 0.14, C.door));
    out.push(pane(0.08, 1.5, 5.4, x1 - 0.36, 2, UPPER.z - 0.3), pane(0.08, 1.5, 5.4, x0 + 0.36, 2, UPPER.z - 0.3), pane(6, 1.5, 0.08, UPPER.x, 2, z0 + 0.36));
    // Slim columns under the overhang's front corners.
    for (const x of [x0 + 0.45, x1 - 0.45]) out.push(paint(new CylinderGeometry(0.13, 0.13, UPPER.y0 - 0.2, 12).translate(x, UPPER.y0 / 2, z1 + 0.1), C.white));

    // The upper floor's windows on the west and north; the east wall has the dolphin, the front the screen.
    out.push(pane(0.08, 1.1, 5.6, UPPER.x - UPPER.w / 2 - 0.02, 5.3, UPPER.z), pane(6.2, 1.1, 0.08, UPPER.x, 5.3, UPPER.z - UPPER.d / 2 - 0.02));
    out.push(...pulseLine());
    out.push(paint(new ExtrudeGeometry(roundRect(SCREEN.w + 0.34, SCREEN.h + 0.34, 0.24), { depth: 0.12, bevelEnabled: false, curveSegments: 4 }).translate(UPPER.x, SCREEN.y, UPPER_FRONT - 0.01), C.navy));

    out.push(...roofMap());

    // The mast at the back, where the feeds come in, its lamp the app's LIVE green.
    const [mx, mz] = [x0 + 0.75, z0 + 0.75];
    out.push(box(0.12, 2.9, 0.12, mx, UPPER.roof + 1.45, mz, C.navy), box(1.1, 0.07, 0.07, mx, 9.2, mz, C.navy), box(0.7, 0.07, 0.07, mx, 8.75, mz, C.navy));
    out.push(atNight(box(0.24, 0.24, 0.24, mx, UPPER.roof + 3, mz, C.live), 1));

    // A stop-style information pillar by the entrance, its little screen lit.
    out.push(box(0.5, 2.0, 0.3, x0 + 2.7, 1.0, z1 + 1.6, C.navy), box(0.38, 0.7, 0.04, x0 + 2.7, 1.5, z1 + 1.6 + 0.18, C.sky));
    out.push(box(0.38, 0.12, 0.05, x0 + 2.7, 1.79, z1 + 1.6 + 0.18, C.live));
    return out;
}

/* ---------------------------------------------------------------- the screen, and the dolphin's picture */

const SCREEN = { w: 8, h: 2.7, y: 5.32, px: 1080, py: 364 };
/** The dolphin's square on the same canvas, a clear strip away from the screen so the two don't blend at the edge. */
const LOGO = { url: "/world/brand/brispulse.webp", gap: 12, px: 352 };
const CANVAS = { w: SCREEN.px + LOGO.gap + LOGO.px, h: SCREEN.py };

/** `geo` showing one rectangle of the canvas, given in pixels from its top left. */
function showing(geo: BufferGeometry, x: number, y: number, w: number, h: number): BufferGeometry {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / CANVAS.w, 1 - (y + (1 - uv.getY(i)) * h) / CANVAS.h);
    return geo;
}

/** The screen over the door, and the dolphin on the east wall, as one mesh. */
function pictures(): BufferGeometry {
    const all = [
        showing(new PlaneGeometry(SCREEN.w, SCREEN.h), 0, 0, SCREEN.px, SCREEN.py).translate(UPPER.x, SCREEN.y, UPPER_FRONT + 0.13),
        showing(new PlaneGeometry(DOLPHIN.size, DOLPHIN.size), SCREEN.px + LOGO.gap, 0, LOGO.px, LOGO.px).rotateY(Math.PI / 2).translate(UPPER_EAST + 0.07, DOLPHIN.y, UPPER.z),
    ];
    const merged = mergeGeometries(all);
    all.forEach((g) => g.dispose());
    return merged;
}

const FONT = 'ui-sans-serif, system-ui, "Helvetica Neue", Arial, sans-serif';
/** The app's header, and its map below: pixels per kilometre, and the map point at its top left. */
const HEADER = 78;
const VIEW = { scale: SCREEN.px / 8.1, x: 0, y: 3.05 };
const onScreen = ({ x, y }: { x: number; y: number }): [number, number] => [(x - VIEW.x) * VIEW.scale, HEADER + (y - VIEW.y) * VIEW.scale];

/** Vehicles on the screen: which line, in the app's colours for early, about on time and late, how fast and from where. */
const VEHICLES: { line: Point[]; colour: string; speed: number; from: number }[] = [
    { line: RIVER_LINE, colour: "#4a4945", speed: 0.016, from: 0.2 },
    { line: RIVER_LINE, colour: "#2a78d6", speed: 0.016, from: 0.62 },
    { line: ROAD_LINES[0], colour: "#4a4945", speed: 0.03, from: 0.1 },
    { line: ROAD_LINES[0], colour: "#e34948", speed: 0.026, from: 0.45 },
    { line: ROAD_LINES[1], colour: "#4a4945", speed: 0.034, from: 0.5 },
    { line: ROAD_LINES[1], colour: "#2a78d6", speed: 0.03, from: 0.8 },
    { line: ROAD_LINES[2], colour: "#4a4945", speed: 0.032, from: 0.55 },
    { line: ROAD_LINES[2], colour: "#4a4945", speed: 0.028, from: 0.85 },
];

/** What doesn't move on the screen: the header and the map. Drawn once, then copied under the vehicles. */
function drawStill(g: CanvasRenderingContext2D, logo?: HTMLImageElement) {
    const line = (points: Point[], width: number, colour: string) => {
        g.strokeStyle = colour;
        g.lineWidth = width;
        g.lineJoin = g.lineCap = "round";
        g.beginPath();
        points.forEach(([x, y]) => g.lineTo(...onScreen({ x, y })));
        g.stroke();
    };
    g.fillStyle = C.land;
    g.fillRect(0, 0, SCREEN.px, SCREEN.py);
    g.fillStyle = "#d8efc4";
    for (const [x, y, r] of PARKS) {
        g.beginPath();
        g.arc(...onScreen({ x, y }), r * VIEW.scale, 0, Math.PI * 2);
        g.fill();
    }
    line(RIVER_LINE, RIVER_WIDTH * VIEW.scale, "#b5e3f5");
    for (const road of ROAD_LINES) line(road, 9, "#d0d5db");
    line(RIVER_LINE, 13, "#ffffff");
    line(RIVER_LINE, 8, C.route);
    for (const k of STOPS) {
        g.beginPath();
        g.arc(...onScreen(along(RIVER_LINE, k)), 9, 0, Math.PI * 2);
        g.fillStyle = "#ffffff";
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = C.route;
        g.stroke();
    }
    // The header: the dolphin, the name, and the app's tabs with Map filled in.
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, SCREEN.px, HEADER);
    g.fillStyle = "#dcdbd6";
    g.fillRect(0, HEADER - 2, SCREEN.px, 2);
    if (logo) g.drawImage(logo, 14, 5, 68, 68);
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillStyle = "#04142e";
    g.font = `800 42px ${FONT}`;
    g.fillText("BrisPulse", 92, HEADER / 2);
    g.fillStyle = "#f0efec";
    g.beginPath();
    g.roundRect(330, 11, 470, 56, 12);
    g.fill();
    g.fillStyle = "#04142e";
    g.beginPath();
    g.roundRect(484, 11, 92, 56, 12);
    g.fill();
    g.font = `650 28px ${FONT}`;
    g.textAlign = "center";
    for (const [word, x] of [["Overview", 407], ["Map", 530], ["Routes", 634], ["Alerts", 742]] as const) {
        g.fillStyle = word === "Map" ? "#ffffff" : "#52514e";
        g.fillText(word, x, HEADER / 2);
    }
}

/** The canvas's texture, a function that redraws the screen for time `t` in seconds, and one that puts the dolphin on. */
function makeScreen() {
    const canvas = document.createElement("canvas");
    canvas.width = CANVAS.w;
    canvas.height = CANVAS.h;
    const g = canvas.getContext("2d")!;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const under = document.createElement("canvas");
    under.width = SCREEN.px;
    under.height = SCREEN.py;
    const u = under.getContext("2d")!;
    drawStill(u);

    let last = 3;
    const draw = (t: number) => {
        last = t;
        g.save();
        g.beginPath();
        g.rect(0, 0, SCREEN.px, SCREEN.py);
        g.clip();
        g.drawImage(under, 0, 0);
        g.beginPath();
        g.rect(0, HEADER, SCREEN.px, SCREEN.py - HEADER);
        g.clip();
        for (const { line, colour, speed, from } of VEHICLES) {
            g.beginPath();
            g.arc(...onScreen(along(line, (t * speed + from) % 1)), 12, 0, Math.PI * 2);
            g.fillStyle = colour;
            g.fill();
            g.lineWidth = 4;
            g.strokeStyle = "#ffffff";
            g.stroke();
        }
        g.restore();
        // The app's LIVE block, and "how fresh is this?": a bar that fills over fifteen seconds, then
        // starts again, as a feed would.
        g.fillStyle = "#0b7a0b";
        g.beginPath();
        g.roundRect(834, 11, 232, 56, 12);
        g.fill();
        g.fillStyle = "#ffffff";
        g.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 2));
        g.beginPath();
        g.arc(860, HEADER / 2, 9, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
        g.textBaseline = "middle";
        g.textAlign = "left";
        g.font = `800 30px ${FONT}`;
        g.fillText("LIVE", 880, HEADER / 2);
        g.font = `600 17px ${FONT}`;
        g.fillText("data age", 968, 28);
        const age = (t % 15) / 15;
        g.globalAlpha = 0.35;
        g.fillRect(968, 45, 84, 9);
        g.globalAlpha = 1;
        g.fillRect(968, 45, 84 * age, 9);
        texture.needsUpdate = true;
    };
    draw(last);

    const addLogo = (image: HTMLImageElement) => {
        g.drawImage(image, SCREEN.px + LOGO.gap, 0, LOGO.px, LOGO.px);
        drawStill(u, image);
        draw(last);
    };
    return { texture, draw, addLogo };
}

export default function ControlCentre({ still }: { still: boolean }) {
    const statics = useMemo(() => mergeParts(parts()), []);
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    const screen = useMemo(() => makeScreen(), []);
    // Unlit, so the screen and the dolphin read after dark. The canvas is clear round the dolphin.
    const pictureMaterial = useMemo(() => withWorldShader(new MeshBasicMaterial({ map: screen.texture, transparent: true, alphaTest: 0.05 })), [screen]);
    const planes = useMemo(() => pictures(), []);
    const last = useRef(0);

    useEffect(() => {
        const image = new Image();
        image.onload = () => screen.addLogo(image);
        image.src = LOGO.url;
        return () => {
            image.onload = null;
        };
    }, [screen]);

    useFrame((state) => {
        if (still) return;
        const now = state.clock.elapsedTime;
        if (now - last.current < 0.1) return;
        last.current = now;
        screen.draw(now);
    });

    return (
        <>
            <mesh geometry={statics} material={material} raycast={() => null} />
            <mesh geometry={planes} material={pictureMaterial} raycast={() => null} />
        </>
    );
}
