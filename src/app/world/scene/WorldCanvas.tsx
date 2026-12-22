"use client";

import { Component, StrictMode, Suspense, useInsertionEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createRoot, events, extend, type ReconcilerRoot, type RenderProps } from "@react-three/fiber";
import {
    BoxGeometry,
    CircleGeometry,
    Color,
    DirectionalLight,
    Fog,
    Group,
    HemisphereLight,
    InstancedMesh,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    PlaneGeometry,
    Points,
    PointsMaterial,
    RingGeometry,
    Sprite,
    SpriteMaterial,
    TorusGeometry,
} from "three";

/**
 * The parts of three.js the scene writes as elements (`<mesh>`, `<planeGeometry>`, …). R3F's own `<Canvas>` registers
 * all of three, so none of it can be left out of the download. **A new kind of element has to be added here**, or it
 * fails with "… is not part of the THREE namespace". Whatever is made with `new` needs no entry.
 */
extend({
    BoxGeometry,
    CircleGeometry,
    Color,
    DirectionalLight,
    Fog,
    Group,
    HemisphereLight,
    InstancedMesh,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    PlaneGeometry,
    Points,
    PointsMaterial,
    RingGeometry,
    Sprite,
    SpriteMaterial,
    TorusGeometry,
});

type Props = { children: ReactNode } & Pick<RenderProps<HTMLCanvasElement>, "frameloop" | "shadows" | "dpr" | "gl" | "camera" | "onCreated" | "onPointerMissed">;

/** R3F's `<Canvas>`, cut down to what /world uses (WORLD2.md §14, Phase 7). It fills its parent. */
export default function WorldCanvas({ children, onCreated, onPointerMissed, ...config }: Props) {
    const box = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null);
    const missed = useRef(onPointerMissed);
    // Always the same function, or every render of the page would update the scene's store.
    const [onMissed] = useState(() => (e: MouseEvent) => missed.current?.(e));
    const [size, setSize] = useState({ width: 0, height: 0, top: 0, left: 0 });
    // A failure in the scene is the page's too, as it is with `<Canvas>`.
    const [failed, setFailed] = useState<{ error: unknown } | null>(null);
    if (failed) throw failed.error;

    useLayoutEffect(() => {
        const el = box.current!;
        const measure = () => {
            const { width, height, top, left } = el.getBoundingClientRect();
            setSize((s) => (s.width === width && s.height === height ? s : { width, height, top, left }));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // Not a normal effect: StrictMode runs those twice, and a root can't be opened again once it is closed.
    useInsertionEffect(
        () => () => {
            root.current?.unmount();
            root.current = null;
        },
        [],
    );

    useLayoutEffect(() => {
        missed.current = onPointerMissed;
        if (!size.width || !size.height) return;
        root.current ??= createRoot(canvas.current!);
        root.current
            .configure({
                ...config,
                events,
                size,
                onPointerMissed: onMissed,
                onCreated: (state) => {
                    state.events.connect?.(box.current!);
                    onCreated?.(state);
                },
            })
            .catch((error: unknown) => setFailed({ error }));
        root.current.render(
            <StrictMode>
                <Boundary onError={(error) => setFailed({ error })}>
                    <Suspense fallback={null}>{children}</Suspense>
                </Boundary>
            </StrictMode>,
        );
    });

    return (
        <div ref={box} aria-hidden className="relative h-full w-full overflow-hidden">
            <canvas ref={canvas} className="block" />
        </div>
    );
}

class Boundary extends Component<{ children: ReactNode; onError: (error: unknown) => void }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError = () => ({ failed: true });
    componentDidCatch(error: unknown) {
        this.props.onError(error);
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}
