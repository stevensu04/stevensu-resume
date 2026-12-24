"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
    BoxGeometry,
    CanvasTexture,
    CatmullRomCurve3,
    CircleGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    IcosahedronGeometry,
    LatheGeometry,
    MeshBasicMaterial,
    MeshLambertMaterial,
    PlaneGeometry,
    Shape,
    SphereGeometry,
    SRGBColorSpace,
    Vector2,
    Vector3,
    type BufferGeometry,
    type Group,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAWN_Y, LOOKOUT, PARK, PARK_STOPS, PAVILION, PICNIC, POND, TRAIL, TRAIL_Y } from "../park";
import { atNight, mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * 7 · Journey park, JourneyMate's stop (WORLD.md §3, §4). It was the prototype park, with a model on a
 * plinth, until 25 Dec 2026. JourneyMate plans trips and is still an interactive prototype, so it gets
 * no building: the park itself is a trip, and there is nothing here with a door to be open or shut.
 *
 * What the park says, all of it from the app:
 * - **The trail is the plan.** It starts at the pavilion and passes three stops, each under a map pin: a
 *   sight (a frame to look through), somewhere green (the pond) and somewhere to eat (the picnic table).
 * - **Stops are ticked off.** Each has the app's tick box on the ground. A suitcase, the trip page's own
 *   icon, goes round the trail, and a box is ticked when it leaves for the next.
 * - **The pavilion is the rain plan:** every day JourneyMate plans has somewhere dry in it.
 * - The colours are the app's: paper, ink navy and one terracotta accent.
 *
 * What it leaves out: no place names, times or prices, so nothing reads as a real plan (§4 rule 3).
 *
 * Draw calls: two. One for everything drawn or written (one canvas), one for the suitcase. The rest
 * joins the block's static mesh (batch.ts).
 */

/** The app's own colours (its styles.css and icon), then what a park needs besides. */
const C = {
    paper: "#f9f4ec",
    warm: "#f2eade",
    rule: "#d7d0c6",
    ink: "#14202d",
    accent: "#a8471b",
    peach: "#f2bf96",
    lawn: "#5fae6e",
    water: "#7cc4e4",
    lily: "#3f8f5a",
    reed: "#4c8a4a",
    stone: "#b7b3aa",
    wood: "#b9825a",
    light: "#fff1cf",
};

const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    paint(new BoxGeometry(w, h, d).translate(x, y, z), color);
/** A flat piece lying on the ground, turned `angle` about its middle. */
const tile = (w: number, d: number, x: number, y: number, z: number, angle: number, color: string) =>
    paint(new PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(angle).translate(x, y, z), color);

/* ---------------------------------------------------------------- the trail */

/** The same curve Ground.tsx draws. */
const CURVE = new CatmullRomCurve3(TRAIL.map(([x, z]) => new Vector3(x, 0, z)), false, "centripetal");
/** How far along the trail (0 to 1) the point nearest (x, z) is. */
function alongTrail([x, z]: readonly [number, number]): number {
    const n = 400;
    let best = 0;
    let bestD = Infinity;
    CURVE.getSpacedPoints(n).forEach((p, i) => {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestD) [best, bestD] = [i / n, d];
    });
    return best;
}
const STOP_U = PARK_STOPS.map((s) => alongTrail(s.at));
const START_U = alongTrail([PAVILION.x, PAVILION.z]);

/** The tick boxes' size, metres. */
const TICK = 1.5;

/** A dashed terracotta line down the middle, as a route is drawn on a map. It breaks at each tick box. */
function route(): BufferGeometry[] {
    const out: BufferGeometry[] = [];
    const length = CURVE.getLength();
    const step = 1.05;
    for (let s = 0.6; s < length - 0.4; s += step) {
        const u = s / length;
        if (STOP_U.some((stop) => Math.abs(stop - u) * length < TICK / 2 + 0.4)) continue;
        const p = CURVE.getPointAt(u);
        // Not past the lawn's edge: outside the zone it would keep its colour while the park is still grey.
        if (Math.abs(p.z - PARK.z) > PARK.d / 2 - 0.3) continue;
        const t = CURVE.getTangentAt(u);
        out.push(tile(0.6, 0.17, p.x, TRAIL_Y + 0.025, p.z, Math.atan2(-t.z, t.x), C.accent));
    }
    return out;
}

/* ---------------------------------------------------------------- what stands in the park */

/** The lawn, mown shorter and greener than the grass round it, with round corners. */
function lawn(): BufferGeometry {
    const [x, y, r] = [PARK.w / 2, PARK.d / 2, 1.6];
    const s = new Shape();
    s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
    return paint(new ExtrudeGeometry(s, { depth: LAWN_Y, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(PARK.x, 0, PARK.z), C.lawn);
}

/** The band under the pavilion's roof, where the name goes. */
const FASCIA = { y: 3, h: 0.8 };
function pavilion(): BufferGeometry[] {
    const { x, z, w, d } = PAVILION;
    const eaves = FASCIA.y + FASCIA.h / 2;
    // The roof's gable faces the camera and stops flush with the front, so from above it never hides the name.
    const gable = new Shape();
    gable.moveTo(-w / 2 - 0.4, 0).lineTo(w / 2 + 0.4, 0).lineTo(0, 1.5);
    const depth = d + 0.1;
    const out = [
        box(w, 0.06, d, x, LAWN_Y + 0.02, z, C.warm),
        box(w + 0.1, FASCIA.h, d + 0.1, x, FASCIA.y, z, C.ink),
        paint(new ExtrudeGeometry(gable, { depth, bevelEnabled: false }).translate(x, eaves, z - depth / 2), C.accent),
        box(0.22, 0.14, depth + 0.06, x, eaves + 1.47, z, C.paper),
        atNight(box(w - 1.4, 0.04, d - 1.4, x, FASCIA.y - FASCIA.h / 2 - 0.02, z, C.light), 1),
    ];
    for (const sx of [-1, 1]) {
        const px = x + sx * (w / 2 - 0.2);
        for (const sz of [-1, 1]) out.push(box(0.24, FASCIA.y, 0.24, px, FASCIA.y / 2, z + sz * (d / 2 - 0.2), C.paper));
        out.push(box(0.5, 0.08, d - 1, px - sx * 0.12, 0.5, z, C.wood));
        for (const sz of [-1, 1]) out.push(box(0.4, 0.42, 0.1, px - sx * 0.12, 0.25, z + sz * (d / 2 - 0.9), C.ink));
    }
    return out;
}

/** A map pin standing on its point: a ball whose sides run straight down to the tip, with a pale dot front and back, tipped up towards the camera. */
const PIN = { y: 1.95, r: 0.74 };
function pin([x, z]: readonly [number, number]): BufferGeometry[] {
    const { y, r } = PIN;
    // From the tip to where a straight side touches the ball, then round the ball to the top.
    const touch = -Math.asin(r / y);
    const outline = [new Vector2(0, 0)];
    for (let i = 0; i <= 4; i++) {
        const a = touch + ((Math.PI / 2 - touch) * i) / 4;
        outline.push(new Vector2(Math.max(r * Math.cos(a), 0), y + r * Math.sin(a)));
    }
    return [
        atNight(paint(new LatheGeometry(outline, 12).translate(x, 0, z), C.accent), 0.75),
        ...[1.2, -1.2].map((turn) => atNight(paint(new SphereGeometry(r + 0.03, 10, 2, 0, Math.PI * 2, 0, 0.5).rotateX(turn).translate(x, y, z), C.paper), 1)),
    ];
}

/** The sight: a deck, an empty frame to look through, and a coin telescope beside it. */
function lookout(): BufferGeometry[] {
    const { x, z, w, d } = LOOKOUT;
    const back = z - 0.45;
    const frame = { w: 3.2, h: 2.2, y: 1.95, bar: 0.24 };
    const out = [box(w, 0.12, d, x, 0.09, z, C.wood)];
    for (const side of [-1, 1]) {
        out.push(box(frame.bar, frame.h, 0.2, x + side * (frame.w / 2 - frame.bar / 2), frame.y, back, C.paper));
        out.push(box(frame.w - frame.bar * 2, frame.bar, 0.2, x, frame.y + side * (frame.h / 2 - frame.bar / 2), back, C.paper));
        out.push(box(0.16, 0.8, 0.16, x + side * 1.1, 0.5, back, C.ink));
    }
    const tx = x - w / 2 + 0.3;
    out.push(box(0.12, 1.1, 0.12, tx, 0.65, z + 0.3, C.ink));
    out.push(paint(new CylinderGeometry(0.17, 0.12, 0.62, 8).rotateX(-Math.PI / 2 + 0.15).translate(tx, 1.3, z + 0.25), C.accent));
    return out;
}

/** Somewhere green: a pond with a stone edge, lily pads and reeds. */
function pond(): BufferGeometry[] {
    const { x, z, rx, rz } = POND;
    const oval = (grow: number, y: number, color: string) =>
        paint(new CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(rx + grow, 1, rz + grow).translate(x, y, z), color);
    const out = [oval(0.24, LAWN_Y + 0.03, C.stone), atNight(oval(0, LAWN_Y + 0.06, C.water), 0.35)];
    for (const [dx, dz, r] of [[-1.3, 0.3, 0.34], [-0.7, -0.35, 0.26], [1.1, 0.45, 0.32], [1.45, -0.25, 0.22]])
        out.push(paint(new CircleGeometry(r, 7).rotateX(-Math.PI / 2).translate(x + dx, LAWN_Y + 0.09, z + dz), C.lily));
    out.push(paint(new ConeGeometry(0.13, 0.2, 5).translate(x - 1.3, LAWN_Y + 0.19, z + 0.3), C.peach), paint(new ConeGeometry(0.12, 0.18, 5).translate(x + 1.1, LAWN_Y + 0.18, z + 0.45), C.paper));
    // Reeds at the back, where they hide nothing.
    for (const [dx, h] of [[-1.5, 0.9], [-1.28, 1.2], [-1.05, 0.8], [0.6, 0.85], [0.82, 1.15]])
        out.push(box(0.07, h, 0.07, x + dx, h / 2, z - rz * Math.sqrt(1 - (dx / rx) ** 2) - 0.02, C.reed));
    for (const [dx, dz, r] of [[-2.55, 0.75, 0.36], [2.05, 1.1, 0.3], [2.35, -0.95, 0.4]]) out.push(paint(new IcosahedronGeometry(r, 0).scale(1, 0.7, 1).translate(x + dx, 0.14, z + dz), C.stone));
    return out;
}

/** Somewhere to eat: a picnic table laid for two, under a terracotta and paper parasol. */
function picnic(): BufferGeometry[] {
    const { x, z } = PICNIC;
    const out = [
        box(1.9, 0.09, 0.85, x, 0.8, z, C.wood),
        box(0.09, 2.7, 0.09, x, 1.35, z, C.ink),
        ...[-0.7, 0.7].map((dz) => box(1.9, 0.08, 0.34, x, 0.48, z + dz, C.wood)),
        ...[-0.7, 0.7].map((dx) => box(0.1, 0.44, 1.5, x + dx, 0.25, z, C.ink)),
        ...[-0.7, 0.7].map((dx) => box(0.09, 0.4, 0.5, x + dx, 0.6, z, C.ink)),
        ...[-0.55, 0.55].map((dx) => paint(new CircleGeometry(0.19, 10).rotateX(-Math.PI / 2).translate(x + dx, 0.87, z), C.paper)),
        ...[-0.55, 0.55].map((dx) => box(0.18, 0.1, 0.14, x + dx, 0.92, z, C.accent)),
    ];
    // Eight panels, the two colours in turn.
    const canopy = paint(new ConeGeometry(1.6, 0.65, 8, 1, true).translate(x, 2.72, z), C.accent);
    const colour = canopy.attributes.color;
    const pale = new Color(C.paper);
    const perPanel = colour.count / 8;
    for (let i = 0; i < colour.count; i++) if (Math.floor(i / perPanel) % 2) colour.setXYZ(i, pale.r, pale.g, pale.b);
    out.push(canopy, paint(new CircleGeometry(1.6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(x, 2.4, z), C.warm));
    return out;
}

/* ---------------------------------------------------------------- the suitcase, and the trip it makes */

function suitcase(): BufferGeometry[] {
    const [w, h, d] = [1.35, 1, 0.52];
    const y = 0.13 + h / 2;
    return [
        box(w, h, d, 0, y, 0, C.accent),
        // The edge where it opens, then two straps with their buckles.
        box(w + 0.08, h + 0.08, 0.07, 0, y, 0, C.peach),
        ...[-0.38, 0.38].map((dx) => box(0.16, h + 0.16, d + 0.12, dx, y, 0, C.ink)),
        ...[-0.38, 0.38].map((dx) => box(0.22, 0.14, d + 0.2, dx, y + 0.14, 0, C.peach)),
        // A luggage label on both faces.
        box(0.4, 0.26, d + 0.08, 0, y - 0.1, 0, C.paper),
        ...[-0.2, 0.2].map((dx) => box(0.07, 0.2, 0.1, dx, y + h / 2 + 0.1, 0, C.ink)),
        box(0.47, 0.09, 0.12, 0, y + h / 2 + 0.24, 0, C.ink),
        ...[-0.5, 0.5].map((dx) => box(0.14, 0.14, 0.42, dx, 0.07, 0, C.ink)),
    ];
}

/** Seconds from one stop to the next, at each stop, and at the end before the next trip. */
const MOVE = 4;
const WAIT = 2.4;
const REST = 2.5;
const LEGS = [START_U, ...STOP_U, 1];
const TRIP = MOVE * (LEGS.length - 1) + WAIT * STOP_U.length + REST;

/** Where the suitcase is `t` seconds in, how large (it packs away at the end), and how many stops are ticked. */
function tripAt(t: number): { u: number; size: number; done: number } {
    let left = t;
    for (let leg = 0; leg < LEGS.length - 1; leg++) {
        if (left < MOVE) {
            const k = left / MOVE;
            const eased = k * k * (3 - 2 * k);
            const fadeIn = leg === 0 ? Math.min(left / 0.4, 1) : 1;
            const fadeOut = leg === LEGS.length - 2 ? Math.min((MOVE - left) / 0.8, 1) : 1;
            return { u: LEGS[leg] + (LEGS[leg + 1] - LEGS[leg]) * eased, size: Math.min(fadeIn, fadeOut), done: leg };
        }
        left -= MOVE;
        if (leg < STOP_U.length) {
            if (left < WAIT) return { u: LEGS[leg + 1], size: 1, done: leg };
            left -= WAIT;
        }
    }
    return { u: 1, size: 0, done: STOP_U.length };
}
/** Under reduced motion, and in the poster: at the second stop, with the first one ticked. */
const STILL = MOVE * 2 + WAIT * 1.5;

/* ---------------------------------------------------------------- what is written and drawn */

const SHEET = { w: 1024, h: 512 };
const NAME = { w: 4.3, h: 0.72, px: [0, 0, 1024, 172] };
const tickPx = (i: number) => [i * 260 + 4, 200, 240, 240] as const;
/** JourneyMate's own typeface stack. */
const SERIF = `"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "Noto Serif", Georgia, serif`;

/** The sheet's texture, and a function that ticks the first `done` stops. */
function makeSheet() {
    const canvas = document.createElement("canvas");
    canvas.width = SHEET.w;
    canvas.height = SHEET.h;
    const g = canvas.getContext("2d")!;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;

    // The wordmark as the app sets it on navy: "Mate" in the accent. Shrunk to fit, since the typeface depends on the machine.
    g.fillStyle = C.ink;
    g.fillRect(0, 0, SHEET.w, SHEET.h);
    const [, , nw, nh] = NAME.px;
    g.textBaseline = "alphabetic";
    let px = 164;
    do g.font = `${px}px ${SERIF}`;
    while (g.measureText("JourneyMate").width > nw - 90 && --px > 40);
    const first = g.measureText("Journey").width;
    const x = (nw - g.measureText("JourneyMate").width) / 2;
    g.fillStyle = C.paper;
    g.fillText("Journey", x, nh / 2 + px * 0.27);
    g.fillStyle = C.peach;
    g.fillText("Mate", x + first, nh / 2 + px * 0.27);

    const tick = (done: number) => {
        PARK_STOPS.forEach((_, i) => {
            const [bx, by, w, h] = tickPx(i);
            g.fillStyle = C.paper;
            g.fillRect(bx, by, w, h);
            g.strokeStyle = C.ink;
            g.lineWidth = 14;
            g.beginPath();
            g.roundRect(bx + 24, by + 24, w - 48, h - 48, 22);
            g.stroke();
            if (i >= done) return;
            g.strokeStyle = C.accent;
            g.lineWidth = 32;
            g.lineCap = g.lineJoin = "round";
            g.beginPath();
            g.moveTo(bx + 70, by + 126);
            g.lineTo(bx + 106, by + 164);
            g.lineTo(bx + 174, by + 80);
            g.stroke();
        });
        texture.needsUpdate = true;
    };
    tick(0);
    return { texture, tick };
}

/** A plane showing one part of the sheet. */
function piece(w: number, h: number, [px, py, pw, ph]: readonly number[]): PlaneGeometry {
    const geo = new PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (px + uv.getX(i) * pw) / SHEET.w, 1 - (py + (1 - uv.getY(i)) * ph) / SHEET.h);
    return geo;
}

function sheetPlanes(): BufferGeometry {
    const { x, z, d } = PAVILION;
    const all = [
        piece(NAME.w, NAME.h, NAME.px).translate(x, FASCIA.y, z + d / 2 + 0.08),
        piece(NAME.w, NAME.h, NAME.px).rotateY(Math.PI).translate(x, FASCIA.y, z - d / 2 - 0.08),
        // The tick boxes lie square to the island, so they read the right way up from the south.
        ...STOP_U.map((u, i) => {
            const p = CURVE.getPointAt(u);
            return piece(TICK, TICK, tickPx(i)).rotateX(-Math.PI / 2).translate(p.x, TRAIL_Y + 0.03, p.z);
        }),
    ];
    const merged = mergeGeometries(all);
    all.forEach((g) => g.dispose());
    return merged;
}

export default function JourneyPark({ still }: { still: boolean }) {
    const statics = useMemo(() => mergeParts([lawn(), ...route(), ...pavilion(), ...PARK_STOPS.flatMap((s) => pin(s.pin)), ...lookout(), ...pond(), ...picnic()]), []);
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    const planes = useMemo(() => sheetPlanes(), []);
    const sheet = useMemo(() => makeSheet(), []);
    // Unlit, so the name and the boxes read after dark.
    const sheetMaterial = useMemo(() => withWorldShader(new MeshBasicMaterial({ map: sheet.texture })), [sheet]);
    const bag = useMemo(() => mergeParts(suitcase()), []);
    const bagRef = useRef<Group>(null);
    const clock = useRef(0);
    const ticked = useRef(0);

    useFrame((_, dt) => {
        clock.current = still ? STILL : (clock.current + Math.min(dt, 0.1)) % TRIP;
        const { u, size, done } = tripAt(clock.current);
        if (done !== ticked.current) {
            ticked.current = done;
            sheet.tick(done);
        }
        const group = bagRef.current;
        if (!group) return;
        group.visible = size > 0.01;
        const p = CURVE.getPointAt(u);
        const t = CURVE.getTangentAt(u);
        group.position.set(p.x, TRAIL_Y, p.z);
        group.rotation.y = Math.atan2(-t.z, t.x);
        group.scale.setScalar(Math.max(size, 0.01));
    });

    return (
        <>
            <mesh geometry={statics} material={material} raycast={() => null} />
            <mesh geometry={planes} material={sheetMaterial} raycast={() => null} />
            <group ref={bagRef} userData={{ dynamic: true }}>
                <mesh geometry={bag} material={material} raycast={() => null} />
            </group>
        </>
    );
}
