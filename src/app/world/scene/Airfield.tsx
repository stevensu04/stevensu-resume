"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import {
    Bone,
    BoxGeometry,
    CapsuleGeometry,
    CylinderGeometry,
    DoubleSide,
    ExtrudeGeometry,
    LatheGeometry,
    Float32BufferAttribute,
    LessDepth,
    Matrix4,
    MeshBasicMaterial,
    MeshLambertMaterial,
    Quaternion,
    Shape,
    Skeleton,
    SkinnedMesh,
    SphereGeometry,
    Uint16BufferAttribute,
    Vector2,
    Vector3,
    Vector4,
    BufferGeometry,
} from "three";
import { AIR_CYCLE, AIR_PHASES, FLIGHTS, airAt, type PlanePose } from "../airport";
import { SOUTH_ISLAND, TAIPEI } from "../land";
import { BAGS, DOORS, PEOPLE, STILL_AT, turnaroundAt, type Place, type Vehicle } from "../turnaround";
import { cabinParts, eyeAt } from "./cabin";
import { LOOK } from "./look";
import type { AirApi, RideState } from "./ride";
import { mergeParts, paint } from "./shading";

/**
 * Everything that moves at the airport (WORLD2.md §14): the plane, its tug, the vehicles that look after it on
 * its stand, the bags and the passengers. airport.ts and turnaround.ts say where each thing is; this draws it.
 *
 * It costs two draw calls whatever moves: one mesh with a rigid bone per moving part, and the same mesh pressed
 * flat along the sun's direction for the shadows (the baked shadow map can't hold anything that moves).
 *
 * Every model is built with its front towards +x, its right towards +z and the ground at y = 0. No airline's
 * colours and no names (WORLD.md §4).
 */

const TYRE = "#1c1f26";
const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => paint(new BoxGeometry(w, h, d).translate(x, y, z), color);
const wheel = (x: number, z: number, r = 0.32) => paint(new CylinderGeometry(r, r, 0.24, 10).rotateX(Math.PI / 2).translate(x, r, z), TYRE);
const wheels = (xs: number[], z: number, r?: number) => xs.flatMap((x) => [wheel(x, -z, r), wheel(x, z, r)]);
const bar = (a: [number, number, number], b: [number, number, number], w: number, color: string) => {
    const [from, to] = [new Vector3(...a), new Vector3(...b)];
    const along = to.clone().sub(from);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.clone().normalize());
    const mid = from.add(to).multiplyScalar(0.5);
    return paint(new BoxGeometry(along.length(), w, w).applyQuaternion(turn).translate(mid.x, mid.y, mid.z), color);
};

/* ---------------------------------------------------------------- models */

const [TAIL_X, AFT_X, FORE_X, NOSE_X] = [-12, -7.2, 8, 10.8];
/** The fuselage's radius along its length: a tapered tail, a tube, a rounded nose. */
const hullRadius = (x: number) => {
    if (x < AFT_X) return 0.24 + 1.36 * Math.sin((Math.max(x - TAIL_X, 0) / (AFT_X - TAIL_X)) * (Math.PI / 2));
    return x < FORE_X ? 1.6 : 1.6 * Math.sqrt(Math.max(1 - ((x - FORE_X) / (NOSE_X - FORE_X)) ** 2, 0));
};
/** Its middle line's height: the tail sweeps up, the nose droops. */
const hullMiddle = (x: number) => 2.9 + (x < AFT_X ? (1.6 - hullRadius(x)) * 0.75 : x > FORE_X ? -0.3 * ((x - FORE_X) / (NOSE_X - FORE_X)) ** 2 : 0);

/**
 * A piece of the hull's skin between two points along it, from angle `a` to `b` (0 on the right, a quarter turn
 * on top, half a turn on the left), `proud` metres off the surface: the whole hull, a door, a window.
 */
function hull(x0: number, x1: number, a: number, b: number, proud: number, color: string, rings: number, sides: number): BufferGeometry {
    const profile = Array.from({ length: rings + 1 }, (_, i) => {
        // Closer together towards the nose, where it curves most.
        const x = x0 + (x1 - x0) * (rings > 8 ? Math.sin((i / rings) * (Math.PI / 2)) : i / rings);
        return new Vector2(hullRadius(x) + proud, x);
    });
    const skin = new LatheGeometry(profile, sides, -b, b - a).rotateZ(-Math.PI / 2);
    const at = skin.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + hullMiddle(at.getX(i)));
    return paint(skin, color);
}
/** A patch on its straight part, between two heights: `side` −1 is the left, 1 the right. */
function onSide(x: number, w: number, y0: number, y1: number, side: number, proud: number, color: string): BufferGeometry {
    const [a, b] = [y0, y1].map((y) => Math.asin((y - 2.9) / (1.6 + proud)));
    return side > 0 ? hull(x - w / 2, x + w / 2, a, b, proud, color, 1, 5) : hull(x - w / 2, x + w / 2, Math.PI - b, Math.PI - a, proud, color, 1, 5);
}
/** The two passenger doors and the hold's: shut, just darker than the hull, or open and black. */
const doorways = (proud: number, color: string) => [
    onSide(DOORS.front, 1, DOORS.floor, 3.95, -1, proud, color),
    onSide(DOORS.rear, 1, DOORS.floor, 3.95, -1, proud, color),
    onSide(DOORS.hold, 1.3, 1.72, 2.72, 1, proud, color),
];

/** A small twin-jet, 22 m long and 20 m across, wheels on the ground. */
function planeParts(): BufferGeometry[] {
    const [W, R, GLASS] = ["#f7f7f5", "#c8452f", "#2a3446"];
    const panel = (points: [number, number][], thick: number) => new ExtrudeGeometry(new Shape(points.map((p) => new Vector2(...p))), { depth: thick, bevelEnabled: false });
    const parts = [
        hull(TAIL_X, AFT_X, 0, 2 * Math.PI, 0, W, 5, 20),
        hull(AFT_X, FORE_X, 0, 2 * Math.PI, 0, W, 1, 20),
        hull(FORE_X, NOSE_X, 0, 2 * Math.PI, 0, W, 9, 20),
        paint(new SphereGeometry(0.24, 8, 6).translate(TAIL_X, hullMiddle(TAIL_X), 0), "#5c6470"),
        // The windscreen, wrapped round the nose, and its middle post.
        hull(9.15, 9.95, 0.42, Math.PI - 0.42, 0.015, GLASS, 3, 14),
        hull(9.1, 10, Math.PI / 2 - 0.05, Math.PI / 2 + 0.05, 0.03, W, 3, 1),
        paint(panel([[-7.4, 4.2], [-10.8, 4.2], [-11.8, 8], [-10.4, 8]], 0.35).translate(0, 0, -0.17), R),
        ...[-1, 1].flatMap((side) => Array.from({ length: 17 }, (_, i) => onSide(-4.96 + i * 0.72, 0.36, 3.14, 3.58, side, 0.015, GLASS))),
        ...doorways(0.012, "#dcdfe4"),
        paint(new CylinderGeometry(0.35, 0.35, 0.4, 10).rotateX(Math.PI / 2).translate(7.6, 0.35, 0), TYRE),
        box(0.14, 1.2, 0.14, 7.6, 1, 0, "#8f959e"),
    ];
    for (const side of [-1, 1]) {
        parts.push(
            paint(panel([[2.6, 0], [-1.6, 0], [-3.6, 9.2], [-2.1, 9.2]], 0.3).rotateX((Math.PI / 2) * side).translate(0, 2.2, side), W),
            box(1.4, 1.4, 0.16, -2.9, 2.9, side * 10.1, R),
            paint(new CylinderGeometry(0.8, 0.65, 2.6, 14).rotateZ(Math.PI / 2).translate(2, 1.35, side * 3.9), "#d5d9df"),
            paint(new CylinderGeometry(0.62, 0.62, 0.1, 14).rotateZ(Math.PI / 2).translate(3.33, 1.35, side * 3.9), "#222222"),
            paint(panel([[-8.6, 0], [-10.4, 0], [-11.2, 3.5], [-10.2, 3.5]], 0.2).rotateX((Math.PI / 2) * side).translate(0, 3.5, side * 0.5), W),
            paint(new CylinderGeometry(0.45, 0.45, 0.4, 10).rotateX(Math.PI / 2).translate(-1.2, 0.45, side * 1.6), TYRE),
            box(0.16, 1.2, 0.16, -1.2, 1.2, side * 1.5, "#8f959e"),
        );
    }
    return parts;
}

/** From the fuel truck to the underside of the right wing, in the plane's own metres. */
const hoseParts = () => [bar([1.7, 0.95, 10.9], [1.9, 0.2, 9.8], 0.13, TYRE), bar([1.9, 0.2, 9.8], [0.9, 0.2, 7.6], 0.13, TYRE), bar([0.9, 0.2, 7.6], [-1.2, 2.1, 6.6], 0.13, TYRE)];

/** Somebody at the wheel. */
const driver = (x: number, y: number, z = 0) => [
    paint(new CylinderGeometry(0.2, 0.24, 0.72, 7).translate(x, y + 0.36, z), "#f08a24"),
    paint(new SphereGeometry(0.16, 8, 6).translate(x, y + 0.88, z), "#d9a37e"),
];

/** Steps up to a platform at the plane's door, on a trolley with its engine at the low end. */
function stairParts(): BufferGeometry[] {
    const [top, foot, y1] = [1.05, -2.25, DOORS.floor];
    const parts = [box(4.1, 0.24, 1.3, -0.1, 0.5, 0, "#3f74b5"), box(1.2, 0.12, 1.5, 1.7, y1 - 0.06, 0, "#cfd4da"), ...wheels([-1.5, 1.2], 0.6, 0.26)];
    const n = 9;
    for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        parts.push(box((top - foot) / n + 0.06, 0.09, 1.3, foot + (top - foot) * k, 0.08 + (y1 - 0.08) * ((i + 1) / n) - 0.05, 0, "#dfe3e8"));
    }
    for (const z of [-0.72, 0.72]) {
        parts.push(bar([foot, 0.12, z], [top, y1 - 0.08, z], 0.16, "#3f74b5"), bar([foot, 1.05, z], [top, y1 + 0.95, z], 0.07, "#f4f5f6"), bar([top, y1 + 0.95, z], [2.25, y1 + 0.95, z], 0.07, "#f4f5f6"));
        for (const [x, y] of [[foot, 0.1], [(foot + top) / 2, (0.1 + y1) / 2], [top, y1], [2.25, y1]]) parts.push(box(0.07, 0.95, 0.07, x, y + 0.48, z, "#f4f5f6"));
        parts.push(box(0.1, y1 - 0.5, 0.1, 1.3, (y1 + 0.5) / 2, z * 0.8, "#9aa3ae"));
    }
    return parts;
}

const fuelParts = () => [
    box(6.2, 0.3, 1.9, 0, 0.62, 0, "#39424f"),
    paint(new CapsuleGeometry(0.92, 2.5, 5, 14).rotateZ(Math.PI / 2).scale(1, 0.92, 1.12).translate(-0.95, 1.6, 0), "#e4e8ec"),
    box(3.4, 0.16, 2.09, -0.95, 1.6, 0, "#3f8f6b"),
    box(1.5, 1.5, 2.1, 2.35, 1.45, 0, "#3f8f6b"),
    box(0.9, 0.62, 2.14, 2.67, 1.75, 0, "#243040"),
    box(0.5, 0.7, 0.6, 1.25, 1.05, 0.85, "#c9ced6"),
    ...wheels([-2.2, -1.3, 2.1], 0.95, 0.42),
];

const loaderParts = () => [
    box(5.2, 0.4, 1.5, -0.1, 0.6, 0, "#f0b429"),
    box(1.2, 0.35, 0.5, 0.3, 0.95, -0.62, "#f0b429"),
    ...driver(0.2, 1, -0.62),
    box(0.12, 0.7, 0.5, 1.3, 1, 0, "#7d8590"),
    box(0.12, 0.45, 0.5, -1.5, 0.9, 0, "#7d8590"),
    ...wheels([-1.9, 1.7], 0.72),
];
/** The belt, turning about its middle. */
const beltParts = () => [box(5.5, 0.1, 0.66, 0, 0, 0, "#2b3038"), ...[-0.38, 0.38].map((z) => box(5.5, 0.18, 0.08, 0, 0.02, z, "#f7d070"))];

const tractorParts = () => [
    box(2.3, 0.45, 1.2, 0, 0.6, 0, "#3d6fb6"),
    box(0.8, 0.4, 1.1, 0.72, 1, 0, "#3d6fb6"),
    box(0.3, 0.6, 1, -0.72, 1.05, 0, "#2b3038"),
    ...driver(-0.35, 0.82),
    ...wheels([-0.7, 0.75], 0.56, 0.32),
];

const cartParts = () => [
    box(2.2, 0.12, 1.4, 0, 0.53, 0, "#8b94a1"),
    ...[-1.06, 1.06].flatMap((x) => [box(0.08, 0.75, 1.36, x, 0.95, 0, "#a8b0bb")]),
    box(0.75, 0.08, 0.1, 1.45, 0.42, 0, "#5c6470"),
    ...wheels([-0.7, 0.7], 0.55, 0.24),
];

/** The tug, cab forward, with its towbar behind it (towards the plane's nose wheel). */
const tugParts = () => [
    box(3.4, 1, 2, 0, 0.85, 0, "#f4f4f4"),
    box(1.2, 0.9, 1.7, 0.7, 1.75, 0, "#2a3140"),
    box(3.45, 0.25, 2.05, 0, 0.6, 0, "#e8772e"),
    box(6.2, 0.16, 0.16, -4.8, 0.5, 0, "#f2c230"),
    ...wheels([-1.1, 1.1], 0.95, 0.4),
];

const BAG_COLOURS = ["#c0563f", "#2f4a6d", "#6b8f71", "#d9a441", "#5b4a78", "#3b3f46", "#b8c0c8", "#8c5a3c"];
const bagParts = (i: number) => [box(0.82, 0.33, 0.54, 0, 0, 0, BAG_COLOURS[i % BAG_COLOURS.length]), box(0.05, 0.05, 0.24, 0.43, 0, 0, "#22262d")];

// As the people on the streets are drawn (Pedestrians.tsx). Every third one pulls a cabin bag.
const SHIRTS = ["#e07a5f", "#3d5a80", "#81b29a", "#f2cc8f", "#9c6ade", "#ef476f", "#118ab2", "#f4a261", "#6c757d", "#2a9d8f"];
const SKIN = ["#f1c7a5", "#d9a37e", "#a86b4c", "#7a4b33", "#e8b896"];
const personParts = (i: number) => [
    paint(new CylinderGeometry(0.2, 0.24, 1.2, 7).translate(0, 0.62, 0), SHIRTS[(i * 7) % SHIRTS.length]),
    paint(new SphereGeometry(0.16, 8, 6).translate(0, 1.42, 0), SKIN[(i * 3) % SKIN.length]),
    ...(i % 3 ? [] : [box(0.2, 0.46, 0.32, -0.34, 0.3, 0.16, BAG_COLOURS[(i + 2) % BAG_COLOURS.length])]),
];

/* ---------------------------------------------------------------- the one mesh */

/** Where shadows lie: just over the runway's paint. */
const GROUND_Y = 0.13;
const [SUN_X, SUN_Y, SUN_Z] = LOOK.sunDirection;
const SHADOW = { day: 0.42, night: 0.3 };
/** The cabin's paint after dark: down, and warm against the moonlight. */
const CABIN_NIGHT = [0.34, 0.24, 0.15];

/**
 * The same skinned mesh, laid flat on the ground along the sun's direction. Where two parts overlap, the ground
 * must not go twice as dark: every pixel gets the depth of the ground plane itself (worked out from the pixel, so
 * it is the same number each time), and only the first one to arrive passes the depth test.
 */
function shadowMaterial() {
    const ground = { value: new Vector4() };
    const size = { value: new Vector2(1, 1) };
    const planeFade = { value: 1 };
    const material = new MeshBasicMaterial({ color: "#1b2440", transparent: true, opacity: SHADOW.day, side: DoubleSide, toneMapped: false, fog: false });
    material.depthFunc = LessDepth;
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { uGround: ground, uSize: size, uPlaneFade: planeFade });
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPlaneFade;\nvarying float vStrength;").replace(
            "#include <project_vertex>",
            `vec4 laid = modelMatrix * vec4(transformed, 1.0);
             laid.xz -= vec2(${(SUN_X / SUN_Y).toFixed(4)}, ${(SUN_Z / SUN_Y).toFixed(4)}) * max(laid.y - ${GROUND_Y.toFixed(2)}, 0.0);
             laid.y = ${GROUND_Y.toFixed(2)};
             vStrength = skinIndex.x < 0.5 ? uPlaneFade : 1.0;
             vec4 mvPosition = viewMatrix * laid;
             gl_Position = projectionMatrix * mvPosition;`,
        );
        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform vec4 uGround;\nuniform vec2 uSize;\nvarying float vStrength;")
            .replace(
                "#include <opaque_fragment>",
                `#include <opaque_fragment>
                 gl_FragColor.a *= vStrength;
                 if (gl_FragColor.a < 0.01) discard;
                 vec2 at = gl_FragCoord.xy / uSize * 2.0 - 1.0;
                 gl_FragDepth = clamp(0.5 - 0.5 * (uGround.x * at.x + uGround.y * at.y + uGround.w) / uGround.z, 0.0, 1.0);`,
            );
    };
    return { material, ground, size, planeFade };
}

function buildAirfield() {
    const bones: Bone[] = [];
    const parts: BufferGeometry[] = [];
    /** A moving part: its geometry goes into the one mesh, and its bone comes back. */
    const rig = (geometries: BufferGeometry[]): Bone => {
        const bone = new Bone();
        for (const g of geometries) {
            const flat = g.index ? g.toNonIndexed() : g;
            const n = flat.attributes.position.count;
            const [index, weight] = [new Uint16Array(n * 4), new Float32Array(n * 4)];
            for (let i = 0; i < n; i++) [index[i * 4], weight[i * 4]] = [bones.length, 1];
            flat.setAttribute("skinIndex", new Uint16BufferAttribute(index, 4));
            flat.setAttribute("skinWeight", new Float32BufferAttribute(weight, 4));
            parts.push(flat);
        }
        bones.push(bone);
        return bone;
    };
    // The plane is bone 0: the shadow's shader knows it by that.
    const plane = rig(planeParts());
    const tug = rig(tugParts());
    const open = doorways(0.03, "#20262f").map((d) => rig([d]));
    const hose = rig(hoseParts());
    const vehicles: Record<Vehicle, Bone> = {
        frontStairs: rig(stairParts()),
        rearStairs: rig(stairParts()),
        fuel: rig(fuelParts()),
        loader: rig(loaderParts()),
        tractor: rig(tractorParts()),
        cart1: rig(cartParts()),
        cart2: rig(cartParts()),
    };
    const belt = rig(beltParts());
    const bags = Array.from({ length: 2 * BAGS }, (_, i) => rig(bagParts(i)));
    const people = Array.from({ length: 2 * PEOPLE }, (_, i) => rig(personParts(i)));
    // The cabin comes last, so that leaving it out is a shorter draw: only the lit mesh draws it, and only from the seat.
    const outside = parts.reduce((sum, g) => sum + g.attributes.position.count, 0);
    const cabin = rig(cabinParts());

    const geometry = mergeParts(parts);
    const cabinPaint = (geometry.attributes.color.array as Float32Array).slice(outside * 3);
    let dimmed = false;
    const cast = new BufferGeometry();
    for (const name in geometry.attributes) cast.setAttribute(name, geometry.attributes[name]);
    for (const g of [geometry, cast]) g.setDrawRange(0, outside);
    const lit = new MeshLambertMaterial({ vertexColors: true });
    const { material: shade, ground, size, planeFade } = shadowMaterial();
    const skeleton = new Skeleton(bones, bones.map(() => new Matrix4()));
    const mesh = new SkinnedMesh(geometry, lit);
    const shadow = new SkinnedMesh(cast, shade);
    mesh.add(...bones);
    for (const m of [mesh, shadow]) {
        m.bind(skeleton, new Matrix4());
        m.frustumCulled = false; // its bounds are those of the parts at rest
        m.raycast = () => {};
        m.userData.dynamic = true;
    }
    mesh.receiveShadow = true;
    const inverse = new Matrix4();
    shadow.onBeforeRender = (gl, _scene, camera) => {
        inverse.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert().transpose();
        ground.value.set(0, 1, 0, -GROUND_Y).applyMatrix4(inverse);
        const target = gl.getRenderTarget();
        if (target) size.value.set(target.width, target.height);
        else gl.getDrawingBufferSize(size.value);
    };

    const put = (bone: Bone, p: Place) => {
        bone.position.set(p.x, p.y, p.z);
        bone.rotation.set(0, Math.PI / 2 - p.h, p.pitch, "YZX");
        bone.scale.setScalar(p.size);
    };
    const putPlane = (bone: Bone, p: PlanePose, shown = true) => {
        bone.position.set(p.x, p.y, p.z);
        bone.rotation.set(p.bank, Math.PI / 2 - p.h, p.pitch, "YZX");
        bone.scale.setScalar(shown ? 1 : 0);
    };
    /** Puts everything where it is at `t` seconds on the airport's clock. */
    const show = (t: number, night: boolean) => {
        const air = airAt(t);
        const now = turnaroundAt(t);
        putPlane(plane, air.plane);
        put(tug, { ...air.tug, y: 0.06, pitch: 0, size: 1 });
        open.forEach((bone, i) => putPlane(bone, air.plane, now.open[i]));
        putPlane(hose, air.plane, now.hose);
        for (const name of Object.keys(vehicles) as Vehicle[]) put(vehicles[name], now.vehicles[name]);
        put(belt, { ...now.vehicles.loader, y: 1.36, pitch: now.belt });
        now.bags.forEach((p, i) => put(bags[i], p));
        // They bob as they walk, each in their own time.
        now.people.forEach((p, i) => put(people[i], { ...p, y: p.y + Math.abs(Math.sin(t * 8 + i)) * 0.05 }));
        // In the air its shadow is lost, and it goes at the island's edge too, or it would hang there over nothing.
        const { x, y, z } = air.plane;
        const inland = Math.max(...[SOUTH_ISLAND, TAIPEI].map((o) => Math.min(o.hw - Math.abs(x - o.cx), o.hd - Math.abs(z - o.cz))));
        planeFade.value = Math.min(Math.max(Math.min((5 - y) / 3.5, inland / 6), 0), 1);
        shade.opacity = night ? SHADOW.night : SHADOW.day;
        putPlane(cabin, air.plane);
        // After dark the cabin's lights are down, for the view. It is one mesh with the plane, so its paint is dimmed.
        if (night !== dimmed) {
            dimmed = night;
            const { color } = geometry.attributes;
            cabinPaint.forEach((c, i) => (color.array[outside * 3 + i] = c * (night ? CABIN_NIGHT[i % 3] : 1)));
            color.needsUpdate = true;
        }
        return air.plane;
    };
    /** Draw the inside of the plane too. */
    const aboard = (on: boolean) => geometry.setDrawRange(0, on ? Infinity : outside);
    /** The eye of someone in the window seat, in the world. */
    const eye = (side: number, out: Vector3) => out.set(...eyeAt(side)).applyEuler(plane.rotation).add(plane.position);
    const dispose = () => {
        geometry.dispose();
        cast.dispose();
        lit.dispose();
        shade.dispose();
        skeleton.dispose();
    };
    return { mesh, shadow, show, aboard, eye, dispose };
}

/** The visit starts with the plane coming in to land, so the turnaround is the next thing to happen. */
const START = AIR_CYCLE - AIR_PHASES.filter(([name]) => name === "landing" || name === "leadIn").reduce((sum, [, d]) => sum + d, 4);

/** The camera's eye is this far over his feet (CameraRig.tsx EYE). */
const EYE = 1.6;
const seatEye = new Vector3();

/** `?air=<seconds>` (development only) freezes the airport's clock there; so does reduced motion, mid-turnaround. */
export default function Airfield({
    still,
    night,
    player,
    rideRef,
    apiRef,
}: {
    still: boolean;
    night: boolean;
    player: RefObject<Vector3>;
    /** The window seat (ride.ts): written here, read by the camera and Steven. */
    rideRef: RefObject<RideState>;
    apiRef: RefObject<AirApi | null>;
}) {
    const [frozen] = useState(() => {
        const at = process.env.NODE_ENV === "development" ? Number(new URLSearchParams(window.location.search).get("air") ?? NaN) : NaN;
        return Number.isFinite(at) ? at : null;
    });
    const clock = useRef(START);
    const field = useMemo(() => buildAirfield(), []);
    useEffect(() => field.dispose, [field]);
    // How long until he has landed, and who to tell.
    const trip = useRef<{ left: number; onLand: () => void } | null>(null);
    useEffect(() => {
        if (still) return;
        const ride = rideRef.current;
        const leave = () => {
            trip.current = null;
            ride.seat = 0;
            field.aboard(false);
        };
        apiRef.current = {
            board: (to, onLand) => {
                const flight = FLIGHTS[to];
                clock.current = flight.from;
                trip.current = { left: flight.seconds, onLand };
                ride.seat = flight.side;
                field.aboard(true);
            },
            leave,
        };
        return () => {
            leave();
            apiRef.current = null;
        };
    }, [apiRef, field, rideRef, still]);

    // Before the camera and Steven, as in Transit.tsx: the seat moves first, so the view never lags the plane.
    useFrame((_, rawDt) => {
        const dt = Math.min(rawDt, 0.1);
        clock.current = (clock.current + dt) % AIR_CYCLE;
        const plane = field.show(frozen ?? (still ? STILL_AT : clock.current), night);
        const ride = rideRef.current;
        if (!ride.seat) return;
        field.eye(ride.seat, seatEye);
        player.current.set(seatEye.x, seatEye.y - EYE, seatEye.z);
        Object.assign(ride, { heading: -plane.h, pitch: plane.pitch, bank: plane.bank });
        const t = trip.current;
        if (t && frozen === null && (t.left -= dt) <= 0) {
            trip.current = null;
            t.onLand();
        }
    }, -2);
    return (
        <>
            <primitive object={field.mesh} />
            <primitive object={field.shadow} />
        </>
    );
}
