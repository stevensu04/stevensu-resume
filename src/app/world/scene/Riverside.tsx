"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Color, CylinderGeometry, DoubleSide, MeshLambertMaterial, SRGBColorSpace, type Mesh } from "three";
import { mergeParts, paint } from "./shading";
import { withWorldShader } from "./worldShader";

/**
 * **Not mounted since 22 Dec 2026.** The Star has its own lot now (WORLD2.md §14), with plain blocks on it until
 * Phase 3 (StandIns.tsx). Phase 3 takes the facade, the podium and the crown from here; then this file goes. The
 * Story Bridge that was here too is StoryBridge.tsx and BridgeLights.tsx.
 *
 * The Star (Queen's Wharf; 27 Nov 2026, Steven's request): a round glass tower split by a deep vertical slot
 * (turned to face the default camera), its facade a field of gold fins, on a banded podium, with the sky deck's
 * ring on top. By day the fins are gold on dark glass; at night they glow. Scenery only.
 */

/** Where it stood. */
const star = { x: 42.6, z: -13.8, r: 3.8 };
const PODIUM_H = 4.2;
const TOWER_H = 11.5;
/** The slot faces the default camera (south-east); cylinder angles run from +z towards +x. */
const SLOT_AT = Math.PI / 4;
const SLOT_HALF = 0.2;

/** The tower's facade: staggered gold fins on dark glass. `glow` draws only the fins, for the night. */
function finTexture(glow: boolean): CanvasTexture {
    const W = 1024;
    const H = 256;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    g.fillStyle = glow ? "#000000" : "#1c2230";
    g.fillRect(0, 0, W, H);
    const cols = 72;
    const floors = 12;
    for (let i = 0; i < cols; i++)
        for (let f = 0; f < floors; f++) {
            // Each column's fins sit at its own height in the floor, so the field shimmers like the real one's.
            const shift = ((i * 7) % 5) / 5;
            const y = ((f + shift) / floors) * H;
            const lit = ((i * 13 + f * 5) % 7) < 5;
            g.fillStyle = glow ? (lit ? "#ffcf7a" : "#4a3418") : lit ? "#c9a25a" : "#8a7350";
            g.fillRect((i / cols) * W + 3, y + 2, W / cols - 7, H / floors - 6);
        }
    // Floor lines.
    if (!glow) {
        g.fillStyle = "#11151d";
        for (let f = 0; f <= floors; f++) g.fillRect(0, (f / floors) * H - 1, W, 2);
    }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

/** The podium: bands of glass with warm lit windows, between dark spandrels. */
function podiumTexture(glow: boolean): CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = glow ? "#000000" : "#2a2f3a";
    g.fillRect(0, 0, 512, 128);
    for (let b = 0; b < 3; b++) {
        const y = 8 + b * 40;
        for (let i = 0; i < 48; i++) {
            const lit = (i * 11 + b * 3) % 5 < 3;
            g.fillStyle = glow ? (lit ? "#ffd38a" : "#2a1d0c") : lit ? "#d9c08a" : "#6f7a8a";
            g.fillRect(i * (512 / 48) + 1, y, 512 / 48 - 2, 26);
        }
    }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
}

/** Eases 0 (day) to 1 (night), like the street lamps do. */
function step(current: number, night: boolean, still: boolean, dt: number): number {
    const goal = night ? 1 : 0;
    if (still) return goal;
    const next = current + Math.sign(goal - current) * dt * 0.8;
    return goal > current ? Math.min(next, goal) : Math.max(next, goal);
}

export default function Riverside({ night, still }: { night: boolean; still: boolean }) {
    const material = useMemo(() => withWorldShader(new MeshLambertMaterial({ vertexColors: true })), []);
    // Day textures as maps, night ones as emissive maps faded in by the blend.
    const shell = useMemo(() => {
        const g = new CylinderGeometry(star.r, star.r, TOWER_H, 40, 1, true, SLOT_AT + SLOT_HALF, Math.PI * 2 - SLOT_HALF * 2);
        return g.translate(star.x, PODIUM_H + TOWER_H / 2, star.z);
    }, []);
    const shellMat = useMemo(
        () => withWorldShader(new MeshLambertMaterial({ map: finTexture(false), emissiveMap: finTexture(true), emissive: new Color("#ffffff"), emissiveIntensity: 0, side: DoubleSide })),
        [],
    );
    const podium = useMemo(() => new CylinderGeometry(star.r + 1, star.r + 1.2, PODIUM_H, 40).translate(star.x, PODIUM_H / 2, star.z), []);
    const podiumMat = useMemo(
        () => withWorldShader(new MeshLambertMaterial({ map: podiumTexture(false), emissiveMap: podiumTexture(true), emissive: new Color("#ffffff"), emissiveIntensity: 0 })),
        [],
    );
    const crown = useMemo(
        () =>
            mergeParts([
                // The core, seen through the slot; the roof; the sky deck's white ring and its glass rail.
                paint(new CylinderGeometry(star.r * 0.55, star.r * 0.55, TOWER_H, 16).translate(star.x, PODIUM_H + TOWER_H / 2, star.z), "#2b3342"),
                paint(new CylinderGeometry(star.r - 0.05, star.r - 0.05, 0.3, 40).translate(star.x, PODIUM_H + TOWER_H - 0.15, star.z), "#3a4250"),
                paint(new CylinderGeometry(star.r + 0.7, star.r + 0.7, 0.45, 40).translate(star.x, PODIUM_H + TOWER_H + 0.1, star.z), "#eef0f2"),
                paint(new CylinderGeometry(star.r + 0.62, star.r + 0.62, 0.7, 40, 1, true).translate(star.x, PODIUM_H + TOWER_H + 0.65, star.z), "#cfe3ef"),
                paint(new CylinderGeometry(star.r + 1.25, star.r + 1.25, 0.3, 40).translate(star.x, PODIUM_H + 0.15, star.z), "#eef0f2"),
            ]),
        [],
    );

    const blend = useRef(night ? 1 : 0);
    // Materials are reached through their meshes (refs), never mutated from the memo directly.
    const shellRef = useRef<Mesh>(null);
    const podiumRef = useRef<Mesh>(null);
    useFrame((_, dt) => {
        const b = (blend.current = step(blend.current, night, still, Math.min(dt, 0.1)));
        if (shellRef.current) (shellRef.current.material as MeshLambertMaterial).emissiveIntensity = b * 0.95;
        if (podiumRef.current) (podiumRef.current.material as MeshLambertMaterial).emissiveIntensity = b * 0.85;
    });

    return (
        <>
            <mesh ref={shellRef} geometry={shell} material={shellMat} raycast={() => null} />
            <mesh ref={podiumRef} geometry={podium} material={podiumMat} raycast={() => null} />
            <mesh geometry={crown} material={material} raycast={() => null} />
        </>
    );
}
