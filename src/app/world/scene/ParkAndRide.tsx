"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, CanvasTexture, CylinderGeometry, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { DRIVEWAY } from "../placements";
import { atNight, mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * 11 · BrisPark's building (WORLD.md §3, §4): a park and ride. BrisPark compares driving with taking
 * transit before a trip, and it is live, so it has a whole building with its door open and lit. It was
 * a model on a plinth in the prototype park until 24 Dec 2026.
 *
 * What the building says: cars upstairs, a bus at the kerb below, and one door between them. The three
 * signs up the tower are the three ways BrisPark compares: drive, drive part of the way and ride the
 * rest, or ride all the way. They light up in turn, none more than the others, because the answer
 * depends on the trip. The mark is BrisPark's own.
 *
 * What it leaves out: BrisPark works from the council's forecast and can't see which bays are empty,
 * so there is no "spaces left" board, no light over a bay, and no price or number anywhere (§4 rule 3).
 *
 * Draw calls: one. The model merges into the block's static mesh (batch.ts); the signs are one textured mesh.
 */

/** The car park's footprint, metres. The front faces +z, towards the footpath. */
export const PARK_AND_RIDE = { x0: 16.6, x1: 25.6, z0: 19, z1: 26.4 };
/** The stair tower: the building's south-west corner, standing proud of the front and the side. */
const STAIRS = { x0: 16.3, x1: 19, z0: 22.2, z1: 26.8, h: 8.3 };

const C = {
    concrete: "#e3dfe4",
    slab: "#cbc6ce",
    deck: "#8b8894",
    inside: "#454251",
    glass: "#24324d",
    plum: "#7a2e6e",
    plumDark: "#5c2153",
    door: "#f2d98a",
    line: "#f4f2ee",
    steel: "#4b5161",
    barrier: "#f6c21c",
    asphalt: "#666b80",
    kerb: "#bec7ee",
    bus: "#f4f5f2",
    busStripe: "#0f8fa0",
    tyre: "#23242c",
    light: "#fff1cf",
    window: "#f0dfb4",
};

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    paint(new BoxGeometry(w, h, d).translate(x, y, z), color);
/** The same from its edges, for things on the ground. */
const slab = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, color: string) =>
    box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, color);

/** The two parking floors, and the solid band round each: the floor's edge and its parapet in one. */
const LEVEL = { first: 3, roof: 5.4 };
const BAND = { below: 0.4, above: 0.75, thick: 0.18 };
/** Where the bays are, across the front. The first is on the roof only, behind the stairs. */
const BAYS = [17.9, 20.2, 22.35, 24.5];
const CAR = { w: 1.5, l: 2.8 };

function band(floor: number): BufferGeometry[] {
    const { x0, x1, z0, z1 } = PARK_AND_RIDE;
    const [y0, y1] = [floor - BAND.below, floor + BAND.above];
    const t = BAND.thick;
    return [
        slab(x0, x1, z1 - t, z1, y0, y1, C.concrete),
        slab(x0, x1, z0, z0 + t, y0, y1, C.concrete),
        slab(x0, x0 + t, z0 + t, z1 - t, y0, y1, C.concrete),
        slab(x1 - t, x1, z0 + t, z1 - t, y0, y1, C.concrete),
        // The floor itself, a little below the band's foot so its underside isn't level with it.
        slab(x0 + t, x1 - t, z0 + t, z1 - t, floor - 0.3, floor, C.deck),
    ];
}

/** A parked car, nose to +z or −z. */
function car(x: number, y: number, z: number, color: string, away = false): BufferGeometry[] {
    const back = away ? 0.18 : -0.18;
    return [
        box(CAR.w, 0.52, CAR.l, x, y + 0.46, z, color),
        box(CAR.w - 0.18, 0.36, 1.5, x, y + 0.88, z + back, C.glass),
        box(CAR.w - 0.24, 0.07, 1.2, x, y + 1.09, z + back, color),
        ...[-0.85, 0.85].map((dz) => box(CAR.w + 0.04, 0.44, 0.46, x, y + 0.24, z + dz, C.tyre)),
    ];
}

/** The bus at the kerb, nose to +x, the way out. */
const BUS = { x: 22.5, z: 28.4, w: 5.4, d: 1.9 };
function bus(): BufferGeometry[] {
    const { x, z, w, d } = BUS;
    const out = [
        box(w, 2, d, x, 1.4, z, C.bus),
        box(w - 0.5, 0.75, d + 0.05, x - 0.05, 1.78, z, C.glass),
        box(0.06, 1.05, d - 0.3, x + w / 2 + 0.02, 1.65, z, C.glass),
        box(w + 0.03, 0.22, d + 0.06, x, 0.86, z, C.busStripe),
        box(w - 0.9, 0.18, d - 0.4, x - 0.2, 2.48, z, C.slab),
        // Its front door, on the footpath side: this is where people get on.
        box(0.8, 1.55, 0.06, x + w / 2 - 0.75, 1.25, z - d / 2 - 0.03, C.steel),
    ];
    for (const dx of [-1.6, 1.6])
        out.push(paint(new CylinderGeometry(0.44, 0.44, d + 0.08, 12).rotateX(Math.PI / 2).translate(x + dx, 0.5, z), C.tyre));
    for (const dz of [-0.65, 0.65]) out.push(atNight(box(0.05, 0.16, 0.3, x + w / 2 + 0.03, 0.7, z + dz, C.light), 1));
    return out;
}

/** The road it stands on: the bus's kerb, round the corner to the car park's entry, and out to the ring road. */
function driveway(): BufferGeometry[] {
    const top = 0.07;
    const { minX, maxX, minZ, maxZ } = DRIVEWAY;
    const out = [
        // The footpath along the front, from the tower to the corner, standing over the road.
        slab(STAIRS.x0 + 0.2, PARK_AND_RIDE.x1 + 0.3, PARK_AND_RIDE.z1 - 1.6, 27.35, 0, 0.15, C.kerb),
        slab(18.9, minX, 27.35, 29.7, 0, top, C.asphalt),
        slab(PARK_AND_RIDE.x1 + 0.3, minX, 24.8, 27.35, 0, top, C.asphalt),
        slab(PARK_AND_RIDE.x1 - 0.35, minX, 21.1, 24.8, 0, top, C.asphalt),
        slab(minX, maxX, minZ, maxZ, 0, top, C.asphalt),
        // Over the ring road's footpath and gutter (Roads.tsx has their heights).
        slab(maxX, maxX + 0.95, minZ, maxZ, 0, 0.175, C.kerb),
        slab(maxX + 0.95, maxX + 1.7, minZ, maxZ, 0, 0.095, C.asphalt),
        // Give way, at the ring road.
        ...[0, 1, 2, 3].map((i) => slab(maxX - 0.45, maxX - 0.2, minZ + 0.2 + i * 0.4, minZ + 0.42 + i * 0.4, top, top + 0.012, C.line)),
    ];
    // A broken line down the middle.
    for (let x = minX + 0.6; x < maxX - 1.6; x += 1.8) out.push(slab(x, x + 0.9, (minZ + maxZ) / 2 - 0.04, (minZ + maxZ) / 2 + 0.04, top, top + 0.012, C.line));
    return out;
}

function parts(): BufferGeometry[] {
    const { x0, x1, z0, z1 } = PARK_AND_RIDE;
    const back = z1 - 1.6;
    const out: BufferGeometry[] = [...driveway(), ...bus()];

    /* The ground floor: a waiting room behind an arcade, and the way in for cars on the east side. */
    out.push(slab(x0 + 0.3, x1 - 0.3, z0 + 0.3, back, 0, LEVEL.first - 0.35, C.concrete));
    out.push(atNight(slab(STAIRS.x1 + 0.5, x1 - 0.8, back, back + 0.08, 0.45, 2.3, C.window), 0.95));
    for (let x = STAIRS.x1 + 0.5; x < x1 - 0.7; x += 1.325) out.push(slab(x - 0.04, x + 0.04, back, back + 0.13, 0.45, 2.3, C.steel));
    out.push(slab(20, 23.2, back + 0.35, back + 0.8, 0.5, 0.6, C.plum), slab(20.3, 20.45, back + 0.4, back + 0.75, 0.15, 0.5, C.steel), slab(22.75, 22.9, back + 0.4, back + 0.75, 0.15, 0.5, C.steel));
    // Cars: a dark opening, its barrier up on the way in, down on the way out.
    out.push(slab(x1 - 0.3, x1 - 0.22, 21.5, 24.5, 0.02, 2.3, C.inside));
    for (const [z, up] of [[21.35, true], [24.65, false]] as const) {
        out.push(box(0.3, 1, 0.3, x1 + 0.55, 0.5, z, C.steel));
        const arm = up ? box(0.08, 1.45, 0.1, x1 + 0.55, 1.65, z + 0.1, C.barrier) : box(0.08, 0.1, 1.45, x1 + 0.55, 0.95, z - 0.75, C.barrier);
        out.push(arm);
    }

    /* The columns, and the two floors. */
    for (const x of [STAIRS.x1 + 0.2, 21.27, 23.42, x1 - 0.22]) out.push(slab(x - 0.13, x + 0.13, z1 - 0.36, z1 - 0.1, 0, LEVEL.roof - 0.3, C.concrete));
    for (const z of [z0 + 0.22, 21.4, 23.9]) out.push(slab(x1 - 0.36, x1 - 0.1, z - 0.13, z + 0.13, 0, LEVEL.roof - 0.3, C.concrete));
    for (const x of [x0 + 0.22, 19, 21.27, 23.42]) out.push(slab(x - 0.13, x + 0.13, z0 + 0.1, z0 + 0.36, 0, LEVEL.roof - 0.3, C.concrete));
    out.push(...band(LEVEL.first), ...band(LEVEL.roof));
    // The first floor is dark behind its front row of bays, so nothing else in there needs a model.
    out.push(slab(x0 + 0.7, x1 - 0.7, z0 + 0.7, 22.7, LEVEL.first, LEVEL.roof - 0.3, C.inside));

    /* The bays: white lines and the cars in them. Which ones are taken means nothing. */
    const line = (x: number, z: number, floor: number) => slab(x - 0.04, x + 0.04, z - 1.4, z + 1.4, floor, floor + 0.012, C.line);
    for (const x of [19.12, 21.27, 23.42]) for (const z of [24.75, 20.65]) out.push(line(x, z, LEVEL.roof));
    out.push(...car(BAYS[1], LEVEL.first, 24.7, "#d64545"), ...car(BAYS[2], LEVEL.first, 24.7, "#e8e4da"), ...car(BAYS[3], LEVEL.first, 24.7, "#3d6fb4"));
    out.push(...car(BAYS[1], LEVEL.roof, 24.7, "#e2b33c"), ...car(BAYS[3], LEVEL.roof, 24.7, "#f1efe9"));
    out.push(...car(BAYS[0], LEVEL.roof, 20.7, "#3f8f7a", true), ...car(BAYS[2], LEVEL.roof, 20.7, "#c9502f", true), ...car(BAYS[3], LEVEL.roof, 20.7, "#56617a", true));
    // An arrow down the aisle, towards the stairs' end.
    out.push(slab(21.4, 23, 22.62, 22.72, LEVEL.roof, LEVEL.roof + 0.012, C.line), slab(21.4, 21.5, 22.42, 22.92, LEVEL.roof, LEVEL.roof + 0.012, C.line));

    /* The stair tower: plum, with the lit door at its foot and the signs up its front. */
    const s = STAIRS;
    const door = (s.x0 + s.x1) / 2;
    out.push(slab(s.x0, s.x1, s.z0, s.z1, 0, s.h, C.plum), slab(s.x0 - 0.1, s.x1 + 0.1, s.z0 - 0.1, s.z1 + 0.1, s.h - 0.02, s.h + 0.16, C.concrete));
    out.push(box(1.3, 2.3, 0.14, door, 1.3, s.z1 + 0.05, C.door), box(2.1, 0.13, 0.95, door, 2.62, s.z1 + 0.46, C.concrete));
    out.push(box(1.02, 2.98, 0.08, door, SIGNS.y[1], s.z1 + 0.04, C.plumDark));
    // A slit window up the back, and up the west side.
    out.push(box(0.5, 4.6, 0.08, door, 5.2, s.z0 - 0.04, C.glass), box(0.08, 2.9, 0.5, s.x0 - 0.04, 4.35, (s.z0 + s.z1) / 2, C.glass));

    /* After dark: strips of light over the first floor's bays. By day they are only a pale line on the wall. */
    out.push(atNight(slab(19.4, x1 - 1, 22.7, 22.76, 4.42, 4.56, C.light), 1), atNight(slab(x1 - 0.7, x1 - 0.64, z0 + 1, 22.4, 4.42, 4.56, C.light), 1));
    return out;
}

/* ---------------------------------------------------------------- the signs */

/** Everything written or drawn on the building, on one canvas, so it costs one draw call. */
const SHEET = { w: 1024, h: 512 };
const SIGNS = {
    name: { w: 4.6, h: 0.78, px: [0, 0, 1024, 174] },
    mark: { size: 1.9, px: [0, 184, 320, 320] },
    /** The three ways, top to bottom. */
    y: [5.35, 4.4, 3.45],
    way: { size: 0.86, px: (i: number) => [340 + i * 226, 184, 216, 216] },
} as const;

/** BrisPark's mark, from its own icon: a bold P whose lower bowl makes the B. In a 64-unit square. */
const MARK = {
    p: "M15.5 54A1.5 1.5 0 0 1 14 52.5V16.5C14 13 15.8 11.3 19 10.8C24 10 29 9.8 32.5 10C41 10.4 46.3 14 46.3 19.8C46.3 25.2 39 29 26.8 31V52.5A1.5 1.5 0 0 1 25.3 54ZM25.8 16.7V25C31 24.3 35.5 22.9 38 21.2C40.2 19.7 39.9 17.3 37 16.4C34.5 15.7 30.5 15.9 25.8 16.7Z",
    b: "M28.6 32.4C33 31.6 36.5 30.3 39.5 30.5C46.5 31 51 35.3 51 41C51 49 41.5 54 28.6 54V47.4C34 47.1 39.3 46 42 44.1C44.6 42.3 44.2 39.7 41.2 38.8C38.3 37.9 33.5 38.2 28.6 39.2Z",
};

/** A car and a bus from the front, `s` pixels tall, centred on (x, y). */
function carIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number, ink: string, paper: string) {
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(x - s * 0.36, y - s * 0.4);
    g.lineTo(x + s * 0.36, y - s * 0.4);
    g.lineTo(x + s * 0.54, y);
    g.lineTo(x - s * 0.54, y);
    g.fill();
    g.beginPath();
    g.roundRect(x - s * 0.62, y - s * 0.04, s * 1.24, s * 0.38, s * 0.08);
    g.roundRect(x - s * 0.54, y + s * 0.2, s * 0.24, s * 0.32, s * 0.06);
    g.roundRect(x + s * 0.3, y + s * 0.2, s * 0.24, s * 0.32, s * 0.06);
    g.fill();
    g.fillStyle = paper;
    g.beginPath();
    g.moveTo(x - s * 0.28, y - s * 0.29);
    g.lineTo(x + s * 0.28, y - s * 0.29);
    g.lineTo(x + s * 0.39, y - s * 0.06);
    g.lineTo(x - s * 0.39, y - s * 0.06);
    g.fill();
    for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(x + side * s * 0.42, y + s * 0.14, s * 0.08, 0, Math.PI * 2);
        g.fill();
    }
}
function busIcon(g: CanvasRenderingContext2D, x: number, y: number, s: number, ink: string, paper: string) {
    g.fillStyle = ink;
    g.beginPath();
    g.roundRect(x - s * 0.42, y - s * 0.5, s * 0.84, s * 0.9, s * 0.12);
    g.roundRect(x - s * 0.34, y + s * 0.3, s * 0.18, s * 0.22, s * 0.04);
    g.roundRect(x + s * 0.16, y + s * 0.3, s * 0.18, s * 0.22, s * 0.04);
    g.fill();
    g.fillStyle = paper;
    g.beginPath();
    g.roundRect(x - s * 0.31, y - s * 0.32, s * 0.62, s * 0.36, s * 0.05);
    g.fill();
    for (const side of [-1, 1]) {
        g.beginPath();
        g.arc(x + side * s * 0.25, y + s * 0.2, s * 0.07, 0, Math.PI * 2);
        g.fill();
    }
}

/** The signs' texture, and a function that lights one of the three ways (−1 for all three alike). */
function makeSigns() {
    const canvas = document.createElement("canvas");
    canvas.width = SHEET.w;
    canvas.height = SHEET.h;
    const g = canvas.getContext("2d")!;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;

    g.fillStyle = C.plum;
    g.fillRect(0, 0, SHEET.w, SHEET.h);
    const mark = (x: number, y: number, size: number) => {
        g.save();
        g.translate(x, y);
        g.scale(size / 64, size / 64);
        g.fillStyle = "#ffffff";
        g.fill(new Path2D(MARK.p), "evenodd");
        g.fillStyle = "#e29ad4";
        g.fill(new Path2D(MARK.b));
        g.restore();
    };
    const [mx, my, ms] = SIGNS.mark.px;
    mark(mx, my, ms);
    // The name, shrunk to fit: the system font is wider on some machines than others.
    const [, , nw, nh] = SIGNS.name.px;
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    let px = 158;
    do g.font = `800 ${px}px ui-sans-serif, system-ui, "Helvetica Neue", Arial, sans-serif`;
    while (g.measureText("BrisPark").width > nw - 90 && --px > 40);
    g.fillText("BrisPark", nw / 2, nh / 2 + px * 0.35);

    const light = (lit: number) => {
        for (let i = 0; i < 3; i++) {
            const [x, y, w, h] = SIGNS.way.px(i);
            const on = i === lit;
            const [paper, ink] = on ? ["#ffffff", C.plum] : [C.plum, "#e9c6e1"];
            g.fillStyle = C.plumDark;
            g.fillRect(x, y, w, h);
            g.fillStyle = paper;
            g.beginPath();
            g.roundRect(x + 8, y + 8, w - 16, h - 16, 34);
            g.fill();
            const [cx, cy] = [x + w / 2, y + h / 2];
            if (i === 0) carIcon(g, cx, cy, 108, ink, paper);
            else if (i === 2) busIcon(g, cx, cy, 132, ink, paper);
            else {
                carIcon(g, cx - 42, cy + 8, 62, ink, paper);
                busIcon(g, cx + 48, cy, 88, ink, paper);
            }
        }
        texture.needsUpdate = true;
    };
    light(-1);
    return { texture, light };
}

/** A plane showing one part of the sheet. */
function sign(w: number, h: number, [px, py, pw, ph]: readonly number[]): PlaneGeometry {
    const geo = new PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (px + uv.getX(i) * pw) / SHEET.w, 1 - (py + (1 - uv.getY(i)) * ph) / SHEET.h);
    return geo;
}

function signPlanes(): BufferGeometry {
    const { name, mark, way, y } = SIGNS;
    const s = STAIRS;
    const door = (s.x0 + s.x1) / 2;
    const high = 7.08;
    const all = [
        sign(name.w, name.h, name.px).translate(22.3, LEVEL.roof + 0.17, PARK_AND_RIDE.z1 + 0.03),
        // The mark, on every side of the tower but the back.
        sign(mark.size, mark.size, mark.px).translate(door, high, s.z1 + 0.03),
        sign(mark.size, mark.size, mark.px).rotateY(Math.PI / 2).translate(s.x1 + 0.03, high, (s.z0 + s.z1) / 2),
        sign(mark.size, mark.size, mark.px).rotateY(-Math.PI / 2).translate(s.x0 - 0.03, high, (s.z0 + s.z1) / 2),
        ...y.map((at, i) => sign(way.size, way.size, way.px(i)).translate(door, at, s.z1 + 0.1)),
    ];
    const merged = mergeGeometries(all);
    all.forEach((g) => g.dispose());
    return merged;
}

/** Seconds each way stays lit. */
const TURN = 2.4;

export default function ParkAndRide({ still }: { still: boolean }) {
    const statics = useMemo(() => mergeParts(parts()), []);
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    const planes = useMemo(() => signPlanes(), []);
    const signs = useMemo(() => makeSigns(), []);
    // Unlit, so the signs read after dark.
    const signMaterial = useMemo(() => withWorldShader(new MeshBasicMaterial({ map: signs.texture })), [signs]);
    const lit = useRef(-1);

    useFrame((state) => {
        const next = still ? -1 : Math.floor(state.clock.elapsedTime / TURN) % 3;
        if (next === lit.current) return;
        lit.current = next;
        signs.light(next);
    });

    return (
        <>
            <mesh geometry={statics} material={material} raycast={() => null} />
            <mesh geometry={planes} material={signMaterial} raycast={() => null} />
        </>
    );
}
