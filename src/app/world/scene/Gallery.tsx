"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, CanvasTexture, DoubleSide, ExtrudeGeometry, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Shape, Vector2, type BufferGeometry, type Vector3 } from "three";
import { GALLERY_PHOTOS, type GalleryFilm } from "@/lib/world";
import { GALLERY, GALLERY_BENCH, GALLERY_DOOR, GALLERY_FRAMES, GALLERY_GLASS, GALLERY_ROOF, GALLERY_ROOM, GALLERY_WALL, framePlace, type GalleryFrame } from "../gallery";
import { mergeParts, paint } from "./shading";
import { PALETTE } from "./Props";
import { withWorldShader } from "./worldShader";

/**
 * The Gallery (WORLD2.md §13): a white gallery with a glass front, sawtooth skylights, banners and a
 * canopy. Shut, as it stood until 18 Dec 2026, it is one closed block. Open (`GALLERY_OPEN`), the
 * glazing is real, its middle bay is a 3 m doorway, and there is a room inside.
 *
 * - **The shell** (`galleryShell`) is lit like every other building and merges into Landmarks.tsx's
 *   static mesh, so it casts and receives the baked shadows and costs no draw call of its own.
 * - **The room** (`GalleryInterior`) is one unlit mesh, its light baked into the vertex colours by
 *   which way each face looks. The roof would otherwise put the whole room in shadow (every lit mesh
 *   receives the sun's shadow map, Lighting.tsx). Unlit, it reads as lit from the skylights by day
 *   and as a gallery with its lights on at night, when it glows through the glass.
 * - **The glass** is one transparent mesh, both sides drawn.
 *
 * Two draw calls in all for the room and the glass.
 */

const { x, z, w, d, h } = GALLERY;
const T = GALLERY_WALL;
const BACK = z - d / 2;
const FRONT = z + d / 2;
const GX = GALLERY_GLASS.w / 2;
const DX = GALLERY_DOOR / 2;
const R = GALLERY_ROOM;

const box = (bw: number, bh: number, bd: number, bx: number, by: number, bz: number, color: string) => paint(new BoxGeometry(bw, bh, bd).translate(bx, by, bz), color);

/** The building's outside: shut, or open with its doorway. Lit; merged by Landmarks.tsx. */
export function galleryShell(open: boolean): BufferGeometry[] {
    const parts = open ? openShell() : shutShell();
    parts.push(
        // A thin cantilevered canopy over the door.
        box(8.6, 0.22, 1.8, x, 4.2, FRONT + 0.9, PALETTE.white),
        // Two tall banners either side of the glass.
        box(0.9, 3.4, 0.06, x - 4.9, 3.6, FRONT + 0.05, PALETTE.accent),
        box(0.9, 3.4, 0.06, x + 4.9, 3.6, FRONT + 0.05, "#e2b33c"),
    );
    // Sawtooth skylights on the roof, glazed faces towards the south (the cooler light here is north,
    // but these face the camera so the roofline reads as a gallery).
    for (const dz of [-2.4, 0, 2.4]) {
        const tooth = paint(
            new ExtrudeGeometry(new Shape([new Vector2(0, 0), new Vector2(1.8, 0), new Vector2(0, 1.2)]), { depth: w - 1.2, bevelEnabled: false }),
            PALETTE.white,
        );
        // Build in the XY plane, then turn it so the triangle runs along z and the length along x.
        tooth.rotateY(Math.PI / 2).translate(x - (w - 1.2) / 2, h, z + dz + 0.9);
        parts.push(tooth);
        parts.push(box(w - 1.2, 1.0, 0.06, x, h + 0.55, z + dz + 0.92, "#8fb3e8"));
    }
    return parts;
}

/** As it stood until the room inside existed: a closed block with dark glass. */
function shutShell(): BufferGeometry[] {
    return [
        box(w, h, d, x, h / 2, z, PALETTE.white),
        // A plinth line along the base, as galleries have.
        box(w + 0.3, 0.35, d + 0.3, x, 0.175, z, "#cfcac0"),
        // The glass front: dark, full height of the ground floor, with mullions.
        box(7.4, 3.6, 0.12, x, 2.15, FRONT + 0.04, "#2a3446"),
        ...[-2.47, 0, 2.47].map((dx) => box(0.12, 3.6, 0.16, x + dx, 2.15, FRONT + 0.06, PALETTE.white)),
    ];
}

/** Walls and a roof round a room, with glazing either side of an open doorway in the front. */
function openShell(): BufferGeometry[] {
    const { bottom, top } = GALLERY_GLASS;
    const wallZ = FRONT - T / 2;
    const pier = w / 2 - GX;
    const sill = GX - DX;
    const plinth = "#cfcac0";
    return [
        box(w, h, T, x, h / 2, BACK + T / 2, PALETTE.white),
        box(T, h, d, x - w / 2 + T / 2, h / 2, z, PALETTE.white),
        box(T, h, d, x + w / 2 - T / 2, h / 2, z, PALETTE.white),
        // The front: a pier either side of the glazing, the wall over it, a sill under each pane.
        box(pier, h, T, x - GX - pier / 2, h / 2, wallZ, PALETTE.white),
        box(pier, h, T, x + GX + pier / 2, h / 2, wallZ, PALETTE.white),
        box(2 * GX, h - top, T, x, (top + h) / 2, wallZ, PALETTE.white),
        box(sill, bottom, T, x - DX - sill / 2, bottom / 2, wallZ, PALETTE.white),
        box(sill, bottom, T, x + DX + sill / 2, bottom / 2, wallZ, PALETTE.white),
        // The roof slab, whose underside is the ceiling.
        box(w, GALLERY_ROOF, d, x, h - GALLERY_ROOF / 2, z, PALETTE.white),
        // The plinth line round the base, broken by the doorway.
        box(w + 0.3, 0.35, 0.3, x, 0.175, BACK, plinth),
        box(0.3, 0.35, d + 0.3, x - w / 2, 0.175, z, plinth),
        box(0.3, 0.35, d + 0.3, x + w / 2, 0.175, z, plinth),
        box(w / 2 + 0.15 - DX, 0.35, 0.3, x - (w / 2 + 0.15 + DX) / 2, 0.175, FRONT, plinth),
        box(w / 2 + 0.15 - DX, 0.35, 0.3, x + (w / 2 + 0.15 + DX) / 2, 0.175, FRONT, plinth),
        // Mullions: the glazing's edges, a bar in each pane, and the door's jambs and head.
        ...[-GX, -(GX + DX) / 2, (GX + DX) / 2, GX].map((mx) => box(0.12, top - bottom, 0.2, x + mx, (top + bottom) / 2, wallZ, PALETTE.white)),
        ...[-DX, DX].map((mx) => box(0.16, top, 0.24, x + mx, top / 2, wallZ, PALETTE.white)),
        box(2 * GX, 0.14, 0.22, x, top, wallZ, PALETTE.white),
    ];
}

/* ---------------------------------------------------------------- the room */

/**
 * Paints a geometry and bakes its light in by which way each face looks: the floor brightest, the
 * walls a little less (and not all alike, so corners read), the ceiling least. For an unlit material.
 */
function baked(geometry: BufferGeometry, color: string): BufferGeometry {
    const geo = paint(geometry, color);
    const n = geo.attributes.normal;
    const c = geo.attributes.color;
    for (let i = 0; i < c.count; i++) {
        const ny = n.getY(i);
        const k = ny > 0.5 ? 1 : ny < -0.5 ? 0.8 : 0.9 + 0.05 * n.getZ(i) - 0.04 * n.getX(i);
        c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    }
    return geo;
}

const room = (bw: number, bh: number, bd: number, bx: number, by: number, bz: number, color: string) => baked(new BoxGeometry(bw, bh, bd).translate(bx, by, bz), color);

const ROOM_C = {
    wall: "#f4f1ea",
    floor: "#d8cbb2",
    ceiling: "#ece9e2",
    skylight: "#f7fbff",
    frame: "#3a332d",
    placeholder: "#b9bec6",
    plaque: "#d9d2c3",
    bezel: "#20242c",
    screen: "#3b4458",
    bench: "#8a6a4a",
    benchLeg: "#2d2f36",
};

/** A frame on a wall: the frame, the picture inside it, and its caption plaque underneath. */
function frame(f: GalleryFrame): BufferGeometry[] {
    const screen = f.id === "screen";
    // Out from the wall's inside face; `along` runs along the wall.
    const at = (off: number, along: number, y: number, fw: number, fh: number, depth: number, color: string) => {
        if (f.wall === "back") return room(fw, fh, depth, along, y, R.minZ + off, color);
        if (f.wall === "front") return room(fw, fh, depth, along, y, R.maxZ - off, color);
        if (f.wall === "west") return room(depth, fh, fw, R.minX + off, y, along, color);
        return room(depth, fh, fw, R.maxX - off, y, along, color);
    };
    const parts = [
        at(0.04, f.along, f.y, f.w + 0.16, f.h + 0.16, 0.08, screen ? ROOM_C.bezel : ROOM_C.frame),
        at(0.085, f.along, f.y, f.w, f.h, 0.02, screen ? ROOM_C.screen : ROOM_C.placeholder),
    ];
    if (!screen) parts.push(at(0.03, f.along, f.y - f.h / 2 - 0.35, 0.55, 0.2, 0.04, ROOM_C.plaque));
    return parts;
}

function roomParts(): BufferGeometry[] {
    const { bottom, top } = GALLERY_GLASS;
    const rw = R.maxX - R.minX;
    const rd = R.maxZ - R.minZ;
    const L = 0.02; // the lining's thickness, just inside the walls
    const parts: BufferGeometry[] = [
        // Floor and ceiling.
        room(rw, 0.03, rd, x, 0.015, z, ROOM_C.floor),
        room(rw, L, rd, x, R.ceiling - L / 2, z, ROOM_C.ceiling),
        // The walls' insides.
        room(rw, R.ceiling, L, x, R.ceiling / 2, R.minZ + L / 2, ROOM_C.wall),
        room(L, R.ceiling, rd, R.minX + L / 2, R.ceiling / 2, z, ROOM_C.wall),
        room(L, R.ceiling, rd, R.maxX - L / 2, R.ceiling / 2, z, ROOM_C.wall),
    ];
    // The front's inside: the piers, over the glazing, and the sills.
    const pier = R.maxX - (x + GX);
    parts.push(
        room(pier, R.ceiling, L, x - GX - pier / 2, R.ceiling / 2, R.maxZ - L / 2, ROOM_C.wall),
        room(pier, R.ceiling, L, x + GX + pier / 2, R.ceiling / 2, R.maxZ - L / 2, ROOM_C.wall),
        room(2 * GX, R.ceiling - top, L, x, (top + R.ceiling) / 2, R.maxZ - L / 2, ROOM_C.wall),
        room(GX - DX, bottom, L, x - (GX + DX) / 2, bottom / 2, R.maxZ - L / 2, ROOM_C.wall),
        room(GX - DX, bottom, L, x + (GX + DX) / 2, bottom / 2, R.maxZ - L / 2, ROOM_C.wall),
    );
    // Light strips on the ceiling under the skylights.
    for (const sz of [z - 2.4, z, z + 2.4]) parts.push(room(rw - 1.4, 0.02, 0.7, x, R.ceiling - L - 0.01, sz, ROOM_C.skylight));
    for (const f of GALLERY_FRAMES) parts.push(...frame(f));
    // The bench, facing the screen: a slab on two dark legs.
    const b = GALLERY_BENCH;
    parts.push(room(b.w, 0.08, b.d, b.x, b.h - 0.04, b.z, ROOM_C.bench));
    for (const lz of [-b.d / 2 + 0.25, b.d / 2 - 0.25]) parts.push(room(b.w - 0.1, b.h - 0.08, 0.08, b.x, (b.h - 0.08) / 2, b.z + lz, ROOM_C.benchLeg));
    return parts;
}

/** The room and the glass. Mounted by Landmarks.tsx only while the Gallery is open. */
export default function GalleryInterior() {
    const roomGeo = useMemo(() => mergeParts(roomParts()), []);
    const roomMat = useMemo(() => withWorldShader(new MeshBasicMaterial({ vertexColors: true })), []);
    const glassGeo = useMemo(() => {
        const { bottom, top } = GALLERY_GLASS;
        const pane = GX - DX;
        const panes = [-1, 1].map((s) => new PlaneGeometry(pane, top - bottom).translate(x + s * (DX + pane / 2), (top + bottom) / 2, FRONT - T / 2));
        return mergeParts(panes);
    }, []);
    // Flat panes, so one pass for both sides (three draws a transparent double-sided material twice by default).
    const glassMat = useMemo(() => new MeshBasicMaterial({ color: "#cfe2f0", transparent: true, opacity: 0.28, side: DoubleSide, depthWrite: false, forceSinglePass: true }), []);
    return (
        <>
            <mesh geometry={roomGeo} material={roomMat} raycast={() => null} />
            <mesh geometry={glassGeo} material={glassMat} raycast={() => null} />
        </>
    );
}

/* ---------------------------------------------------------------- the pictures */

/**
 * One atlas, drawn in the browser, for everything on the walls: the seven photos (cover-cropped to
 * their frames), the films' posters, and a caption plaque under each photo. The photos are the same
 * files the panel shows, so nothing is downloaded twice, and the captions are written once, in
 * src/lib/world.ts. One texture and one mesh: one draw call for every picture.
 */
const ATLAS = 2048;
const PHOTO_CELL = 512;
const POSTER = { y: 1024, w: 682, h: 384 };
const PLAQUE = { y: 1408, w: 512, h: 186 };
const PLAQUE_SIZE = { w: 0.55, h: 0.2 };
/** The pictures sit just proud of the room's grey insets and plaque backs (`frame`). */
const PICTURE_OFF = 0.097;
const PLAQUE_OFF = 0.052;
/** Each film's poster stays on the screen this long. */
const SCREEN_SECONDS = 6;
/** Explore loads the pictures within this many metres of the Gallery. */
const LOAD_RADIUS = 25;

type Rect = [number, number, number, number]; // x0, y0, x1, y1 in atlas pixels

const PHOTO_FRAMES = GALLERY_FRAMES.filter((f) => f.id !== "screen");
const SCREEN_FRAME = GALLERY_FRAMES.find((f) => f.id === "screen")!;

/** Where photo `i` is drawn: its cell, shrunk to its frame's shape. */
function photoRect(i: number): Rect {
    const f = PHOTO_FRAMES[i];
    const x0 = (i % 4) * PHOTO_CELL;
    const y0 = Math.floor(i / 4) * PHOTO_CELL;
    const aspect = f.w / f.h;
    const w = aspect >= 1 ? PHOTO_CELL : PHOTO_CELL * aspect;
    const h = aspect >= 1 ? PHOTO_CELL / aspect : PHOTO_CELL;
    return [x0, y0, x0 + w, y0 + h];
}
const posterRect = (j: number): Rect => [j * POSTER.w, POSTER.y, (j + 1) * POSTER.w, POSTER.y + POSTER.h];
const plaqueRect = (i: number): Rect => {
    const x0 = (i % 4) * PLAQUE.w;
    const y0 = PLAQUE.y + Math.floor(i / 4) * PLAQUE.h;
    return [x0, y0, x0 + PLAQUE.w, y0 + PLAQUE.h];
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

/** Draws `img` to fill `r`, cropping whatever doesn't fit (CSS object-fit: cover). */
function cover(g: CanvasRenderingContext2D, img: HTMLImageElement, [x0, y0, x1, y1]: Rect) {
    const w = x1 - x0;
    const h = y1 - y0;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale;
    const sh = h / scale;
    g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x0, y0, w, h);
}

/** A caption on a plaque: dark on cream, wrapped to three lines at most. */
function plaque(g: CanvasRenderingContext2D, text: string, [x0, y0, x1, y1]: Rect, font: string) {
    g.fillStyle = "#efe8da";
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = "#3a332d";
    g.font = `500 26px ${font}`;
    g.textBaseline = "top";
    const pad = 22;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (g.measureText(next).width > x1 - x0 - pad * 2 && line) {
            lines.push(line);
            line = word;
        } else line = next;
    }
    if (line) lines.push(line);
    if (lines.length > 3) lines.splice(2, lines.length - 2, `${lines[2]}…`);
    lines.slice(0, 3).forEach((l, k) => g.fillText(l, x0 + pad, y0 + pad + k * 34));
}

async function drawAtlas(films: GalleryFilm[]): Promise<CanvasTexture> {
    const canvas = document.createElement("canvas");
    canvas.width = ATLAS;
    canvas.height = ATLAS;
    const g = canvas.getContext("2d")!;
    const font = getComputedStyle(document.body).fontFamily || "sans-serif";
    const [photos, posters] = await Promise.all([
        Promise.all(GALLERY_PHOTOS.map((p) => (p.src ? loadImage(p.src) : Promise.resolve(null)))),
        Promise.all(films.map((f) => loadImage(f.poster))),
    ]);
    PHOTO_FRAMES.forEach((_, i) => {
        const r = photoRect(i);
        const img = photos[i];
        if (img) cover(g, img, r);
        else {
            // Only ever seen in development (`?gallery`): production opens once every photo exists.
            g.fillStyle = "#c9cdd4";
            g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
            g.fillStyle = "#6b7280";
            g.font = `600 30px ${font}`;
            g.textAlign = "center";
            g.fillText("Photo to come", (r[0] + r[2]) / 2, (r[1] + r[3]) / 2);
            g.textAlign = "left";
        }
        plaque(g, GALLERY_PHOTOS[i]?.caption ?? "", plaqueRect(i), font);
    });
    films.forEach((_, j) => {
        const img = posters[j];
        const r = posterRect(j);
        if (img) cover(g, img, r);
        else {
            g.fillStyle = "#1f2430";
            g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
        }
    });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

/** A picture quad on its wall, its UVs mapped to `r` in the atlas. */
function quad(f: GalleryFrame, off: number, y: number, w: number, h: number, r: Rect): BufferGeometry {
    const { x: px, z: pz, nx, nz } = framePlace(f, off);
    const geo = new PlaneGeometry(w, h);
    setUv(geo, r);
    return geo.rotateY(Math.atan2(nx, nz)).translate(px, y, pz);
}

/** Maps a quad's own 0–1 UVs onto rectangle `r` of the atlas (canvas y runs down, UV v runs up). */
function setUv(geo: BufferGeometry, [x0, y0, x1, y1]: Rect) {
    const uv = geo.attributes.uv;
    const src = (uv.array as Float32Array).slice();
    for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (x0 + src[i * 2] * (x1 - x0)) / ATLAS, 1 - (y1 - src[i * 2 + 1] * (y1 - y0)) / ATLAS);
    }
    uv.needsUpdate = true;
}

/**
 * The photos, the plaques and the screen, once wanted: when the Gallery's panel opens, or when
 * Explore brings Steven within LOAD_RADIUS of it. Never for the poster or the first paint. Until
 * then the room's grey insets show. The screen shows each film's poster in turn (the first one only,
 * under reduced motion), and `screenFilmRef` says which, so E can play that film.
 */
export function GalleryPictures({
    player,
    exploring,
    wanted,
    films,
    still,
    screenFilmRef,
}: {
    player: RefObject<Vector3>;
    exploring: boolean;
    wanted: boolean;
    films: GalleryFilm[];
    still: boolean;
    screenFilmRef: RefObject<number>;
}) {
    const [load, setLoad] = useState(false);
    const [texture, setTexture] = useState<CanvasTexture | null>(null);
    const asked = useRef(false);
    const clock = useRef(0);

    const pictures = useMemo(() => {
        const parts = PHOTO_FRAMES.map((f, i) => quad(f, PICTURE_OFF, f.y, f.w, f.h, photoRect(i)));
        const screen = quad(SCREEN_FRAME, PICTURE_OFF, SCREEN_FRAME.y, SCREEN_FRAME.w, SCREEN_FRAME.h, posterRect(0));
        parts.push(screen);
        PHOTO_FRAMES.forEach((f, i) => parts.push(quad(f, PLAQUE_OFF, f.y - f.h / 2 - 0.35, PLAQUE_SIZE.w, PLAQUE_SIZE.h, plaqueRect(i))));
        const geometry = mergeParts(parts);
        // The screen quad's own 0–1 UVs, so its poster can be swapped in place.
        const plane = new PlaneGeometry(1, 1).toNonIndexed();
        const screenLocal = (plane.attributes.uv.array as Float32Array).slice();
        plane.dispose();
        return { geometry, screenLocal };
    }, []);

    useFrame((_, dt) => {
        if (!asked.current) {
            const p = player.current;
            if (wanted || (exploring && Math.hypot(p.x - x, p.z - z) < LOAD_RADIUS)) {
                asked.current = true;
                setLoad(true);
            }
        }
        if (!texture || still || films.length < 2) return;
        clock.current += dt;
        if (clock.current < SCREEN_SECONDS) return;
        clock.current = 0;
        screenFilmRef.current = (screenFilmRef.current + 1) % films.length;
        const { geometry, screenLocal } = pictures;
        setScreenUv(geometry, screenLocal, screenFilmRef.current);
    });

    useEffect(() => {
        if (!load) return;
        let live = true;
        drawAtlas(films).then((t) => {
            if (live) setTexture(t);
            else t.dispose();
        });
        return () => {
            live = false;
        };
    }, [load, films]);
    useEffect(() => () => texture?.dispose(), [texture]);

    const material = useMemo(() => (texture ? new MeshBasicMaterial({ map: texture, toneMapped: false }) : null), [texture]);
    useEffect(() => () => material?.dispose(), [material]);

    if (!material) return null;
    return <mesh geometry={pictures.geometry} material={material} raycast={() => null} />;
}

/** The screen is the eighth quad (after the seven photos): six vertices, non-indexed. */
function setScreenUv(geometry: BufferGeometry, local: Float32Array, film: number) {
    const uv = geometry.attributes.uv;
    const start = PHOTO_FRAMES.length * 6;
    const [x0, y0, x1, y1] = posterRect(film);
    for (let i = 0; i < 6; i++) {
        uv.setXY(start + i, (x0 + local[i * 2] * (x1 - x0)) / ATLAS, 1 - (y1 - local[i * 2 + 1] * (y1 - y0)) / ATLAS);
    }
    uv.needsUpdate = true;
}
