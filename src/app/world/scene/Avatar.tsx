"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { AnimationMixer, Mesh, MeshLambertMaterial, Vector3, type AnimationAction, type Group, type Texture } from "three";
import { GALLERY_INDOORS } from "../gallery";
import { normaliseBoneScale } from "./clipScale";
import { RUN_SPEED, WALK_SPEED, type Motion } from "./input";

const AVATAR_URL = "/world/steven.glb";
const FADE_SECONDS = 0.14;
/**
 * Indoors (the open Gallery, WORLD2.md §13) the room is unlit and bright, but he takes the scene's
 * light, and the roof puts him in shadow: he'd stand there darker than the walls. So his own texture
 * also lights him a little there, eased in and out at the door. A uniform, so nothing recompiles.
 */
const INDOOR_GLOW = 0.45;
const at = new Vector3();
/**
 * Diorama figures are drawn a little larger than life so they read at a distance. At 1.2 he
 * stands ~2 m against Kenney's ~2.5 m doors: still plausibly a person, no longer a speck.
 */
const FIGURE_SCALE = 1.2;
/**
 * How fast each clip carries him at its authored rate, at rig scale: twice the feet's largest
 * fore-aft separation per cycle, over the cycle's length. Measured from steven.glb on 11 Nov 2026
 * (Walk 0.653 m over 1.067 s, Run 0.804 m over 0.667 s). Playing a clip at ground speed over this
 * keeps the feet from sliding.
 */
const CLIP_SPEED = { Walk: 1.22, Run: 2.41 } as const;
const CLIP_RATE = {
    Idle: 1,
    Walk: WALK_SPEED / (CLIP_SPEED.Walk * FIGURE_SCALE),
    Run: RUN_SPEED / (CLIP_SPEED.Run * FIGURE_SCALE),
} as const;

/**
 * Steven: the DECO7381 avatar, rigged at 1.72 m. Adapted from Team 41's `StevenCharacter.tsx`,
 * with permission (WORLD.md §9). Same clip cross-fade and the same "hidden until posed" rule;
 * what changed:
 *
 * - One file. `npm run world:avatar` packs the mesh and the Idle, Walk and Run clips into
 *   public/world/steven.glb, instead of four GLBs that each carried the mesh.
 * - Simple, not PBR (§6: bring the avatar down to the world's style). The 256 px texture goes on
 *   a `MeshLambertMaterial`, like the kit, and he takes the scene's light and shadow (WORLD2.md D2).
 * - drei's `useGLTF`/`useAnimations` are replaced by R3F's `useLoader` and a plain
 *   `AnimationMixer`, so drei stays out of the bundle.
 * - The fixed rig body: no sizing for whoever is walking.
 * - Indoors he is lit a little by his own texture (INDOOR_GLOW).
 */
export default function Avatar({ motion, still }: { motion: RefObject<Motion>; still: boolean }) {
    const gltf = useLoader(GLTFLoader, AVATAR_URL, (loader) => {
        loader.setMeshoptDecoder(MeshoptDecoder);
    });
    const root = useRef<Group>(null);
    const current = useRef<Motion["state"]>("Idle");
    const glow = useRef(0);

    const model = useMemo(() => {
        // SkeletonUtils.clone: the loader caches the parsed file, and a skinned mesh needs its
        // own skeleton to animate independently of that cached copy.
        const m = clone(gltf.scene);
        m.traverse((o) => {
            if (!(o instanceof Mesh)) return;
            const src = o.material as { map?: Texture | null };
            // The emissive map is set from the start (at no strength), so turning it up indoors
            // changes a uniform rather than the program.
            o.material = new MeshLambertMaterial({ map: src.map ?? null, emissive: 0xffffff, emissiveMap: src.map ?? null, emissiveIntensity: 0 });
            o.receiveShadow = true;
            o.raycast = () => {};
            // A skinned mesh's bounds are its bind pose; walking can take it outside them.
            o.frustumCulled = false;
        });
        return m;
    }, [gltf]);

    const { mixer, actions } = useMemo(() => {
        const mx = new AnimationMixer(model);
        const acts: Partial<Record<Motion["state"], AnimationAction>> = {};
        for (const source of gltf.animations) {
            const clip = source.clone();
            // The Idle clip keys Hips.scale at 1.177; without this he grows 18 cm when he stops.
            clip.tracks = normaliseBoneScale(clip.tracks);
            acts[clip.name as Motion["state"]] = mx.clipAction(clip);
        }
        return { mixer: mx, actions: acts };
    }, [gltf, model]);

    useEffect(() => {
        actions.Idle?.reset().play();
        current.current = "Idle";
        return () => {
            mixer.stopAllAction();
        };
    }, [actions, mixer]);

    useFrame((_, dt) => {
        const next = still ? "Idle" : motion.current.state;
        if (next !== current.current) {
            actions[current.current]?.fadeOut(FADE_SECONDS);
            actions[next]?.reset().fadeIn(FADE_SECONDS).play();
            current.current = next;
        }
        actions[current.current]?.setEffectiveTimeScale(CLIP_RATE[current.current] * (current.current === "Idle" ? 1 : motion.current.pace));
        // Reduced motion: he holds the first frame of Idle (§10: "the avatar stays in idle").
        mixer.update(still ? 0 : dt);
        // Hidden until the mixer has posed him, so he never flashes in the bind (A-) pose.
        if (root.current && !root.current.visible && actions.Idle?.isRunning()) root.current.visible = true;

        if (!GALLERY_INDOORS.length || !root.current) return;
        root.current.getWorldPosition(at);
        const inside = GALLERY_INDOORS.some((r) => at.x > r.minX && at.x < r.maxX && at.z > r.minZ && at.z < r.maxZ);
        const goal = inside ? INDOOR_GLOW : 0;
        if (glow.current === goal) return;
        glow.current = still || Math.abs(goal - glow.current) < 0.01 ? goal : glow.current + (goal - glow.current) * Math.min(1, dt * 4);
        model.traverse((o) => {
            if (o instanceof Mesh) (o.material as MeshLambertMaterial).emissiveIntensity = glow.current;
        });
    });

    return (
        <group ref={root} visible={false} scale={FIGURE_SCALE}>
            <primitive object={model} />
        </group>
    );
}
