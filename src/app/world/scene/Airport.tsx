"use client";

import { useMemo } from "react";
import {
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    LatheGeometry,
    MeshLambertMaterial,
    Quaternion,
    Shape,
    Vector2,
    Vector3,
    type CanvasTexture,
} from "three";
import { FLOODLIGHT, GATE, HOME_AT, TERMINAL, TOWER, TUG_AT, YARD_STORE } from "../airport";
import { PLANE_PATH } from "../ui";
import { nightGlass, picture, useNightGlow, type Region } from "./facade";
import { CONCRETE, PAVED } from "./Runways";
import { mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * The airport's buildings (WORLD2.md §14): the terminal, the control tower, and the yard where the vehicles wait.
 *
 * The terminal is a glazed hall under three roof shells, each rising to the east over a strip of glass, with a low
 * wing beside it where the bags come in. People walk in from the plane through the door in its south wall, behind
 * the gap in the fence (airport.ts GATE), and out to the bus through the one in its west wall. Both have the one sign
 * this airport has, *Welcome to Brisbane*: no departures, no airline (WORLD.md §4 rule 4).
 *
 * Draw calls: one. Every window, both signs, the yard's paint and the light its floodlight throws are one picture,
 * with a second one for what shines at night (facade.ts); the rest is painted, and batched (batch.ts).
 */

const C = {
    white: "#f1f3f5",
    wall: "#dde2e7",
    seam: "#ccd3da",
    blue: "#2b6cb0",
    dark: "#33404f",
    steel: "#9aa5b1",
    roof: "#aeb8c2",
    concrete: "#e3e4e4",
    orange: "#e8772e",
    yellow: "#f2c230",
};

const [WEST, EAST, NORTH, SOUTH] = [TERMINAL.x - TERMINAL.w / 2, TERMINAL.x + TERMINAL.w / 2, TERMINAL.z - TERMINAL.d / 2, TERMINAL.z + TERMINAL.d / 2];
/** The roof's shells, from 1 m outside the west wall: how far apart, how far each reaches over the next, their height at either end. */
const SHELL = { count: 3, w: 4.8, over: 0.4, low: 4.72, high: 5.9, thick: 0.2, n: 7 };
/** Where the hall ends and the bags' wing begins. */
const HALL = WEST - 1 + SHELL.count * SHELL.w;
const WING_H = 4;
/** The yard's painted ground. */
const YARD = { x0: 34.2, x1: 48.4, z0: 107.1, z1: 121.3 };
const TUG_BAY = { x0: TUG_AT[0] - 1.3, x1: TUG_AT[0] + 1.3, z0: TUG_AT[1] - 8.3, z1: TUG_AT[1] + 2.1 };

/* ---------------------------------------------------------------- the picture */

const [WIDE, TALL] = [1024, 1280];
const SOUTH_WALL: Region = [0, 0, 1024, 440];
const WEST_WALL: Region = [0, 448, 496, 350];
const NORTH_WALL: Region = [504, 448, 520, 225];
const SIGN: Region = [504, 681, 520, 70];
const YARD_FLOOR: Region = [8, 814, 456, 456];
const CLERESTORY: Region = [504, 759, 520, 40];
const CAB: Region = [504, 807, 520, 96];
const STAIR: Region = [504, 911, 28, 260];
const BAG_DOOR: Region = [540, 911, 224, 196];
const TUG_FLOOR: Region = [772, 911, 75, 300];
const SPILL: Region = [860, 911, 150, 40];
const LAMP: Region = [860, 959, 32, 32];
const BEACON: Region = [900, 959, 32, 32];
const BASE: Region = [860, 999, 150, 60];

const DAY = ["#5d87a3", "#527c99", "#6892ad", "#4b7490"];
/** The hall's walls, in metres: the glass goes up into the roof. */
const WALL = { w: HALL - WEST, h: 5.8, west: 4.94 };

/** Everything in one picture: as it looks by day, or only what shines at night, on black. */
function facades(night: boolean): CanvasTexture {
    const { g, rand, fill, panes, texture } = picture(WIDE, TALL, night, "#5a6470");
    type Put = (color: string | CanvasGradient, left: number, bottom: number, w: number, h: number) => void;
    /** Draws in a region in metres, from its bottom left corner. */
    const metres = ([x, y, w, h]: Region, wide: number): Put => (color, left, bottom, a, b) => fill(color, x + (left * w) / wide, y + h - ((bottom + b) * w) / wide, (a * w) / wide, (b * w) / wide);
    const pick = (from: string[]) => from[Math.floor(rand() * from.length)];
    const frame = night ? "#000" : C.white;

    /**
     * A stretch of the hall's glass, `cols` panes wide with bars across at some heights. Behind it are the ceiling's
     * lights, people waiting and rows of seats: faint by day, clear against the light at night.
     */
    const hall = (r: Region, wide: number, x0: number, x1: number, y0: number, y1: number, cols: number, bars: number[], people: number[], seats: number[]) => {
        const put = metres(r, wide);
        const k = r[2] / wide;
        const pane = (x1 - x0) / cols;
        const at = (y: number) => r[1] + r[3] - y * k;
        const light = g.createLinearGradient(0, at(5.6), 0, at(0.2));
        for (const [stop, color] of [[0, "#7d5a34"], [0.3, "#ffdba4"], [0.55, "#f3bf7a"], [1, "#b98245"]] as const) light.addColorStop(stop, color);
        const levels = [y0, ...bars, y1];
        for (let l = 0; l + 1 < levels.length; l++) for (let i = 0; i < cols; i++) put(night ? light : pick(DAY), x0 + i * pane, levels[l], pane, levels[l + 1] - levels[l]);
        if (night && y1 > 4) for (let i = 0; i < cols; i++) put("#fff6e2", x0 + (i + 0.25) * pane, 3.85, pane / 2, 0.07);
        const shade = night ? "rgba(72,42,16,0.72)" : "rgba(22,36,50,0.3)";
        for (const x of seats) for (const [dx, y, w, h] of [[0, 0.62, 0.5, 0.45], [0, 0.5, 0.56, 0.1], [0.22, 0.25, 0.06, 0.28]]) put(shade, x + dx, y, w, h);
        // One outline each, so that head and shoulders don't come apart. No two are the same height.
        g.fillStyle = shade;
        for (const [i, x] of people.entries()) {
            const [mid, tall] = [r[0] + x * k, 1.5 - (i % 3) * 0.09];
            const shoulder = Math.max(tall - 0.3, y0);
            g.beginPath();
            g.moveTo(mid - 0.25 * k, at(y0));
            g.lineTo(mid - 0.2 * k, at(shoulder));
            g.arc(mid, at(tall), 0.15 * k, Math.PI * 0.8, Math.PI * 2.2);
            g.lineTo(mid + 0.2 * k, at(shoulder));
            g.lineTo(mid + 0.25 * k, at(y0));
            g.fill();
        }
        for (let i = 0; i <= cols; i++) put(frame, x0 + i * pane - 0.04, y0, 0.08, y1 - y0);
        for (const y of levels) put(frame, x0, y - 0.05, x1 - x0, 0.1);
    };
    /** Sliding doors, open: people walk in out of sight. `x` is their middle. */
    const doors = (put: Put, x: number) => {
        put(night ? "#000" : C.dark, x - 1.35, 0, 2.7, 2.6);
        put(night ? "#ffe6b8" : "#1b2530", x - 0.8, 0, 1.6, 2.4);
        for (const side of [-1, 1]) put(night ? "#d9a865" : "#7ba0b8", x + side * 1.02 - 0.2, 0.06, 0.4, 2.34);
    };

    // The hall: a low wall, glass up to the roof, and the door behind the gap in the fence.
    const south = metres(SOUTH_WALL, WALL.w);
    south(night ? "#000" : C.seam, 0, 0, WALL.w, WALL.h);
    hall(SOUTH_WALL, WALL.w, 0, WALL.w, 0.25, WALL.h, 12, [2.65, 4.2], [4.3, 5, 9.7, 11.9, 12.4], [5.9, 6.6, 7.3, 8, 8.7]);
    doors(south, GATE.x - WEST);
    const west = metres(WEST_WALL, TERMINAL.d);
    west(night ? "#000" : C.seam, 0, 0, TERMINAL.d, WALL.west);
    hall(WEST_WALL, TERMINAL.d, 0, TERMINAL.d, 0.25, WALL.west, 6, [2.65], [1.35, 1.95, 6.5], []);
    doors(west, TERMINAL.d / 2);
    // Its back, to the river: panelled, with one long window.
    const north = metres(NORTH_WALL, WALL.w);
    north(night ? "#000" : C.wall, 0, 0, WALL.w, WALL.h);
    if (!night) for (let x = 0; x < WALL.w; x += 0.56) north(C.seam, x, 0, 0.05, WALL.h);
    hall(NORTH_WALL, WALL.w, 0.8, WALL.w - 0.8, 1.2, 3.2, 10, [], [3.6, 8.2], []);
    if (!night) north(C.seam, 0, 0, WALL.w, 0.3);

    // The sign, with the plane coming down.
    fill(night ? "#0d2f5e" : "#1f5a9c", ...SIGN);
    const [sx, sy, sw, sh] = SIGN;
    fill(night ? "#ffc937" : "#ffcf3f", sx, sy, sh, sh);
    g.save();
    g.translate(sx + sh / 2, sy + sh / 2);
    g.rotate(Math.PI / 2);
    g.scale(2.2, 2.2);
    g.translate(-12, -12);
    g.fillStyle = "#14263d";
    g.fill(new Path2D(PLANE_PATH));
    g.restore();
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const font = (px: number) => (g.font = `600 ${px}px ui-sans-serif, system-ui, "Helvetica Neue", Arial, sans-serif`);
    font(44);
    g.fillText("Welcome to Brisbane", sx + sh + (sw - sh) / 2, sy + sh / 2 + 2);

    panes(CLERESTORY, 9, 1, [6, 8], C.white, DAY, 1, ["#ffdca6", "#ffd395"]);
    panes(BASE, 4, 1, [5, 6], C.white, DAY, 0.8, ["#f3bf7a", "#ffd395"]);
    panes(STAIR, 1, 9, [6, 6], C.white, DAY, 0.75, ["#ffd395", "#f0b870"]);
    // The tower's cab is kept dim, so they can see out: only the desks' lamps and screens.
    panes(CAB, 20, 1, [5, 8], C.dark, ["#86adc2", "#7aa2b8", "#92b7ca"], 1, ["#5d4527", "#6a4e2b", "#523d24"]);
    if (night) for (let i = 0; i < 20; i++) fill(i % 3 ? "#d99a4e" : "#86d8ea", CAB[0] + (i + 0.25) * 26, CAB[1] + 68, 13, 14);

    // The bags' door: a shutter, left part of the way up.
    const shutter = metres(BAG_DOOR, 3.2);
    if (!night) {
        shutter(C.steel, 0, 0, 3.2, 2.8);
        for (let y = 1; y < 2.8; y += 0.2) shutter("#84909d", 0, y, 3.2, 0.05);
    }
    shutter(night ? "#f0b870" : "#222c38", 0, 0, 3.2, 0.95);
    for (const [x, w, h] of [[0.3, 0.9, 0.5], [1.35, 0.6, 0.72], [2.2, 0.8, 0.42]]) shutter(night ? "#5a3a18" : "#3a4654", x, 0, w, h);

    fill(night ? "#fff1cf" : "#e8ecee", ...LAMP);
    fill(night ? "#ff4a35" : "#b0382c", ...BEACON);
    // What the hall's windows throw on the paving; its top edge is the wall's side.
    if (night) {
        const light = g.createLinearGradient(0, SPILL[1], 0, SPILL[1] + SPILL[3]);
        light.addColorStop(0, "rgba(255,196,120,0.55)");
        light.addColorStop(1, "rgba(255,196,120,0.05)");
        fill(light, ...SPILL);
    } else fill(PAVED, SPILL[0] - 5, SPILL[1] - 5, SPILL[2] + 10, SPILL[3] + 10);

    // The yard: a bay for each vehicle, open at the end they come in by, its name on the ground, and a red line the
    // vehicles stay behind while the plane moves.
    const [yx, yy, yw, yh] = YARD_FLOOR;
    const k = yw / (YARD.x1 - YARD.x0);
    if (night) {
        // The floodlight's pool, gone before the paint ends.
        const at = [yx + yw - 2.6 * k, yy + (FLOODLIGHT.z - YARD.z0) * k] as const;
        const light = g.createRadialGradient(...at, 0, ...at, 6.6 * k);
        for (const [stop, alpha] of [[0, 0.62], [0.35, 0.4], [1, 0]]) light.addColorStop(stop, `rgba(255,206,140,${alpha})`);
        fill(light, ...YARD_FLOOR);
    } else {
        // A little over its edges, so that no other colour bleeds in from far away.
        fill(CONCRETE, yx - 8, yy - 8, yw + 16, yh + 16);
        const on = (color: string, x0: number, x1: number, z0: number, z1: number) => fill(color, yx + (x0 - YARD.x0) * k, yy + (z0 - YARD.z0) * k, (x1 - x0) * k, (z1 - z0) * k);
        const line = "#f0f1ee";
        const red = "#c2453a";
        let before = NaN;
        for (const [i, [name, nose]] of BAYS.entries()) {
            const [x0, z0, z1] = [HOME_AT[name][0] - nose, ROWS[i], ROWS[i + 1]];
            on(line, Math.min(x0, before || x0), 46.6, z0 - 0.06, z0 + 0.06);
            on(line, x0 - 0.06, x0 + 0.06, z0, z1);
            on(red, x0 - 0.62, x0 - 0.48, z0 - 0.06, z1 + 0.06);
            if (before) on(red, Math.min(x0, before) - 0.62, Math.max(x0, before) - 0.48, z0 - 0.07, z0 + 0.07);
            before = x0;
        }
        on(line, before, 46.6, ROWS[BAYS.length] - 0.06, ROWS[BAYS.length] + 0.06);
        g.fillStyle = line;
        font(30);
        for (const [i, [name, nose, label]] of BAYS.entries()) g.fillText(label, yx + ((HOME_AT[name][0] - nose + 46.6) / 2 - YARD.x0) * k, yy + ((ROWS[i] + ROWS[i + 1]) / 2 - YARD.z0) * k);
        // The tug's bay is a long one, for its towbar.
        const [tx, ty, tw, th] = TUG_FLOOR;
        fill(CONCRETE, tx - 6, ty - 6, tw + 12, th + 12);
        for (const [x, y, w, h] of [[2, 0, 4, th], [tw - 6, 0, 4, th], [2, th - 4, tw - 4, 4]]) fill(line, tx + x, ty + y, w, h);
        g.fillStyle = line;
        font(26);
        g.fillText("TUG", tx + tw / 2, ty + th - 26);
    }
    return texture();
}

/** The yard's bays from north to south: who waits there, how far the line is ahead of its middle, and what is painted on the ground. */
const BAYS: [keyof typeof HOME_AT, number, string][] = [
    ["rearStairs", 2.75, "STAIRS"],
    ["fuel", 3.65, "FUEL"],
    ["tractor", 1.65, "BAGS"],
    ["loader", 3.25, "BELT"],
    ["frontStairs", 2.75, "STAIRS"],
];
/** The lines between them (z). */
const ROWS = [107.4, 109.33, 112.27, 114.8, 118, 120.8];

/* ---------------------------------------------------------------- shapes */

type At = [x: number, y: number, z: number];
const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => paint(new BoxGeometry(w, h, d).translate(x, y, z), color);
const tube = (r0: number, r1: number, h: number, x: number, y: number, z: number, color: string, sides = 10) => paint(new CylinderGeometry(r1, r0, h, sides).translate(x, y + h / 2, z), color);
/** A square bar from a to b. */
function bar(a: At, b: At, t: number, color: string): BufferGeometry {
    const [from, to] = [new Vector3(...a), new Vector3(...b)];
    const d = to.clone().sub(from);
    const g = new BoxGeometry(t, t, d.length()).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), d.normalize()));
    const m = from.add(to).multiplyScalar(0.5);
    return paint(g.translate(m.x, m.y, m.z), color);
}

const CORNERS: [u: number, v: number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Four corners, anticlockwise from the bottom left as you face them, wearing a region of the picture, or the part of it between `uv` (0–1, from its bottom left). */
function quad(corners: At[], [rx, ry, rw, rh]: Region, uv = CORNERS): BufferGeometry {
    const [position, map]: number[][] = [[], []];
    for (const i of [0, 1, 2, 0, 2, 3]) {
        position.push(...corners[i]);
        map.push((rx + uv[i][0] * rw) / WIDE, 1 - (ry + (1 - uv[i][1]) * rh) / TALL);
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geo.setAttribute("uv", new BufferAttribute(new Float32Array(map), 2));
    geo.computeVertexNormals();
    return geo;
}
/** A patch on the ground, its picture the right way up from the south. */
const floor = ({ x0, x1, z0, z1 }: typeof YARD, y: number, region: Region) => quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], region);

type Parts = { lit: BufferGeometry[]; painted: BufferGeometry[] };

/* ---------------------------------------------------------------- the terminal */

/** Where a shell begins, and the height of its top `k` of the way along it (0–1). */
const shellX = (i: number, k = 0) => WEST - 1 + i * SHELL.w + k * (SHELL.w + SHELL.over);
const shellTop = (k: number) => SHELL.low + (SHELL.high - SHELL.low) * Math.sin((k * Math.PI) / 2);

/** A slice of a shell, `deep` metres along z from z0, a little thicker than the shell itself for its edges. */
function shell(i: number, z0: number, deep: number, color: string, more = 0): BufferGeometry {
    const steps = Array.from({ length: SHELL.n + 1 }, (_, j) => j / SHELL.n);
    const at = (k: number, y: number) => new Vector2(shellX(i, k), shellTop(k) + y);
    const outline = new Shape([...steps.map((k) => at(k, more)), ...steps.reverse().map((k) => at(k, -SHELL.thick - more))]);
    return paint(new ExtrudeGeometry(outline, { depth: deep, bevelEnabled: false }).translate(0, 0, z0), color);
}

function terminal({ lit, painted }: Parts) {
    painted.push(box(TERMINAL.w + 0.2, 0.12, TERMINAL.d + 0.2, TERMINAL.x, 0.06, TERMINAL.z, C.steel));
    for (let i = 0; i < SHELL.count; i++) {
        const next = shellX(i + 1);
        painted.push(shell(i, NORTH - 1, TERMINAL.d + 2, C.white), shell(i, NORTH - 1.06, 0.12, C.blue, 0.05), shell(i, SOUTH + 0.94, 0.12, C.blue, 0.05));
        // The hall's south and north walls, up to the curve of the shell.
        const xs = Array.from({ length: SHELL.n + 1 }, (_, j) => Math.min(next, Math.max(WEST, shellX(i, j / SHELL.n))));
        const top = (x: number) => shellTop((x - shellX(i)) / (SHELL.w + SHELL.over)) - SHELL.thick + 0.08;
        for (let j = 0; j < SHELL.n; j++) {
            const [a, b] = [xs[j], xs[j + 1]];
            if (b <= a) continue;
            const uv = (from: number, to: number, u: (x: number) => number): [number, number][] => [[u(from), 0], [u(to), 0], [u(to), top(to) / WALL.h], [u(from), top(from) / WALL.h]];
            lit.push(
                quad([[a, 0, SOUTH], [b, 0, SOUTH], [b, top(b), SOUTH], [a, top(a), SOUTH]], SOUTH_WALL, uv(a, b, (x) => (x - WEST) / WALL.w)),
                quad([[b, 0, NORTH], [a, 0, NORTH], [a, top(a), NORTH], [b, top(b), NORTH]], NORTH_WALL, uv(b, a, (x) => (HALL - x) / WALL.w)),
            );
        }
        // The strip of glass where it rises over the next one.
        lit.push(quad([[next, SHELL.low - 0.1, SOUTH], [next, SHELL.low - 0.1, NORTH], [next, SHELL.high - 0.1, NORTH], [next, SHELL.high - 0.1, SOUTH]], CLERESTORY));
        // Columns, with a strut out to the eaves.
        const x = i ? shellX(i) : WEST + 0.12;
        for (const [z, out] of [[SOUTH, 1], [NORTH, -1]]) painted.push(box(0.24, 4.6, 0.3, x, 2.3, z, C.white), bar([x, 3.5, z + out * 0.1], [x, 4.62, z + out * 0.85], 0.12, C.steel));
    }
    lit.push(quad([[WEST, 0, NORTH], [WEST, 0, SOUTH], [WEST, WALL.west, SOUTH], [WEST, WALL.west, NORTH]], WEST_WALL));
    painted.push(box(0.2, 4.75, TERMINAL.d - 0.04, HALL - 0.1, 4.75 / 2, TERMINAL.z, C.wall));
    // A canopy over each door, the sign standing on its edge. The west one is short: from where Steven starts, right
    // beside it, a deeper one hid the city.
    const [half, y0, y1] = [2.3, 2.8, 3.42];
    const x = GATE.x + 0.45;
    painted.push(
        box(2 * half + 0.3, 0.14, 0.95, x, 2.72, SOUTH + 0.47, C.blue),
        box(2 * half + 0.1, y1 - y0 + 0.08, 0.1, x, (y0 + y1) / 2, SOUTH + 0.84, C.dark),
        box(0.7, 0.14, 2 * half + 0.3, WEST - 0.35, 2.72, TERMINAL.z, C.blue),
        box(0.1, y1 - y0 + 0.08, 2 * half + 0.1, WEST - 0.56, (y0 + y1) / 2, TERMINAL.z, C.dark),
    );
    for (const side of [-1.8, 1.8]) painted.push(bar([WEST - 0.54, 3.3, TERMINAL.z + side], [WEST, 4.1, TERMINAL.z + side], 0.07, C.steel));
    const [zs, xw] = [SOUTH + 0.9, WEST - 0.62];
    lit.push(
        quad([[x - half, y0, zs], [x + half, y0, zs], [x + half, y1, zs], [x - half, y1, zs]], SIGN),
        quad([[xw, y0, TERMINAL.z - half], [xw, y0, TERMINAL.z + half], [xw, y1, TERMINAL.z + half], [xw, y1, TERMINAL.z - half]], SIGN),
        // Light on the paving outside its windows.
        floor({ x0: WEST, x1: HALL, z0: SOUTH, z1: SOUTH + 1.4 }, 0.055, SPILL),
        quad([[WEST - 1.9, 0.055, NORTH], [WEST - 1.9, 0.055, SOUTH], [WEST, 0.055, SOUTH], [WEST, 0.055, NORTH]], SPILL),
    );
    // Trolleys, pushed into each other by the door.
    for (let i = 0; i < 4; i++) {
        const [tx, tz] = [WEST - 0.55, NORTH + 0.25 + i * 0.32];
        painted.push(box(0.56, 0.06, 0.8, tx, 0.24, tz, C.steel), box(0.56, 0.3, 0.05, tx, 0.95, tz - 0.38, C.blue));
        for (const dx of [-0.27, 0.27]) painted.push(bar([tx + dx, 0.2, tz - 0.3], [tx + dx, 1.05, tz - 0.42], 0.05, C.steel));
    }
}

/** The low wing at the east end, where the bags come in: panelled walls, a shutter, and the machinery on its roof. */
function wing({ lit, painted }: Parts) {
    const [w, d, x] = [EAST - HALL, TERMINAL.d - 0.5, (HALL + EAST) / 2];
    const south = TERMINAL.z + d / 2;
    painted.push(box(w, WING_H, d, x, WING_H / 2, TERMINAL.z, C.wall), box(w + 0.16, 0.3, d + 0.16, x, WING_H + 0.05, TERMINAL.z, C.blue), box(w - 0.3, 0.04, d - 0.3, x, WING_H + 0.21, TERMINAL.z, C.roof));
    for (let z = TERMINAL.z - d / 2 + 0.6; z < south; z += 0.72) painted.push(box(0.06, WING_H - 0.1, 0.07, EAST, WING_H / 2, z, C.seam));
    const door = x - 0.2;
    lit.push(quad([[door - 1.6, 0.1, south + 0.03], [door + 1.6, 0.1, south + 0.03], [door + 1.6, 2.9, south + 0.03], [door - 1.6, 2.9, south + 0.03]], BAG_DOOR));
    painted.push(box(0.16, 2.95, 0.14, door - 1.66, 1.47, south, C.dark), box(0.16, 2.95, 0.14, door + 1.66, 1.47, south, C.dark), box(3.48, 0.16, 0.14, door, 2.96, south, C.dark));
    lamp({ lit, painted }, door, 3.35, south);
    // Posts in yellow, so that nobody drives into the corners; a door and a grille on the east side.
    for (const dx of [-1.9, 1.9]) painted.push(tube(0.09, 0.09, 0.8, door + dx, 0, south + 0.25, C.yellow, 8));
    painted.push(box(0.08, 2.1, 1, EAST + 0.02, 1.15, TERMINAL.z + 1.8, C.dark), box(0.1, 1.3, 2, EAST + 0.02, 2.4, TERMINAL.z - 1.2, C.steel));
    for (const [z, l] of [[TERMINAL.z - 1.7, 1.9], [TERMINAL.z + 0.9, 1.5]]) {
        painted.push(box(1.7, 0.8, l, x + 0.3, WING_H + 0.6, z, C.white), box(1.74, 0.24, l + 0.04, x + 0.3, WING_H + 0.5, z, C.steel), tube(0.48, 0.48, 0.1, x + 0.3, WING_H + 1, z, C.dark, 12));
    }
}

/** A small lamp on a wall that faces south. */
function lamp({ lit, painted }: Parts, x: number, y: number, z: number) {
    painted.push(box(0.6, 0.16, 0.26, x, y, z + 0.1, C.dark));
    lit.push(quad([[x - 0.26, y - 0.09, z + 0.02], [x + 0.26, y - 0.09, z + 0.02], [x + 0.26, y - 0.085, z + 0.22], [x - 0.26, y - 0.085, z + 0.22]], LAMP));
}

/* ---------------------------------------------------------------- the control tower */

/** Built round x = z = 0. Its shaft flares into a gallery with a rail, under a cab of glass that leans out, so that nothing is mirrored in it. */
function tower({ lit, painted }: Parts) {
    const [half, base] = [TOWER.w / 2, 2.7];
    painted.push(box(5.4, 0.1, 5.4, 0, 0.03, 0, PAVED), box(2 * half, base, 2 * half, 0, base / 2, 0, C.concrete), box(2 * half + 0.2, 0.26, 2 * half + 0.2, 0, base, 0, C.blue));
    const e = half + 0.02;
    lit.push(
        quad([[-1.6, 0.9, e], [1.6, 0.9, e], [1.6, 2.2, e], [-1.6, 2.2, e]], BASE),
        quad([[e, 0.9, 0.6], [e, 0.9, -1.6], [e, 2.2, -1.6], [e, 2.2, 0.6]], BASE),
    );
    painted.push(box(0.1, 2, 0.9, half, 1.05, 1.25, C.dark));
    painted.push(paint(new LatheGeometry([[1.3, base], [1.08, 5], [1, 8.4], [1.25, 9.5], [2, 10.45], [2.1, 10.5]].map(([r, y]) => new Vector2(r, y)), 16), C.concrete));
    // Its stairs: a strip of windows towards the runway, and one towards the beach.
    for (const turn of [Math.PI / 4, (3 * Math.PI) / 4]) {
        const strip = (g: BufferGeometry) => g.rotateY(turn);
        painted.push(strip(box(0.72, 6, 0.6, 0, 6, 0.95, C.white)));
        lit.push(strip(quad([[-0.27, 3.2, 1.26], [0.27, 3.2, 1.26], [0.27, 8.8, 1.26], [-0.27, 8.8, 1.26]], STAIR)));
    }
    // The gallery and its rail.
    const n = 10;
    const ring = (r: number, y: number, i: number): At => [Math.cos((i / n) * 2 * Math.PI) * r, y, Math.sin((i / n) * 2 * Math.PI) * r];
    painted.push(tube(2.62, 2.62, 0.22, 0, 10.5, 0, C.blue, 20), tube(2.62, 2.62, 0.04, 0, 10.72, 0, C.roof, 20));
    for (let i = 0; i < n; i++) {
        const [a, b] = [ring(2.52, 11.6, i), ring(2.52, 11.6, i + 1)];
        painted.push(bar(a, b, 0.05, C.white), bar([a[0], 10.7, a[2]], a, 0.05, C.white));
        // Seen from outside, the next point round is on the left.
        lit.push(quad([ring(1.85, 10.75, i + 1), ring(1.85, 10.75, i), ring(2.3, 12.75, i), ring(2.3, 12.75, i + 1)], CAB, CORNERS.map(([u, v]) => [((i % 5) + u) / 5, v])));
    }
    painted.push(tube(2.66, 2.7, 0.26, 0, 12.72, 0, C.white, 20), tube(2.4, 0.9, 0.42, 0, 12.98, 0, C.steel, 20));
    // On the roof: a radar bar, two aerials, and a red light at the top of the mast.
    painted.push(tube(0.09, 0.07, 1.9, 0, 13.4, 0, C.white, 8), box(1.9, 0.3, 0.14, 0, 14.2, 0.12, C.orange), box(0.3, 0.2, 0.3, 0, 14, 0.05, C.dark));
    for (const [x, h] of [[-0.75, 1.5], [0.8, 1.1]]) painted.push(tube(0.025, 0.02, h, x, 13.2, -0.4, C.dark, 5));
    const b = 0.11;
    for (let i = 0; i < 4; i++) lit.push(quad([[-b, 15.28, b], [b, 15.28, b], [b, 15.5, b], [-b, 15.5, b]], BEACON).rotateY((i * Math.PI) / 2));
    lit.push(quad([[-b, 15.5, b], [b, 15.5, b], [b, 15.5, -b], [-b, 15.5, -b]], BEACON));
}

/* ---------------------------------------------------------------- the yard */

function yard({ lit, painted }: Parts) {
    lit.push(floor(YARD, 0.07, YARD_FLOOR), floor(TUG_BAY, 0.07, TUG_FLOOR));
    // The floodlight, on the grass at the island's edge: three heads turned down towards the bays.
    const { x, z, h } = FLOODLIGHT;
    painted.push(box(0.7, 0.3, 0.7, x, 0.15, z, C.steel), tube(0.14, 0.09, h - 0.2, x, 0.2, z, C.steel, 8), box(0.14, 0.14, 2.3, x - 0.1, h - 0.15, z, C.steel));
    for (const dz of [-0.85, 0, 0.85]) {
        const head = (g: BufferGeometry) => g.rotateZ(-0.6).translate(x - 0.35, h - 0.1, z + dz);
        painted.push(head(box(0.5, 0.2, 0.6, 0, 0, 0, C.dark)));
        lit.push(head(quad([[-0.22, -0.11, -0.26], [0.22, -0.11, -0.26], [0.22, -0.11, 0.26], [-0.22, -0.11, 0.26]], LAMP)));
    }
    // The store: two chargers, a rack of chocks, and cones.
    const s = YARD_STORE;
    painted.push(box(s.w, 0.1, s.d, s.x, 0.03, s.z, PAVED));
    for (const dz of [-1.35, -0.55]) painted.push(box(0.5, 1.4, 0.6, s.x + 0.1, 0.75, s.z + dz, C.white), box(0.04, 0.5, 0.44, s.x - 0.16, 1.1, s.z + dz, "#3f8f6b"));
    painted.push(box(0.5, 0.08, 1, s.x + 0.1, 0.55, s.z + 0.5, C.steel), box(0.5, 0.45, 0.08, s.x + 0.1, 0.3, s.z + 0.05, C.steel), box(0.5, 0.45, 0.08, s.x + 0.1, 0.3, s.z + 0.95, C.steel));
    for (const dz of [0.2, 0.5, 0.8]) painted.push(box(0.36, 0.16, 0.2, s.x + 0.1, 0.67, s.z + dz, C.yellow));
    for (const [dx, dz] of [[-0.2, 1.4], [0.25, 1.35]]) painted.push(box(0.36, 0.04, 0.36, s.x + dx, 0.1, s.z + dz, C.orange), paint(new ConeGeometry(0.14, 0.55, 8).translate(s.x + dx, 0.38, s.z + dz), C.orange), tube(0.1, 0.075, 0.12, s.x + dx, 0.34, s.z + dz, C.white, 8));
}

function build(): { lit: BufferGeometry; painted: BufferGeometry } {
    const [parts, up]: Parts[] = [{ lit: [], painted: [] }, { lit: [], painted: [] }];
    terminal(parts);
    wing(parts);
    yard(parts);
    tower(up);
    for (const kind of ["lit", "painted"] as const) parts[kind].push(mergeParts(up[kind]).translate(TOWER.x, 0, TOWER.z));
    return { lit: mergeParts(parts.lit), painted: mergeParts(parts.painted) };
}

export default function Airport({ night, still }: { night: boolean; still: boolean }) {
    const { lit, painted } = useMemo(() => build(), []);
    const glass = useMemo(() => nightGlass(facades), []);
    const plain = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    const ref = useNightGlow(night, still);
    return (
        <>
            <mesh ref={ref} geometry={lit} material={glass} raycast={() => null} />
            <mesh geometry={painted} material={plain} raycast={() => null} />
        </>
    );
}
