import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, MeshLambertMaterial, SRGBColorSpace, type Mesh } from "three";
import { withWorldShader } from "./worldShader";

/**
 * Walls with windows that light up at night, for one draw call a building (The Star, the airport). Everything
 * glazed shares one picture, drawn twice: as it looks by day, and only what shines after dark, on black.
 */

/** Where something is in the picture, in its pixels. */
export type Region = readonly [x: number, y: number, w: number, h: number];

/** An empty picture and the tools to draw it. `ground` is what shows between the regions by day. */
export function picture(width: number, height: number, night: boolean, ground: string) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const g = c.getContext("2d")!;
    // Seeded, and drawn in the same order both times, so the panes that light up are panes by day too.
    let seed = 11;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const fill = (color: string | CanvasGradient, x: number, y: number, w: number, h: number) => {
        g.fillStyle = color;
        g.fillRect(x, y, w, h);
    };
    fill(night ? "#000" : ground, 0, 0, width, height);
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
    const texture = () => {
        const t = new CanvasTexture(c);
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = 8;
        return t;
    };
    return { g, rand, fill, panes, texture };
}

/** The glass that wears both pictures; the night's shows only as the lights come on. `glsl` may change `totalEmissiveRadiance` first. */
export function nightGlass(draw: (night: boolean) => CanvasTexture, glsl = ""): MeshLambertMaterial {
    const material = withWorldShader(new MeshLambertMaterial({ map: draw(false), emissiveMap: draw(true), emissive: "#ffffff", emissiveIntensity: 0 }));
    const world = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
        world.call(material, shader, renderer);
        shader.fragmentShader = shader.fragmentShader
            .replace("varying float vGlow;", "varying float vGlow;\nuniform float uTime;")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
    ${glsl}
    // A lit pane hides the glass it is in: moonlit blue added to a warm lamp came out pink.
    diffuseColor.rgb *= 1.0 - min(1.0, totalEmissiveRadiance.r);`);
    };
    material.customProgramCacheKey = () => `world-glass${glsl}`;
    return material;
}

/** For the mesh that wears it: its lights come on and go off in the same 1.2 s as the sky's (Lighting.tsx), or at once under reduced motion. */
export function useNightGlow(night: boolean, still: boolean): RefObject<Mesh | null> {
    // The material is reached through its mesh, never changed from the memo that made it.
    const ref = useRef<Mesh>(null);
    const blend = useRef(night ? 1 : 0);
    useFrame((_, dt) => {
        const goal = night ? 1 : 0;
        const step = Math.min(dt, 0.1) / 1.2;
        blend.current = still ? goal : blend.current + Math.max(-step, Math.min(step, goal - blend.current));
        if (ref.current) (ref.current.material as MeshLambertMaterial).emissiveIntensity = blend.current;
    });
    return ref;
}
