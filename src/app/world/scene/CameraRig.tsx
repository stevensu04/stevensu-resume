"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Euler, Fog, PerspectiveCamera, Quaternion, Spherical, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { framing, labelPoint, type Location } from "./locations";
import { BRISBANE, SOUTH_ISLAND, TAIPEI } from "../land";
import { isWall, type Nav } from "./nav";
import { PLANE, carrier, type RideState } from "./ride";

/**
 * The one camera (WORLD2.md §5, decision D3). It never remounts; every change of view is a flight.
 *
 * - **Global view** (Phase 2): a narrow-FOV perspective (24°, so the island reads as a model) on
 *   three's own `OrbitControls`. Drag turns the island, right-drag (two fingers) moves it, the wheel or
 *   a pinch zooms (through `dolly`, so the page can scroll at the limits). Pitch is held between ~24°
 *   and ~64° from straight down, and the aim point can't leave the island.
 * - **Explore** (Phase 3, decision D1): **first person** at Steven's eye, 1.6 m up, 70° FOV; or, on V,
 *   a close **third person** chase camera behind him that pulls in rather than pass through a wall.
 *   Both share one yaw and pitch, driven by the mouse, touch or arrow keys (`look`, `setTurn`).
 *
 * A flight eases aim point, distance, pitch, azimuth and FOV together over ~1.1 s (a cut under reduced
 * motion), so Global view swoops down into Steven's eyes and back out. A light fog fades in at eye
 * level only (the far edge of a small island is close, and fog hides it kindly); it costs no recompile,
 * because the fog always exists and only its distances move.
 *
 * **Riding** (ride.ts): when Steven boards a bus the camera flies into the car, and while he rides the
 * look turns with the bus (its heading is added to the yaw each frame), so a corner swings the view
 * the way it would in a seat. Getting off flies back out. Third person circles the bus, further back.
 * In the plane's window seat it starts looking out of the window, and the view tilts with the plane, so
 * the cabin stays level and the horizon doesn't. Boarding and landing are cuts, behind Scene's veil.
 *
 * **Taipei** (WORLD2.md §14): Explore crosses to the other island in one leap (`leap`), a longer flight
 * that rises over the water and comes down in his eyes, or behind him, over there.
 */
export type Mode = "global" | "explore";
export type View = "first" | "third";
export type CameraRequest = { n: number; kind: "home" | "focus" | "global" | "explore" | "turn"; location?: Location | null; quarter?: 1 | -1 };
/** What Scene asks of the rig between frames. */
export type RigApi = {
    /** Zoom by a factor; false at a limit (or in first person), so the wheel scrolls the page. */
    dolly: (factor: number) => boolean;
    /** Look around in Explore: radians of yaw (right is positive) and pitch (up is positive). */
    look: (yaw: number, pitch: number) => void;
    /** Keyboard turning in Explore: −1, 0 or 1 (held arrow keys). */
    setTurn: (rate: number) => void;
    /**
     * Steven is about to be set down on the other island: fly after him, to land facing `yaw`. Call it before he
     * moves. `cut` is there at once. Returns how long it takes, in seconds.
     */
    leap: (yaw: number, cut?: boolean) => number;
};

export const FOV = 24;
const FOV_FIRST = 70;
const FOV_THIRD = 58;
const EYE = 1.6;
const DEFAULT_AZIMUTH = Math.PI / 4; // from the south-east, like every view since v1
const ISO_POLAR = Math.PI / 2 - Math.atan(1 / Math.SQRT2); // 54.7° from straight down
const POLAR_MIN = 0.42;
const POLAR_MAX = 1.12;
const PITCH_LIMIT = 1.0; // ±57° at eye level
const FLIGHT_SECONDS = 1.1;
/** A leap between the islands: how long, how high over the straight line, and how far it looks down on the way. */
const LEAP = { seconds: 2.4, lift: 46, dip: 0.5 };
const CHASE_DISTANCE = 5.5;
/** Third person while riding: far enough back to take in the whole car. */
const RIDE_CHASE_DISTANCE = 12;
/** And the whole plane. */
const PLANE_CHASE_DISTANCE = 30;
/** From the window seat: out of the window, a little ahead of straight across, and down. Radians. */
const SEAT_LOOK = { yaw: 1.3, pitch: -0.16 };
/** The seat's field of view on a tall screen, where the usual one is too narrow to show the window. */
const FOV_SEAT_TALL = 88;
const TURN_SPEED = 1.9; // rad/s for held arrow keys
/**
 * What the home view aims at. On a wide screen the islands sit right of the middle, because the welcome
 * card is on the left; on a tall one Brisbane is centred, and Taipei stands behind it at the edge.
 */
const HOME_AIM = { wide: new Vector3(-23, -1, 86), tall: new Vector3(-4, -1, 66) };
/** Half of what the home view must fit, metres: up and down, and across (wide screens, tall ones). */
const HOME_FIT = { v: 98, wide: 127, tall: 111 };
/**
 * A stop's name has to come below the controls at the top: over a tall screen, and on one too narrow for the building
 * to stand to the right of them (`narrow`, its width). Their height is measured, because they wrap on a narrow phone;
 * `name` is what the name itself needs under them, pixels.
 */
const CLEAR = { name: 16, narrow: 1060 };
/**
 * How far the camera stands back from a stop, times its usual distance: `sheet` over a phone's bottom sheet. Beside the
 * panel, `tall` for each time the view is as high as what is left of its width, so a building fits an upright tablet too.
 */
const BACK = { sheet: 1.25, tall: 0.64 };
/** The aim point stays over the islands. */
const AIM_BOUNDS = { minX: -116, maxX: 56, minZ: -45, maxZ: 156, maxY: 12 };
/** Global view has no fog; at eye level it starts 70 m out. */
const FOG_COLOUR = "#e4ebf0";

type Pose = { target: Vector3; r: number; polar: number; az: number; fov: number };
/**
 * A flight under way. `pose` is the last one drawn, so a request mid-flight starts from what is on
 * screen. `spin`, on a quarter turn, is the exact azimuth change: quick presses add up past half a
 * turn, which the usual shortest way round would undo. `leap` rises on the way (between the islands).
 */
type Flight = { from: Pose; to: () => Pose; t: number; pose?: Pose; spin?: number; leap?: boolean };

/** A label's place last frame: its offset from its own spot, and the one it is sliding to. */
type Spot = { dx: number; dy: number; tx: number; ty: number };

const scratch = { offset: new Vector3(), sph: new Spherical(), v: new Vector3(), right: new Vector3(), up: new Vector3(), dir: new Vector3() };
const LEVEL = new Quaternion();
const [tilted, level] = [new Quaternion(), new Quaternion()];
const euler = new Euler();
/** From level to how the plane lies, as Airfield.tsx turns it: its nose is +x, and `heading` a camera's yaw. */
function planeTilt({ heading, pitch, bank }: RideState): Quaternion {
    tilted.setFromEuler(euler.set(bank, Math.PI / 2 + heading, pitch, "YZX"));
    return tilted.multiply(level.setFromEuler(euler.set(0, Math.PI / 2 + heading, 0, "YZX")).invert());
}

export default function CameraRig({
    mode,
    view,
    request,
    player,
    navRef,
    rideRef,
    zoomRef,
    lookAt,
    still,
    poster,
    panelOpen,
    panelRef,
    topRef,
    viewAzimuthRef,
    apiRef,
    locations,
    labels,
    leaders,
}: {
    mode: Mode;
    view: View;
    /** A new `n` starts a flight. */
    request: CameraRequest | null;
    /** Steven: Explore's eye and chase target. */
    player: RefObject<Vector3>;
    /** The walk grid, so the chase camera doesn't back through a wall. */
    navRef: RefObject<Nav | null>;
    /** What he is aboard, and which way it faces (ride.ts). */
    rideRef: RefObject<RideState>;
    /** Third person's zoom: the chase distance is CHASE_DISTANCE / zoom. */
    zoomRef: RefObject<number>;
    /** Keyboard focus on an object (§10): Global view's aim eases there. */
    lookAt: RefObject<Vector3 | null>;
    still: boolean;
    /** `?poster`: the home view, frozen. */
    poster: boolean;
    /** The location panel is open: focus framing makes room for it. */
    panelOpen: boolean;
    /** The panel itself: whether it is beside the view or a sheet below it, and the room it leaves, are measured. */
    panelRef: RefObject<HTMLElement | null>;
    /** The controls over the top of the view, with their padding: a stop's name is framed below them. */
    topRef: RefObject<HTMLElement | null>;
    /** Written every frame: the azimuth the view faces, so walking is relative to it. */
    viewAzimuthRef: RefObject<number>;
    apiRef: RefObject<RigApi | null>;
    locations: Location[];
    /** Location labels (DOM), positioned here every frame. */
    labels: RefObject<Map<string, HTMLElement>>;
    /** The thin lines from moved labels to their buildings: one SVG path, redrawn with them. */
    leaders: RefObject<SVGPathElement | null>;
}) {
    const camera = useThree((s) => s.camera);
    const gl = useThree((s) => s.gl);
    const get = useThree((s) => s.get);
    const controls = useRef<OrbitControls | null>(null);
    const flight = useRef<Flight | null>(null);
    const spots = useRef(new Map<string, Spot>());
    // The mode the last frame was drawn in: a flight starts from what was on screen, even when the
    // mode prop has already moved on (switching mode sets both in one render).
    const drawnMode = useRef<Mode>("global");
    // Explore's look: the azimuth faced (walking away from the camera is (−sin, −cos)) and the pitch.
    const look = useRef({ yaw: DEFAULT_AZIMUTH, pitch: -0.08, turn: 0, pending: 0 });
    // What carried Steven last frame (−1 on foot), and the heading it faced, to turn the look with it.
    const rode = useRef({ by: -1, heading: 0 });
    // How far the view is tipped over: with the plane, from its seat, and upright again soon after.
    const tilt = useRef(new Quaternion());
    // Latest props for the frame loop and the request handler.
    const live = useRef({ mode, view, still, poster, panelOpen });
    useEffect(() => {
        live.current = { mode, view, still, poster, panelOpen };
    }, [mode, view, still, poster, panelOpen]);

    // The fog is always there (no shader recompiles); only its distances change with the view.
    useEffect(() => {
        const { scene } = get();
        const previous = scene.fog;
        scene.fog = new Fog(FOG_COLOUR, 1e4, 2e4);
        return () => void (scene.fog = previous);
    }, [get]);

    // Orbit controls: created once, enabled only in Global view and never mid-flight.
    useEffect(() => {
        const c = new OrbitControls(camera, gl.domElement);
        c.enableZoom = false; // Scene handles the wheel and pinch, so the page can scroll at the limits
        c.enableDamping = !still;
        c.dampingFactor = 0.08;
        c.rotateSpeed = 0.55;
        c.panSpeed = 0.9;
        c.screenSpacePanning = false; // pan across the ground, not up into the sky
        c.minPolarAngle = POLAR_MIN;
        c.maxPolarAngle = POLAR_MAX;
        c.target.copy(homeAim(camera as PerspectiveCamera));
        // Open on the home view, exactly the poster's framing, so the swap from poster to scene is seamless.
        apply(camera as PerspectiveCamera, { target: homeAim(camera as PerspectiveCamera), r: homeDistance(camera as PerspectiveCamera), polar: ISO_POLAR, az: DEFAULT_AZIMUTH, fov: FOV });
        c.update();
        controls.current = c;
        return () => {
            c.dispose();
            controls.current = null;
        };
    }, [camera, gl, still]);

    /**
     * The camera's pose right now. Mid-flight, the pose last drawn: its aim is still on the island, so
     * a quarter turn pressed mid-flight turns round the island, not round the lens. Otherwise Global
     * view aims at the orbit's target, and Explore one metre along its view.
     */
    const currentPose = (): Pose => {
        const f = flight.current;
        if (f) {
            const p = f.pose ?? f.from;
            return { ...p, target: p.target.clone() };
        }
        const cam = camera as PerspectiveCamera;
        const aim = drawnMode.current === "global" && controls.current ? controls.current.target : cam.getWorldDirection(scratch.dir).add(cam.position);
        scratch.sph.setFromVector3(scratch.offset.copy(cam.position).sub(aim));
        return { target: aim.clone(), r: scratch.sph.radius, polar: scratch.sph.phi, az: scratch.sph.theta, fov: cam.fov };
    };

    /** First person: the eye, looking along yaw and pitch. Third: behind and a little above him. */
    const explorePose = (): Pose => {
        const { yaw, pitch } = look.current;
        const p = player.current;
        if (live.current.view === "first") {
            const eye = new Vector3(p.x, p.y + EYE, p.z); // p.y is the bus floor while he rides
            const dir = forward(yaw, pitch, scratch.dir);
            const fov = rideRef.current.seat && (camera as PerspectiveCamera).aspect < 1 ? FOV_SEAT_TALL : FOV_FIRST;
            return { target: eye.add(dir), r: 1, polar: Math.PI / 2 + pitch, az: yaw, fov };
        }
        const polar = Math.min(Math.max(Math.PI / 2 + pitch - 0.32, 0.5), 2.0);
        const by = carrier(rideRef.current);
        const riding = by >= 0;
        let r = (by === PLANE ? PLANE_CHASE_DISTANCE : riding ? RIDE_CHASE_DISTANCE : CHASE_DISTANCE) / zoomRef.current;
        // Pull in rather than back through a wall: walk the line behind him on the walk grid.
        const nav = riding ? null : navRef.current;
        if (nav) {
            const back = Math.sin(polar);
            for (let d = 0.6; d <= r; d += 0.25) {
                if (isWall(nav, p.x + Math.sin(yaw) * d * back, p.z + Math.cos(yaw) * d * back)) {
                    r = Math.max(d - 0.4, 1.4);
                    break;
                }
            }
        }
        return { target: new Vector3(p.x, p.y + 1.45, p.z), r, polar, az: yaw, fov: FOV_THIRD };
    };

    const homePose = (az = DEFAULT_AZIMUTH): Pose => ({ target: homeAim(camera as PerspectiveCamera, az), r: homeDistance(camera as PerspectiveCamera), polar: ISO_POLAR, az, fov: FOV });

    const focusPose = (l: Location, from: Pose): Pose => {
        const f = framing(l);
        const polar = from.fov > 40 ? ISO_POLAR : Math.min(Math.max(from.polar, 0.78), 1.0);
        const cam = camera as PerspectiveCamera;
        const { clientWidth: w, clientHeight: h } = gl.domElement;
        // What is left of the panel: all but nothing when it is a sheet, which reaches from side to side.
        const left = panelRef.current?.offsetLeft ?? w;
        const beside = left > w / 5;
        const pose = { target: new Vector3(f.x, f.y, f.z), r: f.distance * (beside ? Math.max(1, (BACK.tall * h) / left) : BACK.sheet), polar, az: from.az, fov: FOV };
        // Make room for the panel: aim to one side (panel on the right) or below (phone sheet).
        if (live.current.panelOpen) {
            const tan = Math.tan(((FOV / 2) * Math.PI) / 180);
            const halfH = pose.r * tan;
            basis(pose);
            if (beside) pose.target.addScaledVector(scratch.right, halfH * cam.aspect * Math.max(0.32, 1 - left / w));
            else pose.target.addScaledVector(scratch.up, -halfH * 0.38);
            // And for the controls: if its name would come up under them, everything moves down.
            if (!beside || w < CLEAR.narrow) {
                const back = scratch.v.setFromSphericalCoords(1, pose.polar, pose.az);
                const name = scratch.offset.set(...labelPoint(l)).sub(pose.target);
                const near = pose.r - name.dot(back); // its distance, along the view
                const over = name.dot(scratch.up) - (1 - (2 * ((topRef.current?.offsetHeight ?? 0) + CLEAR.name)) / h) * near * tan;
                if (over > 0) pose.target.addScaledVector(scratch.up, over);
                // The aim has a ceiling (AIM_BOUNDS): slide it down the line of sight, which leaves the picture as it is.
                const high = Math.max(0, pose.target.y - AIM_BOUNDS.maxY) / back.y;
                pose.target.addScaledVector(back, -high);
                pose.r += high;
            }
        }
        return pose;
    };

    useEffect(() => {
        apiRef.current = {
            dolly: (factor) => {
                const c = controls.current;
                if (!c || flight.current) return false;
                if (live.current.mode === "explore") {
                    if (live.current.view === "first") return false;
                    const next = Math.min(Math.max(zoomRef.current * factor, 0.6), 1.8);
                    if (Math.abs(next - zoomRef.current) < 1e-4) return false;
                    zoomRef.current = next;
                    return true;
                }
                const cam = camera as PerspectiveCamera;
                const offset = scratch.offset.copy(cam.position).sub(c.target);
                const r = offset.length();
                const next = Math.min(Math.max(r / factor, 32), homeDistance(cam) * 1.3);
                if (Math.abs(next - r) < 0.01) return false;
                cam.position.copy(c.target).addScaledVector(offset.normalize(), next);
                c.update();
                return true;
            },
            look: (yaw, pitch) => {
                const l = look.current;
                l.yaw -= yaw; // turning right lowers the azimuth (see `forward`)
                l.pitch = Math.min(Math.max(l.pitch + pitch, -PITCH_LIMIT), PITCH_LIMIT);
            },
            setTurn: (rate) => void (look.current.turn = rate),
            leap: (yaw, cut) => {
                const from = currentPose();
                Object.assign(look.current, { yaw, pitch: -0.05, pending: 0 });
                flight.current = { from, to: explorePose, t: cut ? LEAP.seconds : 0, leap: true };
                // If he came straight off a bus, its own flight back to the street must not replace this one.
                rode.current.by = carrier(rideRef.current);
                if (cut) tilt.current.identity();
                return live.current.still || cut ? 0 : LEAP.seconds;
            },
        };
        return () => {
            apiRef.current = null;
        };
        // currentPose and explorePose read refs only.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [apiRef, camera, zoomRef]);

    // A request starts a flight from wherever the camera is now.
    useEffect(() => {
        if (!request) return;
        const from = currentPose();
        let to: () => Pose;
        let spin: number | undefined;
        if (request.kind === "home") to = () => homePose();
        else if (request.kind === "turn") {
            if (live.current.mode === "explore") {
                // A quarter turn in Explore eases the look round rather than flying.
                look.current.pending += -(request.quarter ?? 1) * (Math.PI / 2);
                return;
            }
            // Mid-flight, turn on from where that flight lands, so each press adds a quarter.
            const f = flight.current;
            const dest = f ? f.to() : from;
            const left = f ? (f.spin !== undefined ? dest.az - from.az : wrap(dest.az - from.az)) : 0;
            spin = left + (request.quarter ?? 1) * (Math.PI / 2);
            // From far out, keep all three islands in view; closer in, turn round what is being looked at.
            const cam = camera as PerspectiveCamera;
            const far = dest.r > homeDistance(cam) * 0.85;
            const goal = { ...dest, target: far ? homeAim(cam, dest.az + (request.quarter ?? 1) * (Math.PI / 2)) : dest.target.clone(), az: from.az + spin };
            to = () => goal;
        } else if (request.kind === "explore") {
            // Step into his eyes facing the way the overview looked, level.
            look.current.yaw = from.az;
            look.current.pitch = -0.08;
            to = explorePose;
        } else if (request.kind === "focus" && request.location) {
            const goal = focusPose(request.location, from);
            to = () => goal;
        } else {
            // "global": back to the overview (keeping the azimuth), or to the selected location.
            const goal = request.location ? focusPose(request.location, from) : homePose(from.az);
            to = () => goal;
        }
        flight.current = { from, to, t: 0, spin };
        if (controls.current) controls.current.enabled = false;
        // currentPose and the pose builders read refs only; the request is what starts a flight.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [request]);

    useFrame((state, delta) => {
        const cam = state.camera as PerspectiveCamera;
        const c = controls.current;
        const { mode: m, still: s, poster: p } = live.current;
        const dt = Math.min(delta, 0.1);

        // Steven boarded or stepped off a bus: fly between the street and the seat. On boarding the look
        // starts facing the way the bus goes; while aboard it turns with the bus.
        const ride = rideRef.current;
        const by = carrier(ride);
        if (by === PLANE && rode.current.by !== PLANE) {
            Object.assign(look.current, { yaw: ride.heading - ride.seat * SEAT_LOOK.yaw, pitch: SEAT_LOOK.pitch, pending: 0 });
            flight.current = null;
        } else if (by !== rode.current.by && rode.current.by !== PLANE && m === "explore" && !p) {
            const from = currentPose();
            if (by >= 0) {
                look.current.yaw = ride.heading;
                look.current.pitch = -0.05;
                look.current.pending = 0;
            }
            flight.current = { from, to: explorePose, t: 0 };
            if (c) c.enabled = false;
        }
        if (by >= 0 && by === rode.current.by) {
            look.current.yaw += wrap(ride.heading - rode.current.heading);
        }
        rode.current = { by, heading: ride.heading };

        // Explore's held-key turning and eased quarter turns.
        const l = look.current;
        l.yaw -= l.turn * TURN_SPEED * dt;
        if (l.pending) {
            const step = s ? l.pending : l.pending * Math.min(1, dt * 7);
            l.yaw += step;
            l.pending = Math.abs(l.pending - step) < 1e-3 ? 0 : l.pending - step;
        }

        if (p) {
            apply(cam, homePose());
            if (c) c.enabled = false;
        } else if (flight.current) {
            const f = flight.current;
            f.t += dt;
            const k = s ? 1 : ease(Math.min(f.t / (f.leap ? LEAP.seconds : FLIGHT_SECONDS), 1));
            const pose = mix(f.from, f.to(), k, f.spin);
            if (f.leap) {
                const up = Math.sin(Math.PI * k);
                pose.target.y += LEAP.lift * up;
                pose.polar -= LEAP.dip * up;
            }
            f.pose = pose;
            apply(cam, pose);
            if (k >= 1) {
                flight.current = null;
                if (m === "global" && c) {
                    c.target.copy(pose.target);
                    c.enabled = true;
                    c.update();
                }
            }
        } else if (m === "global" && c) {
            c.enabled = true;
            // Keyboard focus (Tab): ease the aim towards the focused object.
            if (lookAt.current) {
                const before = scratch.v.copy(c.target);
                c.target.lerp(lookAt.current, s ? 1 : 1 - Math.exp(-4 * dt));
                cam.position.add(before.sub(c.target).negate());
            }
            c.update();
            // Keep the aim over the island.
            const t = c.target;
            const cx = Math.min(Math.max(t.x, AIM_BOUNDS.minX), AIM_BOUNDS.maxX);
            const cz = Math.min(Math.max(t.z, AIM_BOUNDS.minZ), AIM_BOUNDS.maxZ);
            const cy = Math.min(Math.max(t.y, -2), AIM_BOUNDS.maxY);
            if (cx !== t.x || cy !== t.y || cz !== t.z) {
                cam.position.x += cx - t.x;
                cam.position.y += cy - t.y;
                cam.position.z += cz - t.z;
                t.set(cx, cy, cz);
            }
        } else if (m === "explore") {
            if (c) c.enabled = false;
            const goal = explorePose();
            // First person answers at once; the chase camera eases a little, so it doesn't jitter.
            apply(cam, live.current.view === "first" || s ? goal : mix(currentPose(), goal, 1 - Math.exp(-14 * dt)));
        }

        // Tipped with the plane, about the eye. Out of the seat it comes upright within half a second.
        const lean = tilt.current;
        if (by === PLANE && m === "explore" && live.current.view === "first") lean.copy(planeTilt(ride));
        else if (lean.angleTo(LEVEL) < 1e-3) lean.identity();
        else lean.slerp(LEVEL, 1 - Math.exp(-9 * dt));
        cam.quaternion.premultiply(lean);

        // Eye level: tighter near plane (walls are close) and fog; Global view: neither.
        const eyeLevel = Math.min(Math.max((cam.fov - FOV) / (FOV_THIRD - FOV), 0), 1);
        const near = eyeLevel > 0.5 ? 0.15 : 1.5;
        if (cam.near !== near) {
            cam.near = near;
            cam.updateProjectionMatrix();
        }
        const fog = state.scene.fog as Fog | null;
        if (fog) {
            fog.near = eyeLevel > 0.01 ? 70 + (1e4 - 70) * (1 - eyeLevel) ** 3 : 1e4;
            fog.far = eyeLevel > 0.01 ? 260 + (2e4 - 260) * (1 - eyeLevel) ** 3 : 2e4;
        }

        drawnMode.current = flight.current ? "explore" : m; // mid-flight the aim is the view's, not the orbit's

        // Shared outputs: the azimuth the view faces (walking), and the labels.
        const dir = cam.getWorldDirection(scratch.dir);
        viewAzimuthRef.current = m === "explore" && !flight.current ? l.yaw : Math.atan2(-dir.x, -dir.z);
        // Labels: each building's spot on screen, then a place for its name (placeLabels).
        const items = locations.flatMap((loc) => {
            const el = labels.current.get(loc.id);
            if (!el) return [];
            const v = scratch.v.set(...labelPoint(loc)).project(cam);
            return [{ id: loc.id, el, x: (v.x * 0.5 + 0.5) * state.size.width, y: (-v.y * 0.5 + 0.5) * state.size.height, hidden: v.z > 1 }];
        });
        if (!items.length) spots.current.clear();
        const lines = placeLabels(items, spots.current, state.size, s ? 1 : Math.min(1, dt * 14));
        leaders.current?.setAttribute("d", lines);
    });

    return null;
}

/** The way a yaw and pitch look: walking "forward" goes (−sin yaw, −cos yaw), as the keyboard expects. */
function forward(yaw: number, pitch: number, out: Vector3): Vector3 {
    return out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
}

/** The middle of the three islands as seen from an azimuth: how far right, and how far away, on the ground. */
function middle(az: number): [number, number] {
    const across: number[] = [];
    const away: number[] = [];
    for (const o of [BRISBANE, SOUTH_ISLAND, TAIPEI])
        for (const x of [o.cx - o.hw, o.cx + o.hw])
            for (const z of [o.cz - o.hd, o.cz + o.hd]) {
                across.push(x * Math.cos(az) - z * Math.sin(az));
                away.push(-x * Math.sin(az) - z * Math.cos(az));
            }
    return [(Math.min(...across) + Math.max(...across)) / 2, (Math.min(...away) + Math.max(...away)) / 2];
}

/**
 * What the overview aims at from an azimuth: HOME_AIM from the default one, and from any other the point
 * that keeps the islands at the same place on screen (they don't lie evenly round any one spot).
 */
function homeAim(cam: PerspectiveCamera, az = DEFAULT_AZIMUTH): Vector3 {
    const aim = (cam.aspect < 1 ? HOME_AIM.tall : HOME_AIM.wide).clone();
    if (az === DEFAULT_AZIMUTH) return aim;
    const [a0, b0] = middle(DEFAULT_AZIMUTH);
    const [a1, b1] = middle(az);
    const a = aim.x * Math.cos(DEFAULT_AZIMUTH) - aim.z * Math.sin(DEFAULT_AZIMUTH) - a0 + a1;
    const b = -aim.x * Math.sin(DEFAULT_AZIMUTH) - aim.z * Math.cos(DEFAULT_AZIMUTH) - b0 + b1;
    return aim.set(a * Math.cos(az) - b * Math.sin(az), aim.y, -a * Math.sin(az) - b * Math.cos(az));
}

/** How far back the camera stands to see all three islands on this screen. */
function homeDistance(cam: PerspectiveCamera): number {
    const tanV = Math.tan(((FOV / 2) * Math.PI) / 180);
    return Math.max(HOME_FIT.v / tanV, (cam.aspect < 1 ? HOME_FIT.tall : HOME_FIT.wide) / (tanV * cam.aspect));
}

/* ---------------------------------------------------------------- the labels */

/** A label's height with the gap round it, pixels. */
const LABEL = { h: 25, gap: 4 };
/** Places to try for a label, nearest to its own first: up and to the sides, never down over its building. */
const TRIES: [number, number, number][] = [];
for (let y = 0; y <= 189; y += 13.5) for (let x = -168; x <= 168; x += 14) TRIES.push([x, -y, Math.hypot(x * 1.15, y)]);
TRIES.sort((a, b) => a[2] - b[2]);
/** How much nearer a new place must be, pixels, before a label leaves the one it has. */
const STICKY = 26;

/**
 * Thirteen names over three islands: each label floats over its own building if there is room, and
 * otherwise takes the nearest free place beside or above, with a thin line back to its building. The
 * nearest building to the camera chooses first. A label keeps its place until a clearly better one is
 * free, and slides to a new one, so turning the view doesn't make them jump.
 */
function placeLabels(
    items: { id: string; el: HTMLElement; x: number; y: number; hidden: boolean }[],
    spots: Map<string, Spot>,
    size: { width: number; height: number },
    follow: number,
): string {
    items.sort((a, b) => b.y - a.y);
    const placed: [number, number, number][] = [];
    let lines = "";
    for (const { id, el, x, y, hidden } of items) {
        el.style.visibility = hidden ? "hidden" : "";
        if (hidden) {
            spots.delete(id);
            continue;
        }
        const half = ((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 80) / 2;
        const fits = (dx: number, dy: number) => {
            const [lx, ly] = [x + dx, y + dy];
            // A label whose building is on screen stays on screen.
            if ((lx - half < 2 && x > half) || (lx + half > size.width - 2 && x < size.width - half) || (ly < LABEL.h && y > LABEL.h)) return false;
            return placed.every(([px, py, ph]) => Math.abs(px - lx) >= ph + half + LABEL.gap || Math.abs(py - ly) >= LABEL.h);
        };
        const last = spots.get(id);
        const best = TRIES.find(([dx, dy]) => fits(dx, dy)) ?? TRIES[0];
        const keep = last && best[2] > 0 && fits(last.tx, last.ty) && Math.hypot(last.tx * 1.15, last.ty) < best[2] + STICKY;
        const spot: Spot = last ?? { dx: best[0], dy: best[1], tx: best[0], ty: best[1] };
        if (!keep) [spot.tx, spot.ty] = best;
        spot.dx += (spot.tx - spot.dx) * follow;
        spot.dy += (spot.ty - spot.dy) * follow;
        spots.set(id, spot);
        placed.push([x + spot.tx, y + spot.ty, half]);
        el.style.transform = `translate3d(${(x + spot.dx).toFixed(1)}px, ${(y + spot.dy).toFixed(1)}px, 0)`;
        if (Math.hypot(spot.dx, spot.dy) > 9) lines += `M${x.toFixed(1)} ${(y + 5).toFixed(1)}L${(x + spot.dx).toFixed(1)} ${(y + spot.dy - 3).toFixed(1)}`;
    }
    return lines;
}

function apply(cam: PerspectiveCamera, pose: Pose) {
    cam.position.setFromSphericalCoords(pose.r, pose.polar, pose.az).add(pose.target);
    cam.lookAt(pose.target);
    if (Math.abs(cam.fov - pose.fov) > 0.01) {
        cam.fov = pose.fov;
        cam.updateProjectionMatrix();
    }
}

/** The camera's screen-right and screen-up vectors for a pose, into scratch.right / scratch.up. */
function basis(pose: Pose) {
    const fwd = scratch.v.setFromSphericalCoords(1, pose.polar, pose.az).negate();
    scratch.right.crossVectors(fwd, new Vector3(0, 1, 0)).normalize();
    scratch.up.crossVectors(scratch.right, fwd).normalize();
}

/** An angle brought into [−π, π): the short way round. */
function wrap(a: number): number {
    return (((a % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
}

/** Between two poses; the azimuth goes the short way round unless `spin` gives the exact change. */
function mix(a: Pose, b: Pose, k: number, spin?: number): Pose {
    const dAz = spin ?? wrap(b.az - a.az);
    return {
        target: a.target.clone().lerp(b.target, k),
        r: a.r + (b.r - a.r) * k,
        polar: a.polar + (b.polar - a.polar) * k,
        az: a.az + dAz * k,
        fov: a.fov + (b.fov - a.fov) * k,
    };
}

function ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
