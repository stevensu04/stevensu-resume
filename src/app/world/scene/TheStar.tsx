"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, IcosahedronGeometry, MeshLambertMaterial, Path, SRGBColorSpace, Shape, ShapeGeometry, Vector2, type Mesh } from "three";
import { STAR } from "../land";
import { mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * The Star at Queen's Wharf (WORLD2.md §14), after the two photographs Steven chose (27 Nov and 22 Dec 2026): a
 * tall blue tower with a gold crown on the right, a shorter dark one on the left, and a half-ellipse in front of
 * them, flat to the north and curved to the south. From the ground up, the half-ellipse is a lit lobby under a
 * white ramp, a podium of three ribbon windows, an open garden deck, a drum of staggered gold fins with a tall
 * slot cut through it, two white-lit floors that bridge the slot, and the white sky deck, which overhangs.
 *
 * Scenery only, and no name or logo on it (WORLD.md §4 rule 4).
 *
 * Draw calls: one. All the glass and the fins share one texture, with a second one for what lights up at night;
 * the rest is painted, and batched with the other models (batch.ts).
 */

const C = {
    white: "#f1efe9",
    paving: "#d8d4cc",
    deck: "#cdb994",
    stone: "#c9c3b6",
    dark: "#39414f",
    roof: "#4b5463",
    line: "#c3ccd4",
    gold: "#d9ae62",
    bronze: "#8a6a38",
    glass: "#b7dccf",
    green: "#6fa257",
};

/* ---------------------------------------------------------------- the facades */

/** Where each facade is in the texture, in its pixels: x, y, width, height. */
type Region = readonly [number, number, number, number];
const SIZE = 1024;
const TALL: Region = [0, 0, 512, 560];
const CROWN: Region = [512, 0, 512, 56];
const SHORT: Region = [512, 72, 512, 400];
const TOP: Region = [512, 488, 512, 72];
const FINS: Region = [0, 576, 1024, 200];
const PODIUM: Region = [0, 792, 1024, 128];
const LOBBY: Region = [0, 936, 1024, 72];

/** Every facade in one picture: as it looks by day, or only what shines at night, on black. */
function facades(night: boolean): CanvasTexture {
    const c = document.createElement("canvas");
    c.width = c.height = SIZE;
    const g = c.getContext("2d")!;
    // Seeded, and drawn in the same order both times, so the panes that light up are panes by day too.
    let seed = 11;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
        g.fillStyle = color;
        g.fillRect(x, y, w, h);
    };
    fill(night ? "#000" : "#222a35", 0, 0, SIZE, SIZE);
    /** Rows of panes with a frame round each; `lit` is the share that shines, in one of the colours of `glow`. In a tall one the lower floors shine more. */
    const panes = ([x, y, w, h]: Region, cols: number, rows: number, gap: [number, number], frame: string, day: string[], lit: number, glow: string[]) => {
        if (!night) fill(frame, x, y, w, h);
        for (let r = 0; r < rows; r++)
            for (let i = 0; i < cols; i++) {
                const [pick, on] = [rand(), rand() < lit * (rows > 9 ? 0.45 + (1.1 * r) / rows : 1)];
                const from = night ? glow : day;
                if (!night || on) fill(from[Math.floor(pick * from.length)], x + (i / cols) * w + gap[0] / 2, y + (r / rows) * h + gap[1] / 2, w / cols - gap[0], h / rows - gap[1]);
            }
    };
    const warm = ["#ffbf5c", "#f0a540", "#ffd487"];
    panes(TALL, 40, 28, [2, 3], "#2f5f86", ["#5592bf", "#4a86b3", "#62a0c9", "#4079a5"], 0.3, warm);
    panes(SHORT, 36, 20, [2, 3], "#2a3442", ["#46566a", "#3e4d60", "#506378", "#435468"], 0.3, warm);
    panes(CROWN, 64, 1, [3, 6], "#7a5a2a", ["#e0b568", "#d2a553"], 1, ["#ffc163", "#f0a94a"]);
    panes(TOP, 60, 2, [2, 14], "#363e4a", ["#a9bcc6", "#c2d0d6", "#93a7b3"], 0.88, ["#fff3dc", "#f3f1e4", "#ffe3b0"]);
    panes(PODIUM, 88, 3, [2, 16], "#363b46", ["#c8a566", "#8d99a3", "#a89468"], 0.78, warm);
    panes(LOBBY, 40, 1, [4, 6], "#5a5142", ["#d9c08a", "#b9ab8b", "#9fb0b8"], 0.92, ["#ffdc9c", "#ffcf80"]);
    // The short tower's pale seam, up the middle of its front (its picture starts at the east end and goes round).
    if (!night) fill("#aab6c2", SHORT[0] + SHORT[2] * 0.75 - 1.5, SHORT[1], 3, SHORT[3]);
    // The drum: panes, a few of them lit, behind fins that sit half a floor lower in every other column.
    const [cols, rows] = [72, 7];
    panes(FINS, cols / 2, rows, [4, 4], "#2b313d", ["#3a4350", "#434d5b", "#343c49"], 0.13, ["#ffab45", "#ffbe62"]);
    const [, y, w, h] = FINS;
    const tint = new Color();
    for (let i = 0; i < cols; i++)
        for (let r = -1; r < rows; r++) {
            const top = Math.max(0, (r + (i % 2 ? 0.5 : 0) + 0.12) * (h / rows));
            const bottom = Math.min(h, (r + (i % 2 ? 0.5 : 0) + 0.94) * (h / rows));
            // By night they go from gold to lilac towards the east, as in the first photograph.
            const color = night ? `#${tint.set("#ffc772").lerp(new Color("#b7a4ff"), Math.max(0, i / cols - 0.45) * 1.5).getHexString()}` : (i * 5 + r * 3) % 7 < 5 ? "#e6c587" : "#c4a468";
            if (bottom > top) fill(color, (i / cols) * w + 4, y + top, 6, bottom - top);
        }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

/* ---------------------------------------------------------------- walls and slabs */

/** A point on an outline seen from above: x, z, and the way the wall faces there. */
type Point = [x: number, z: number, nx: number, nz: number];

/** Round an ellipse from one angle to another: 0 is east, a quarter turn south (the front), a half turn west. */
function arc(cx: number, cz: number, rx: number, rz: number, turn: number, n: number): Point[] {
    return Array.from({ length: n + 1 }, (_, i) => {
        const [c, s] = [Math.cos((turn * i) / n), Math.sin((turn * i) / n)];
        const l = Math.hypot(c / rx, s / rz);
        return [cx + c * rx, cz + s * rz, c / rx / l, s / rz / l];
    });
}
/** A straight wall; it faces left of the way it runs. */
function line(x0: number, z0: number, x1: number, z1: number): Point[] {
    const l = Math.hypot(x1 - x0, z1 - z0);
    const [nx, nz] = [(z1 - z0) / l, (x0 - x1) / l];
    return [[x0, z0, nx, nz], [x1, z1, nx, nz]];
}
/** The flat back of the half-ellipse. */
const BACK = -2.2;
/** A half-ellipse: its curved front and its flat back. Its two short sides are inside the towers. */
const half = (rx: number, rz: number, n = 40): Point[][] => [arc(0, 0, rx, rz, Math.PI, n), line(-rx, BACK, rx, BACK)];

/** An upright wall along an outline, or along part of it (from one point to another), wearing its share of a facade. */
function wall(path: Point[], y0: number, y1: number, [rx, ry, rw, rh]: Region = LOBBY, from = 0, to = path.length - 1): BufferGeometry {
    const run = [0];
    for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const [position, normal, uv]: number[][] = [[], [], []];
    const put = (i: number, top: boolean) => {
        const [x, z, nx, nz] = path[i];
        position.push(x, top ? y1 : y0, z);
        normal.push(nx, 0, nz);
        // Outlines run from right to left as you face them.
        uv.push((rx + (1 - run[i] / run[path.length - 1]) * rw) / SIZE, 1 - (top ? ry : ry + rh) / SIZE);
    };
    for (let i = from; i < to; i++) {
        for (const [at, top] of [[i, false], [i, true], [i + 1, true], [i, false], [i + 1, true], [i + 1, false]] as const) put(at, top);
    }
    const geo = new BufferGeometry();
    for (const [name, data, size] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2]] as const) geo.setAttribute(name, new BufferAttribute(new Float32Array(data), size));
    return geo;
}
/** The same outline seen from the other side. */
const inside = (path: Point[]) => [...path].reverse().map(([x, z, nx, nz]): Point => [x, z, -nx, -nz]);

/** The flat inside of an outline, facing up, or down as a soffit. */
function cap(outline: Point[][], y: number, color: string, up = true, hole?: Point[]): BufferGeometry {
    const flat = (points: Point[]) => points.map(([x, z]) => new Vector2(x, up ? -z : z));
    const shape = new Shape(flat(outline.flat()));
    if (hole) shape.holes.push(new Path(flat(hole)));
    return paint(new ShapeGeometry(shape).rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(0, y, 0), color);
}
/** A slab with that outline: its edge, its top and its underside. */
const slab = (outline: Point[][], y0: number, y1: number, color: string, top = color) => [...outline.map((p) => paint(wall(p, y0, y1), color)), cap(outline, y1, top), cap(outline, y0, color, false)];
const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => paint(new BoxGeometry(w, h, d).translate(x, y, z), color);

/* ---------------------------------------------------------------- the building */

/** The drum with the fins, and the slot in it: between two of the points its curve is drawn with, and how deep it goes. */
const DRUM = { rx: 10.4, rz: 6.4, y0: 4.25, y1: 7.5, n: 64, slot: [32, 36], depth: 3 };
/** The garden deck, on the podium's roof. */
const DECK = 3.6;
const TOWER = { tall: { x: 10.5, rx: 3.9, rz: 3.3 }, short: { x: -9.5, rx: 4, rz: 3 }, z: -1.6 };

/** Metres from the lot's middle (land.ts STAR), up from the street. `glass` wears the texture; the rest is painted. */
function build(): { glass: BufferGeometry; painted: BufferGeometry } {
    const glass: BufferGeometry[] = [];
    const painted: BufferGeometry[] = [];
    const ring = (rx: number, rz: number, y: number, h: number, color: string, turn = Math.PI) => {
        const p = arc(0, 0, rx, rz, turn, 40);
        painted.push(paint(wall(p, y, y + h), color), paint(wall(inside(p), y, y + h), color));
    };
    const { rx, rz, y0, y1, n, slot, depth } = DRUM;
    const [front, back] = half(rx, rz, n);
    const [e, w] = slot.map((i) => front[i]);
    /** The slot's east cheek, its back and its west cheek. */
    const recess = [line(e[0], e[1], e[0], e[1] - depth), line(e[0], e[1] - depth, w[0], e[1] - depth), line(w[0], e[1] - depth, w[0], w[1])];

    // The lobby under the white ramp, on its paving with a path to the street, and the podium.
    painted.push(cap(half(12.5, 7.9), 0.05, C.paving), box(3, 0.1, 1.9, 0, 0, 8.6, C.paving));
    glass.push(...half(10.9, 6.7).map((p) => wall(p, 0, 2.1, LOBBY)), ...half(11.3, 7.1).map((p) => wall(p, 2.3, 3.5, PODIUM)));
    painted.push(...slab(half(12, 7.6), 2.1, 2.3, C.white), ...slab(half(11.5, 7.3), 3.5, DECK, C.dark, C.deck));
    for (const [x, z] of arc(0, 0, 11.6, 7.2, Math.PI, 14).slice(2, -2)) painted.push(box(0.16, 2.1, 0.16, x, 1.05, z, C.white));
    // The way in: a bronze frame round the doors.
    for (const x of [-1.3, 0, 1.3]) painted.push(box(0.12, 1.95, x ? 0.5 : 0.2, x, 0.97, 6.75, C.bronze));
    painted.push(box(2.72, 0.15, 0.5, 0, 1.95, 6.75, C.bronze));

    // The garden deck, open all round under the drum.
    ring(11.4, 7.2, DECK, 0.26, C.glass);
    const [under, behind] = half(rx, 5.8, n);
    glass.push(wall(under, DECK, y0, LOBBY, 0, slot[0]), wall(under, DECK, y0, LOBBY, slot[1]), wall(behind, DECK, y0, LOBBY));
    arc(0, 0, 10.95, 6.8, Math.PI, 17).forEach(([x, z], i) => {
        if (i > 1 && i < 16 && i % 4) painted.push(paint(new IcosahedronGeometry(0.24 + (i % 3) * 0.05, 0).translate(x, DECK + 0.2, z), C.green));
    });

    // The drum, on a floor with the slot cut out of it. The slot runs from the deck up to the two top floors, which bridge it.
    glass.push(wall(front, y0, y1, FINS, 0, slot[0]), wall(front, y0, y1, FINS, slot[1]), wall(back, y0, y1, FINS), ...[front, back].map((p) => wall(p, y1, 8.5, TOP)));
    painted.push(...slab([front.slice(0, slot[0] + 1), ...recess, front.slice(slot[1]), back], y0 - 0.1, y0, C.dark));
    glass.push(wall(recess[1], DECK, y1, [PODIUM[0], PODIUM[1], 70, PODIUM[3]]));
    painted.push(paint(wall(recess[0], DECK, y1), C.stone), paint(wall(recess[2], DECK, y1), C.stone), cap([front.slice(slot[0], slot[1] + 1), [...recess[1]].reverse()], y1, C.stone, false));

    // The sky deck.
    painted.push(...slab(half(11.1, 7.1), 8.5, 8.95, C.white, C.deck));
    ring(10.95, 6.95, 8.95, 0.32, C.glass);
    for (const [x, z, l] of [[-4.6, 4.4, 2.6], [0, 5.4, 3], [4.4, 4.5, 2.6], [-2.4, -1.2, 4.6], [3.4, -1.2, 4.2]]) painted.push(box(l, 0.24, 0.7, x, 9.07, z, C.white), box(l - 0.2, 0.16, 0.5, x, 9.26, z, C.green));

    [-6.4, -3.2, -1.2, 1.8, 5.6].forEach((x, i) => painted.push(paint(new IcosahedronGeometry(0.62, 0).scale(1, 0.3, 1).translate(x, 9.85, 1.4 + (i % 2) * 1.5), i % 2 ? C.gold : C.white), box(0.06, 0.8, 0.06, x, 9.35, 1.4 + (i % 2) * 1.5, C.line)));

    // The towers. Each has a wall round its roof; the tall one's is the gold crown.
    const tower = ({ x, rx: a, rz: b }: { x: number; rx: number; rz: number }, more = 0) => arc(x, TOWER.z, a + more, b + more, Math.PI * 2, 36);
    const crowned = (t: typeof TOWER.tall, grow: number, y: number, top: number, roof: number, region: Region, rim: string, lining: string) => {
        const [outer, inner] = [tower(t, grow), tower(t, grow - 0.22)];
        glass.push(wall(outer, y, top, region));
        painted.push(paint(wall(inside(inner), roof, top), lining), cap([outer], top, rim, true, inner), cap([inner], roof, C.roof));
    };
    const { tall, short } = TOWER;
    glass.push(wall(tower(tall), 0, 27.3, TALL));
    crowned(tall, 0.14, 27.3, 30, 28.6, CROWN, C.gold, C.bronze);
    painted.push(cap([tower(tall, 0.14)], 27.3, C.bronze, false), box(2.6, 0.8, 1.8, tall.x, 29, TOWER.z, C.line));
    crowned(short, 0, 0, 20, 19.4, SHORT, C.line, C.dark);
    painted.push(box(2.4, 0.7, 1.6, short.x, 19.75, TOWER.z, C.line));
    for (const y of [12.6, 15.6]) painted.push(paint(wall(tower(short, 0.04), y, y + 0.12), C.line));
    // The blade at the short tower's west end, a little taller than its roof.
    painted.push(box(0.16, 20.7, 2, short.x - short.rx - 0.2, 10.35, TOWER.z, C.dark), box(0.18, 20.7, 0.14, short.x - short.rx - 0.2, 10.35, TOWER.z + 1, C.line));

    return { glass: mergeParts(glass).translate(STAR.x, 0, STAR.z), painted: mergeParts(painted).translate(STAR.x, 0, STAR.z) };
}

/**
 * The glass: the day's picture, and the night's, which only shows as the lights come on. After dark a slow wave of
 * light runs along the fins. It keeps the world's time (worldShader.ts uTime), which stands still under reduced motion.
 */
function glassMaterial(): MeshLambertMaterial {
    const material = withWorldShader(new MeshLambertMaterial({ map: facades(false), emissiveMap: facades(true), emissive: "#ffffff", emissiveIntensity: 0 }));
    const world = material.onBeforeCompile;
    const [top, bottom] = [1 - FINS[1] / SIZE, 1 - (FINS[1] + FINS[3]) / SIZE].map((v) => v.toFixed(4));
    material.onBeforeCompile = (shader, renderer) => {
        world.call(material, shader, renderer);
        shader.fragmentShader = shader.fragmentShader
            .replace("varying float vGlow;", "varying float vGlow;\nuniform float uTime;")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
    if (vMapUv.y > ${bottom} && vMapUv.y < ${top}) totalEmissiveRadiance *= 0.75 + 0.25 * sin(vWorldXZ.x * 0.6 - uTime * 0.9);
    // A lit pane hides the glass it is in: moonlit blue added to a warm lamp came out pink.
    diffuseColor.rgb *= 1.0 - min(1.0, totalEmissiveRadiance.r);`);
    };
    material.customProgramCacheKey = () => "world-star";
    return material;
}

export default function TheStar({ night, still }: { night: boolean; still: boolean }) {
    const { glass, painted } = useMemo(() => build(), []);
    const lit = useMemo(() => glassMaterial(), []);
    const plain = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    // The material is reached through its mesh, never changed from the memo directly.
    const ref = useRef<Mesh>(null);
    const blend = useRef(night ? 1 : 0);
    useFrame((_, dt) => {
        const goal = night ? 1 : 0;
        // The same 1.2 s as the lights (Lighting.tsx).
        const step = Math.min(dt, 0.1) / 1.2;
        blend.current = still ? goal : blend.current + Math.max(-step, Math.min(step, goal - blend.current));
        if (ref.current) (ref.current.material as MeshLambertMaterial).emissiveIntensity = blend.current;
    });
    return (
        <>
            <mesh ref={ref} geometry={glass} material={lit} raycast={() => null} />
            <mesh geometry={painted} material={plain} raycast={() => null} />
        </>
    );
}
