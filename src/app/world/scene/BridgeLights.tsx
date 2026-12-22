"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
    AdditiveBlending,
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    CanvasTexture,
    Color,
    InstancedBufferAttribute,
    MeshBasicMaterial,
    Object3D,
    PlaneGeometry,
    PointsMaterial,
    RepeatWrapping,
    SRGBColorSpace,
    type InstancedMesh,
    type Mesh,
    type Points,
} from "three";
import { BRIDGE, WATER_LEVEL, chordAt } from "../land";

/**
 * The Story Bridge at night: strings of lamps along both trusses' top edges and both sides of the deck, running
 * through the rainbow with the colours flowing along the bridge, and their light on the river below. Moved here
 * from the old bridge (27 Nov 2026) and fitted to the new one's curve. Under reduced motion the lamps are lit and the
 * colours hold still.
 *
 * Its own file, fetched the first time night falls (StoryBridge.tsx). Draw calls: the lamps (instanced), their
 * halos (points) and the light on the water.
 */
/** How far apart the lamps are, how fast the colours flow (rounds a second), and how many rainbows fit on the bridge. */
const STEP = 0.42;
const FLOW = 0.12;
const RAINBOWS = 1.4;

/** Each lamp's place, and how far along the bridge it is (0…1). */
function lampPoints(): { x: number; y: number; z: number; s: number }[] {
    const { x, z0, z1, half, path } = BRIDGE;
    const count = Math.round((z1 - z0) / STEP);
    return [-1, 1].flatMap((side) =>
        Array.from({ length: count + 1 }, (_, i) => {
            const s = i / count;
            const z = z0 + s * (z1 - z0);
            return [
                { x: x + side * (half + 0.02), y: chordAt(z) + 0.22, z, s },
                { x: x + side * (half + path + 0.26), y: -0.12, z, s },
            ];
        }).flat(),
    );
}

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
}

/** The light on the water, from cliff to cliff, with each colour under the lamps that have it. */
const WATER = (() => {
    const { z0, z1, pierA, pierB } = BRIDGE;
    const length = 25;
    const mid = (pierA + pierB) / 2;
    const repeat = (RAINBOWS * length) / (z1 - z0);
    return { length, mid, repeat, start: 1 - repeat - (RAINBOWS * (mid - length / 2 - z0)) / (z1 - z0) };
})();

/** The lamps' light on the water: rainbow bands along the bridge, broken into streaks, fading out to the sides. */
function reflectionTexture(): CanvasTexture {
    const t = canvas(128, 256, (g) => {
        for (let y = 0; y < 256; y++) {
            g.fillStyle = `hsl(${(y / 256) * 360}, 95%, ${y % 6 < 3 ? 60 : 46}%)`;
            g.fillRect(0, y, 128, 1);
        }
        g.globalCompositeOperation = "destination-in";
        const fade = g.createLinearGradient(0, 0, 128, 0);
        for (const [at, a] of [[0, 0], [0.22, 0.75], [0.5, 1], [0.78, 0.75], [1, 0]]) fade.addColorStop(at, `rgba(0,0,0,${a})`);
        g.fillStyle = fade;
        g.fillRect(0, 0, 128, 256);
    });
    t.wrapT = RepeatWrapping;
    t.repeat.y = WATER.repeat;
    return t;
}

/** A soft white glow; the halos tint it per lamp. */
const haloTexture = () =>
    canvas(64, 64, (g) => {
        const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, "rgba(255,255,255,1)");
        r.addColorStop(0.25, "rgba(255,255,255,0.55)");
        r.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 64, 64);
    });

const glowing = { transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, toneMapped: false } as const;

export default function BridgeLights({ night, still }: { night: boolean; still: boolean }) {
    const lamps = useMemo(() => lampPoints(), []);
    const assets = useMemo(() => {
        const halo = new BufferGeometry();
        halo.setAttribute("position", new BufferAttribute(new Float32Array(lamps.flatMap(({ x, y, z }) => [x, y, z])), 3));
        halo.setAttribute("color", new BufferAttribute(new Float32Array(lamps.length * 3), 3));
        return {
            lamp: new BoxGeometry(0.2, 0.2, 0.2),
            lampMaterial: new MeshBasicMaterial({ toneMapped: false }),
            halo,
            haloMaterial: new PointsMaterial({ ...glowing, map: haloTexture(), size: 1.5, sizeAttenuation: true, vertexColors: true }),
            water: new PlaneGeometry(26, WATER.length).rotateX(-Math.PI / 2).translate(BRIDGE.x + 2, WATER_LEVEL + 0.12, WATER.mid),
            waterMaterial: new MeshBasicMaterial({ ...glowing, map: reflectionTexture() }),
        };
    }, [lamps]);
    const lampRef = useRef<InstancedMesh>(null);
    const haloRef = useRef<Points>(null);
    const waterRef = useRef<Mesh>(null);
    const blend = useRef(still && night ? 1 : 0);
    const colour = useMemo(() => new Color(), []);

    useEffect(() => {
        const m = lampRef.current;
        if (!m) return;
        const o = new Object3D();
        lamps.forEach(({ x, y, z }, i) => {
            o.position.set(x, y, z);
            o.updateMatrix();
            m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
        // The colour attribute exists before the material compiles its shader for it.
        if (!m.instanceColor) m.instanceColor = new InstancedBufferAttribute(new Float32Array(lamps.length * 3), 3);
        (m.material as MeshBasicMaterial).needsUpdate = true;
    }, [lamps]);

    useFrame((state, dt) => {
        const goal = night ? 1 : 0;
        // The same 1.2 s as the lights (Lighting.tsx).
        const step = Math.min(dt, 0.1) / 1.2;
        const b = (blend.current = still ? goal : blend.current + Math.max(-step, Math.min(step, goal - blend.current)));
        const [m, halo, water] = [lampRef.current, haloRef.current, waterRef.current];
        if (!m || !halo || !water) return;
        m.visible = halo.visible = water.visible = b > 0.01;
        if (!m.visible) return;
        const t = still ? 0 : state.clock.elapsedTime * FLOW;
        const tints = halo.geometry.getAttribute("color") as BufferAttribute;
        lamps.forEach(({ s }, i) => {
            colour.setHSL((((s * RAINBOWS - t) % 1) + 1) % 1, 0.95, 0.58).multiplyScalar(b);
            m.setColorAt(i, colour);
            tints.setXYZ(i, colour.r, colour.g, colour.b);
        });
        m.instanceColor!.needsUpdate = true;
        tints.needsUpdate = true;
        (halo.material as PointsMaterial).opacity = b * 0.9;
        const light = water.material as MeshBasicMaterial;
        light.opacity = b * 0.4;
        if (light.map) light.map.offset.y = WATER.start + t;
    });

    return (
        <group userData={{ dynamic: true }}>
            <instancedMesh ref={lampRef} args={[assets.lamp, assets.lampMaterial, lamps.length]} frustumCulled={false} raycast={() => null} />
            <points ref={haloRef} geometry={assets.halo} material={assets.haloMaterial} raycast={() => null} />
            <mesh ref={waterRef} geometry={assets.water} material={assets.waterMaterial} raycast={() => null} />
        </group>
    );
}
