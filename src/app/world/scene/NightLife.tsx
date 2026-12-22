"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
    AdditiveBlending,
    BufferGeometry,
    CanvasTexture,
    Color,
    Float32BufferAttribute,
    InstancedMesh,
    Matrix4,
    MeshBasicMaterial,
    PlaneGeometry,
    Points,
    PointsMaterial,
    Quaternion,
    SRGBColorSpace,
    Sprite,
    SpriteMaterial,
    Vector3,
} from "three";
import { RUNWAY_LIGHTS } from "../airport";
import { BEACH, BEACH_LAMPS, BRISBANE, FERRY, LETTERS, WATER_LEVEL, WHEEL } from "../land";
import { PLACEMENTS } from "../placements";
import { LOOK } from "./look";
import { placementTransform } from "./KitInstances";
import { useKit } from "./useKit";

/**
 * What night adds beyond the dimmer light (26 Nov 2026): a moon and stars in the sky, and the street
 * lamps lit, each with a halo at the lamp and a warm pool of light on the ground under it.
 *
 * None of it is a real light. Moonlight is the scene's directional light (Lighting.tsx, from the same
 * direction as the day's sun, so the baked shadows fit); a point light per lamp would cost a lit
 * pass each. The lamps are additive sprites and one instanced disc each, which cost two draw calls
 * for all of them. So do the runways' small white and green lights, the ring of light round the Wheel, the beach's
 * lamps, the light on the BRISBANE letters and the ferry terminal's lamps (`more`). Everything fades with the same ~1.2 s ease as the lights (at once under reduced motion).
 */

/** Eases 0 (day) to 1 (night) like Lighting.tsx does, one step per frame. */
function stepBlend(current: number, night: boolean, still: boolean, dt: number): number {
    const goal = night ? 1 : 0;
    return still ? goal : current + Math.sign(goal - current) * Math.min(Math.abs(goal - current), dt / 1.2);
}

function radialTexture(size: number, draw: (g: CanvasRenderingContext2D, size: number) => void): CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d");
    if (g) draw(g, size);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

const glow = (g: CanvasRenderingContext2D, s: number, stops: [number, string][]) => {
    const gradient = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (const [at, colour] of stops) gradient.addColorStop(at, colour);
    g.fillStyle = gradient;
    g.fillRect(0, 0, s, s);
};

/* ---------------------------------------------------------------- the moon and stars */

/** Out past the islands but inside the camera's far plane (Scene.tsx: 2400 m). */
const SKY_DISTANCE = 1000;
const MOON_AT = new Vector3(...LOOK.sunDirection).normalize().multiplyScalar(SKY_DISTANCE);
const MOON_SIZE = 300;
const STARS = 160;

/**
 * The moon hangs where the day's sun does, so the moonlight comes from it. A sprite, which always
 * faces the camera. Stars are fixed pixels on the upper dome. Both are the sky of Explore, where
 * the camera looks level; Global view's sky is Scene's own backdrop (it looks down on the island).
 */
export function NightSky({ night, still }: { night: boolean; still: boolean }) {
    const blend = useRef(night ? 1 : 0);
    const moon = useRef<Sprite>(null);
    const stars = useRef<Points>(null);
    const moonMaterial = useRef<SpriteMaterial>(null);
    const starMaterial = useRef<PointsMaterial>(null);
    const assets = useMemo(() => {
        const texture = radialTexture(256, (g, s) => {
            glow(g, s, [
                [0, "rgba(255,248,214,0.55)"],
                [0.3, "rgba(214,226,255,0.22)"],
                [1, "rgba(214,226,255,0)"],
            ]);
            // The disc, a little grey seas on it.
            g.fillStyle = "#fbf4d6";
            g.beginPath();
            g.arc(s / 2, s / 2, s * 0.17, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = "rgba(190,180,140,0.35)";
            for (const [x, y, r] of [[-0.05, -0.04, 0.045], [0.06, 0.03, 0.035], [-0.02, 0.07, 0.025]]) {
                g.beginPath();
                g.arc(s / 2 + x * s, s / 2 + y * s, r * s, 0, Math.PI * 2);
                g.fill();
            }
        });
        // Seeded, so the stars are the same every visit: spread over the upper dome, none below the horizon.
        const positions: number[] = [];
        let seed = 7;
        const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        for (let i = 0; i < STARS; i++) {
            const az = rand() * Math.PI * 2;
            const el = Math.asin(0.08 + rand() * 0.92);
            positions.push(Math.cos(az) * Math.cos(el) * SKY_DISTANCE * 0.9, Math.sin(el) * SKY_DISTANCE * 0.9, Math.sin(az) * Math.cos(el) * SKY_DISTANCE * 0.9);
        }
        const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3));
        return { texture, geometry };
    }, []);
    useEffect(
        () => () => {
            assets.texture.dispose();
            assets.geometry.dispose();
        },
        [assets],
    );
    useFrame((_, dt) => {
        const b = (blend.current = stepBlend(blend.current, night, still, Math.min(dt, 0.1)));
        if (moonMaterial.current) moonMaterial.current.opacity = b;
        if (starMaterial.current) starMaterial.current.opacity = b * 0.85;
        if (moon.current) moon.current.visible = b > 0.01;
        if (stars.current) stars.current.visible = b > 0.01;
    });
    return (
        <>
            <sprite ref={moon} position={MOON_AT} scale={[MOON_SIZE, MOON_SIZE, 1]} raycast={() => null}>
                <spriteMaterial ref={moonMaterial} map={assets.texture} transparent depthWrite={false} fog={false} toneMapped={false} opacity={0} />
            </sprite>
            <points ref={stars} geometry={assets.geometry} frustumCulled={false} raycast={() => null}>
                <pointsMaterial ref={starMaterial} color="#ffffff" size={2.4} sizeAttenuation={false} transparent depthWrite={false} fog={false} toneMapped={false} opacity={0} />
            </points>
        </>
    );
}

/* ---------------------------------------------------------------- the street lamps */

/**
 * Where each Kenney lamp's light is, in the model's own space (kit units; 8 m a unit): over the end of
 * its arm, a little below the top. Read from kit.glb's vertices (the arm's tip, 0.9 of the way up).
 */
const HEAD: Record<string, [number, number, number]> = {
    "light-square": [0, 0.57, -0.193],
    "light-curved": [0, 0.64, -0.199],
};
const POOL_DIAMETER = 10;
const POOL_Y = 0.1;
/** Colours are multiplied into the lamps' warm one, so the cool ones go past 1. */
const TINT = { warm: new Color(1, 1, 1), white: new Color(1.5, 1.6, 3.2), green: new Color(0.2, 1.9, 1.3), cool: new Color(0.42, 0.74, 3.1), red: new Color(1.4, 0.35, 0.3) };
type Halo = [x: number, y: number, z: number, tint: Color];
type Pool = [x: number, y: number, z: number, diameter: number, tint: Color];
/** The ferry terminal's gate, just inside Brisbane's south edge. */
const GATE_Z = BRISBANE.cz + BRISBANE.hd - 0.8;
/** What shines besides the street lamps. */
const more = (() => {
    const halos: Halo[] = [];
    const pools: Pool[] = RUNWAY_LIGHTS.map(([x, z, green]) => [x, 0.14, z, 2.6, green ? TINT.green : TINT.white]);
    // Round the Wheel's rim and at its hub. The ring stays where it is while the Wheel turns inside it.
    const { x, z, radius, hub, turn } = WHEEL;
    for (let i = 0; i < 44; i++) {
        const [across, up] = [Math.sin((i / 44) * Math.PI * 2) * radius, Math.cos((i / 44) * Math.PI * 2) * radius];
        halos.push([x + across * Math.cos(turn), hub + up, z - across * Math.sin(turn), TINT.cool]);
    }
    for (const side of [-1, 1]) halos.push([x + side * Math.sin(turn), hub, z + side * Math.cos(turn), TINT.red]);
    pools.push([x, 0.13, z, 26, TINT.white]);
    for (const [lx, lz] of BEACH_LAMPS.at) {
        halos.push([lx, BEACH_LAMPS.h + 0.2, lz, TINT.warm]);
        pools.push([lx, 0.13, lz, 17, TINT.warm]);
    }
    pools.push([BEACH.x + 8, 0.12, BEACH.z, 17, TINT.warm]);
    for (const k of [2.6, 7.6, 12.6, 17.4]) pools.push([LETTERS.x0 + k, 0.13, LETTERS.z + 1.6, 8, TINT.white]);
    // The ferry terminal: its lamps on the deck and on the river, and the gate at the top of its stairs.
    const deck = WATER_LEVEL + 0.46;
    for (const [lx, lz] of FERRY.lamps.at) {
        const y = deck + FERRY.lamps.h + 0.18;
        halos.push([lx, y, lz, TINT.warm], [lx, y, lz, TINT.warm]);
        pools.push([lx, deck + 0.03, lz + 1.4, 4, TINT.warm], [lx, WATER_LEVEL + 0.14, 70, 17, TINT.warm]);
    }
    halos.push([FERRY.stairs, 2.2, GATE_Z, TINT.warm]);
    pools.push([FERRY.stairs, 0.13, GATE_Z - 1.6, 7, TINT.warm]);
    return { halos, pools };
})();
const POOL_PLANE = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const ZERO = new Quaternion();

/** The lamps, lit. Mounts inside the Suspense with the stage: it needs the kit's own sizes. */
export function StreetLights({ night, still }: { night: boolean; still: boolean }) {
    const kit = useKit();
    const blend = useRef(night ? 1 : 0);
    const halos = useRef<Points>(null);
    const pools = useRef<InstancedMesh>(null);
    const haloMaterial = useRef<PointsMaterial>(null);
    const poolMaterial = useRef<MeshBasicMaterial>(null);
    const lamps = useMemo(() => {
        const heads: Vector3[] = [];
        for (const p of PLACEMENTS) {
            const head = HEAD[p.model];
            const model = kit.get(p.model);
            if (head && model) heads.push(new Vector3(...head).applyMatrix4(placementTransform(p, model).matrix));
        }
        return heads;
    }, [kit]);
    const assets = useMemo(() => {
        const haloTexture = radialTexture(128, (g, s) =>
            glow(g, s, [
                [0, "rgba(255,255,244,1)"],
                [0.12, "rgba(255,236,176,0.85)"],
                [0.4, "rgba(255,200,110,0.28)"],
                [1, "rgba(255,190,90,0)"],
            ]),
        );
        const poolTexture = radialTexture(128, (g, s) =>
            glow(g, s, [
                [0, "rgba(255,214,140,0.9)"],
                [0.45, "rgba(255,190,100,0.38)"],
                [1, "rgba(255,180,90,0)"],
            ]),
        );
        const halos: Halo[] = [...lamps.map((l): Halo => [l.x, l.y, l.z, TINT.warm]), ...more.halos];
        const geometry = new BufferGeometry()
            .setAttribute("position", new Float32BufferAttribute(halos.flatMap(([x, y, z]) => [x, y, z]), 3))
            .setAttribute("color", new Float32BufferAttribute(halos.flatMap(([, , , c]) => [c.r, c.g, c.b]), 3));
        return { haloTexture, poolTexture, geometry };
    }, [lamps]);
    useEffect(() => {
        const mesh = pools.current;
        if (!mesh) return;
        const m = new Matrix4();
        const all: Pool[] = [...lamps.map((l): Pool => [l.x, POOL_Y, l.z, POOL_DIAMETER, TINT.warm]), ...more.pools];
        all.forEach(([x, y, z, d, tint], i) => {
            mesh.setMatrixAt(i, m.compose(new Vector3(x, y, z), ZERO, new Vector3(d, 1, d)));
            mesh.setColorAt(i, tint);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }, [lamps, assets]);
    useEffect(
        () => () => {
            assets.haloTexture.dispose();
            assets.poolTexture.dispose();
            assets.geometry.dispose();
        },
        [assets],
    );
    useFrame((_, dt) => {
        const b = (blend.current = stepBlend(blend.current, night, still, Math.min(dt, 0.1)));
        if (haloMaterial.current) haloMaterial.current.opacity = b;
        if (poolMaterial.current) poolMaterial.current.opacity = b * 0.7;
        if (halos.current) halos.current.visible = b > 0.01;
        if (pools.current) pools.current.visible = b > 0.01;
    });
    return (
        <>
            <points ref={halos} geometry={assets.geometry} frustumCulled={false} raycast={() => null}>
                <pointsMaterial ref={haloMaterial} map={assets.haloTexture} vertexColors size={3.4} sizeAttenuation transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} opacity={0} />
            </points>
            <instancedMesh ref={pools} args={[POOL_PLANE, undefined, lamps.length + more.pools.length]} frustumCulled={false} raycast={() => null}>
                <meshBasicMaterial ref={poolMaterial} map={assets.poolTexture} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} opacity={0} polygonOffset polygonOffsetFactor={-2} />
            </instancedMesh>
        </>
    );
}
