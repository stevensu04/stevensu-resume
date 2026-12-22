"use client";

import { useMemo } from "react";
import { BoxGeometry, CanvasTexture, CylinderGeometry, ExtrudeGeometry, MeshLambertMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Shape, Vector2, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BRISBANE, FERRY, WATER_LEVEL } from "../land";
import { atNight, mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * The ferry terminal under Brisbane's south cliff, beside the Story Bridge (WORLD2.md §14). Its shape is the
 * Brisbane River terminal's in the photograph Steven chose on 26 Nov 2026, which stood on the old north bank: a
 * floating pontoon with a dark hull, a big dark wing of a roof tilted up at one end with a second plate on it, a
 * gangway between two trusses of orange steel, and a tall tapered fin with the name down it.
 *
 * New here (22 Dec 2026): the water is 7 m below the street, so two flights of stairs come down the cliff to the
 * gangway, from a gate by the night street. It is scenery: Steven walks at street level only, and the gate is shut.
 *
 * The ferry (Props.tsx) docks along the pontoon's river side, in a lane clear of it.
 *
 * After dark two lamps on the pontoon, a strip under the roof and the gate's own light come on, the stairs are lit all the
 * way down, and the fin glows behind its name (`atNight`; the halos and the light on the ground are NightLife.tsx's).
 *
 * Draw calls: the fin's lettering, on both faces. The rest is batched with the other models.
 */
/** What the fin says, reading downwards. */
const NAME = "HOWARD SMITH WHARVES";

const C = {
    hull: "#454b58",
    deck: "#d9c9a8",
    steel: "#ee8a2c",
    roof: "#2b303b",
    post: "#4b5161",
    dark: "#3b414d",
    light: "#eceff1",
    wood: "#b9825a",
    concrete: "#d8d2c4",
    concreteDark: "#bdb6a6",
    rail: "#aeb5c0",
    paving: "#d8d4cc",
};

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => paint(new BoxGeometry(w, h, d).translate(x, y, z), color);
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** A square bar from a to b. */
function bar(a: Vector3, b: Vector3, t: number, color: string): BufferGeometry {
    const d = b.clone().sub(a);
    const g = new BoxGeometry(t, t, d.length()).applyQuaternion(new Quaternion().setFromUnitVectors(v(0, 0, 1), d.normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    return paint(g.translate(m.x, m.y, m.z), color);
}
/** A profile in (x, y), extruded `depth` across z, centred on z = 0. */
function prism(points: [number, number][], depth: number, color: string): BufferGeometry {
    const g = new ExtrudeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false });
    return paint(g.translate(0, 0, -depth / 2), color);
}

const P = FERRY.pontoon;
/** The pontoon's deck. */
const DECK = WATER_LEVEL + 0.46;
const MID_Z = (P.minZ + P.maxZ) / 2;
/** The fin, at the pontoon's end nearest the bridge, on the river side. */
const FIN = { x: P.minX + 1.1, z: P.maxZ - 0.9, h: 8.8 };
/** The stairs, clear of the cliff (its edge is pushed out by up to 0.9 m): where they are across z, and the gangway's middle. */
const STAIRS = { minZ: BRISBANE.cz + BRISBANE.hd + 1.1, maxZ: BRISBANE.cz + BRISBANE.hd + 2.7, gangway: P.minX + 3.4 };
const LANDING_Y = DECK + 0.3;

function pontoon(): BufferGeometry[] {
    const [w, d, x] = [P.maxX - P.minX, P.maxZ - P.minZ, (P.minX + P.maxX) / 2];
    const out = [
        // The hull's top is 0.05 m under the deck's: faces in the same plane flickered between the two colours.
        box(w, 0.9, d, x, DECK - 0.5, MID_Z, C.hull),
        atNight(box(w - 0.3, 0.1, d - 0.3, x, DECK - 0.05, MID_Z, C.deck), 0.4),
        // A yellow edge where the ferry comes alongside, and fenders below it.
        box(w - 3, 0.02, 0.16, x + 1.2, DECK + 0.01, P.maxZ - 0.35, "#f2c230"),
    ];
    for (let i = 0; i < 6; i++) out.push(box(0.5, 0.42, 0.16, P.minX + 3.4 + i * 2.35, DECK - 0.4, P.maxZ + 0.06, C.dark));
    // Two lamps: by the gangway, and at the far end.
    const { h, at } = FERRY.lamps;
    for (const [lx, lz] of at) {
        out.push(paint(new CylinderGeometry(0.05, 0.08, h, 8).translate(lx, DECK + h / 2, lz), C.post));
        out.push(atNight(paint(new CylinderGeometry(0.26, 0.18, 0.4, 10).translate(lx, DECK + h + 0.18, lz), "#fff0cc"), 1));
    }
    // The piles it rides up and down on.
    for (const px of [P.minX + 0.5, P.maxX - 0.5]) {
        out.push(paint(new CylinderGeometry(0.22, 0.22, 4, 10).translate(px, WATER_LEVEL + 1.5, P.minZ - 0.25), C.post));
        out.push(paint(new CylinderGeometry(0.02, 0.26, 0.4, 10).translate(px, WATER_LEVEL + 3.7, P.minZ - 0.25), C.light));
    }
    // A rail along the side towards the cliff, open at the gangway.
    const open = [STAIRS.gangway - 1.2, STAIRS.gangway + 1.2];
    for (const [a, b] of [[P.minX + 0.3, open[0]], [open[1], P.maxX - 0.3]]) out.push(...railing(v(a, DECK, P.minZ + 0.3), v(b, DECK, P.minZ + 0.3)));
    out.push(...railing(v(P.maxX - 0.3, DECK, P.minZ + 0.3), v(P.maxX - 0.3, DECK, P.maxZ - 0.3)));
    return out;
}

/** A handrail from a to b, which may slope: two rails on posts. */
function railing(a: Vector3, b: Vector3, color = C.rail): BufferGeometry[] {
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 1.5));
    const up = (p: Vector3, y: number) => p.clone().setY(p.y + y);
    const out = [bar(up(a, 1), up(b, 1), 0.08, color), bar(up(a, 0.55), up(b, 0.55), 0.05, color)];
    for (let i = 0; i <= n; i++) {
        const p = a.clone().lerp(b, i / n);
        out.push(box(0.07, 1, 0.07, p.x, p.y + 0.5, p.z, color));
    }
    return out;
}

/** The wing of a roof, rising towards +x, on four posts, with a second plate over it, and a bench and a sign under it. */
function shelter(): BufferGeometry[] {
    const [x, z, y] = [(P.minX + P.maxX) / 2 + 2, MID_Z, DECK + 3.1];
    const tilt = 0.1;
    const out = [
        paint(new BoxGeometry(9.4, 0.16, 3.7).rotateZ(tilt).translate(x, y, z), C.roof),
        paint(new BoxGeometry(5.8, 0.12, 3.2).rotateZ(0.05).translate(x + 1.6, y + 0.65, z), C.roof),
        box(2.6, 0.08, 0.5, x - 0.6, DECK + 0.5, z - 0.6, C.wood),
        box(2.6, 0.45, 0.4, x - 0.6, DECK + 0.23, z - 0.6, C.post),
        box(1.1, 1.5, 0.1, x + 2, DECK + 1.15, z - 0.9, C.dark),
        atNight(box(0.9, 0.9, 0.12, x + 2, DECK + 1.3, z - 0.9, C.light), 0.9),
        // A strip of light under the roof.
        atNight(paint(new BoxGeometry(7.4, 0.05, 0.16).translate(0, -0.13, 0).rotateZ(tilt).translate(x, y, z), "#fff0cc"), 1),
    ];
    for (const dx of [-1.4, 1.4]) out.push(box(0.1, 0.45, 0.1, x + dx + 1.6, y + 0.4, z, C.post));
    for (const px of [-3.4, 3.4]) {
        const h = 3.1 + px * Math.tan(tilt) - 0.1;
        for (const dz of [-1.2, 1.2]) out.push(box(0.14, h, 0.14, x + px, DECK + h / 2, z + dz, C.post), box(0.05, h, 0.06, x + px + 0.12, DECK + h / 2, z + dz, C.steel));
    }
    return out;
}

/** The gangway: a deck between two trusses of orange steel, under a thin dark roof. */
function gangway(): BufferGeometry[] {
    const [x, w, z0, z1] = [STAIRS.gangway, 2.1, STAIRS.maxZ - 0.1, P.minZ + 0.5];
    const y = (z: number) => LANDING_Y + ((DECK + 0.06 - LANDING_Y) * (z - z0)) / (z1 - z0);
    const at = (dx: number, up: number, z: number) => v(x + dx, y(z) + up, z);
    const out = [prismAcross([[z0, y(z0) - 0.12], [z1, y(z1) - 0.12], [z1, y(z1)], [z0, y(z0)]], x - w / 2, w, C.deck)];
    const bays = 3;
    for (const side of [-1, 1]) {
        const dx = side * (w / 2);
        for (const up of [0.12, 2.3]) out.push(bar(at(dx, up, z0), at(dx, up, z1), 0.12, C.steel));
        for (let i = 0; i <= bays; i++) {
            const z = z0 + ((z1 - z0) * i) / bays;
            out.push(bar(at(dx, 0.12, z), at(dx, 2.3, z), 0.09, C.steel));
            if (i === bays) continue;
            const next = z0 + ((z1 - z0) * (i + 1)) / bays;
            out.push(i % 2 ? bar(at(dx, 2.3, z), at(dx, 0.12, next), 0.08, C.steel) : bar(at(dx, 0.12, z), at(dx, 2.3, next), 0.08, C.steel));
        }
    }
    out.push(prismAcross([[z0 - 0.2, y(z0) + 2.36], [z1 + 0.2, y(z1) + 2.36], [z1 + 0.2, y(z1) + 2.46], [z0 - 0.2, y(z0) + 2.46]], x - w / 2 - 0.2, w + 0.4, C.roof));
    return out;
}

/** A profile in (z, y), extruded along x from x0. */
function prismAcross(points: [number, number][], x0: number, width: number, color: string): BufferGeometry {
    const g = new ExtrudeGeometry(new Shape(points.map(([z, y]) => new Vector2(-z, y))), { depth: width, bevelEnabled: false });
    // The shape's x is −z here: a quarter turn about Y takes (−z, y, depth) to (depth, y, z).
    return paint(g.rotateY(Math.PI / 2).translate(x0, 0, 0), color);
}

/** Two flights down the cliff with a landing between them, and the gate at the top. */
function stairs(): BufferGeometry[] {
    const { minZ, maxZ } = STAIRS;
    const [zm, d] = [(minZ + maxZ) / 2, maxZ - minZ];
    const top = { x0: FERRY.stairs - 1.2, x1: FERRY.stairs + 1.2 };
    const foot = { x0: STAIRS.gangway - 1.3, x1: STAIRS.gangway + 1.3 };
    const half = { w: 1.7, y: LANDING_Y / 2 };
    const middle = (top.x0 + foot.x1) / 2;
    const out: BufferGeometry[] = [];
    const flight = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.round((y0 - y1) / 0.29);
        const [run, rise] = [(x1 - x0) / n, (y0 - y1) / n];
        for (let i = 0; i < n; i++) out.push(atNight(box(Math.abs(run) + 0.06, 0.12, d - 0.2, x0 + run * (i + 0.5), y0 - rise * (i + 1) + rise * 0.5 - 0.06, zm, C.deck), 0.45));
        for (const z of [minZ + 0.05, maxZ - 0.05]) {
            // The strings either side, under the handrails.
            const s = new Shape([new Vector2(x0, y0 - 0.45), new Vector2(x0, y0 + 0.02), new Vector2(x1, y1 + 0.02), new Vector2(x1, y1 - 0.45)]);
            out.push(paint(new ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).translate(0, 0, z - 0.05), C.post));
            out.push(...railing(v(x0, y0, z), v(x1, y1, z)));
        }
    };
    const slab = (x0: number, x1: number, z0: number, y: number) => {
        out.push(box(x1 - x0, 0.22, maxZ - z0, (x0 + x1) / 2, y - 0.11, (z0 + maxZ) / 2, C.concrete));
        for (const x of [x0 + 0.25, x1 - 0.25]) out.push(box(0.26, y - 0.2 - (WATER_LEVEL - 0.45), 0.26, x, (y - 0.2 + WATER_LEVEL - 0.45) / 2, maxZ - 0.35, C.concreteDark));
    };
    // The top one bridges from the edge of the land.
    slab(top.x0, top.x1, BRISBANE.cz + BRISBANE.hd - 0.6, 0.06);
    slab(middle - half.w / 2, middle + half.w / 2, minZ - 0.5, half.y);
    slab(foot.x0, foot.x1, minZ - 0.5, LANDING_Y);
    flight(top.x0, 0.06, middle + half.w / 2, half.y);
    flight(middle - half.w / 2, half.y, foot.x1, LANDING_Y);
    // Rails round the landings' outer edges.
    out.push(
        ...railing(v(top.x0, 0.06, maxZ - 0.05), v(top.x1 - 0.05, 0.06, maxZ - 0.05)),
        ...railing(v(top.x1 - 0.05, 0.06, maxZ - 0.05), v(top.x1 - 0.05, 0.06, BRISBANE.cz + BRISBANE.hd - 0.5)),
        ...railing(v(middle - half.w / 2, half.y, maxZ - 0.05), v(middle + half.w / 2, half.y, maxZ - 0.05)),
        ...railing(v(foot.x0 + 0.05, LANDING_Y, minZ - 0.4), v(foot.x0 + 0.05, LANDING_Y, maxZ - 0.05)),
    );
    // The way to it from the street's footpath, and the gate, between two posts in the terminal's orange.
    const gate = BRISBANE.cz + BRISBANE.hd - 0.8;
    out.push(box(1.8, 0.06, gate - 56, FERRY.stairs, 0.02, (gate + 56) / 2, C.paving));
    for (const side of [-1, 1]) {
        const x = FERRY.stairs + side * 1.15;
        out.push(box(0.2, 2.6, 0.2, x, 1.3, gate, C.post), box(0.06, 2.6, 0.22, x - side * 0.12, 1.3, gate, C.steel));
        out.push(...railing(v(x + side * 0.1, 0, gate), v(x + side * 1.9, 0, gate)));
    }
    out.push(atNight(box(2, 0.05, 0.1, FERRY.stairs, 2.26, gate, "#fff0cc"), 1), box(2.9, 0.42, 0.16, FERRY.stairs, 2.5, gate, C.roof), box(2.1, 0.08, 0.06, FERRY.stairs, 1.05, gate, C.steel), box(2.1, 0.08, 0.06, FERRY.stairs, 0.25, gate, C.steel));
    for (let i = 0; i < 9; i++) out.push(box(0.05, 0.85, 0.05, FERRY.stairs - 1 + i * 0.25, 0.65, gate, C.rail));
    return out;
}

/** The fin: dark on one side, white on the other, orange edges, a slanted top. */
function fin(): BufferGeometry[] {
    const { h } = FIN;
    const side = (points: [number, number][], depth: number, color: string) => prism(points, depth, color).translate(FIN.x, DECK, FIN.z);
    return [
        side([[-0.9, 0], [0, 0], [0, h], [-0.45, h - 0.6]], 0.8, C.dark),
        atNight(side([[0, 0], [0.9, 0], [0.45, h - 0.6], [0, h]], 0.8, C.light), 0.85),
        side([[-0.95, 0], [-0.78, 0], [-0.38, h - 0.65], [-0.5, h - 0.55]], 0.9, C.steel),
        side([[0.78, 0], [0.95, 0], [0.55, h - 0.65], [0.38, h - 0.55]], 0.9, C.steel),
    ];
}

/** The name, reading downwards, dark on transparent: it goes on the fin's white half. */
const LETTERS = { w: 0.42, h: 6.6 };
function lettering(): CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 1536;
    const g = c.getContext("2d")!;
    g.translate(48, 768);
    g.rotate(Math.PI / 2);
    g.fillStyle = "#3a3f4b";
    g.textBaseline = "middle";
    const spacing = 12;
    const measure = () => [...NAME].map((ch) => g.measureText(ch).width);
    const length = (w: number[]) => w.reduce((a, b) => a + b, 0) + spacing * (NAME.length - 1);
    let size = 84;
    do g.font = `700 ${(size -= 2)}px ui-sans-serif, system-ui, "Helvetica Neue", Arial, sans-serif`;
    while (length(measure()) > 1500);
    const widths = measure();
    let at = -length(widths) / 2;
    [...NAME].forEach((ch, i) => {
        g.fillText(ch, at, 0);
        at += widths[i] + spacing;
    });
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

export default function FerryTerminal() {
    const statics = useMemo(() => mergeParts([...pontoon(), ...shelter(), ...gangway(), ...stairs(), ...fin()]), []);
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    const letters = useMemo(() => {
        const face = (turn: number, dz: number) => new PlaneGeometry(LETTERS.w, LETTERS.h).rotateY(turn).translate(FIN.x + 0.29, DECK + 4.2, FIN.z + dz);
        return {
            geometry: mergeGeometries([face(0, 0.41), face(Math.PI, -0.41)]),
            material: withWorldShader(new MeshLambertMaterial({ map: lettering(), transparent: true, alphaTest: 0.3 })),
        };
    }, []);
    return (
        <>
            <mesh geometry={statics} material={material} raycast={() => null} />
            <mesh geometry={letters.geometry} material={letters.material} raycast={() => null} />
        </>
    );
}
