"use client";

import { useEffect, useRef, useState } from "react";
import type { Player } from "./music";

/** Where the volume starts, 0 to 1: about 9 dB under a normal video, so a crossing is heard over it. */
const START_VOLUME = 0.75;

/**
 * The switch for the island's music (music.ts). Off until it is pressed, on every visit: nothing plays
 * unasked (WORLD.md §10). It follows day and night, stops while the scene isn't being looked at (`awake`:
 * the tab is in front and the scene is in view), and gives way to a film that can be heard. The volume is
 * kept while the page is open.
 */
export function useMusic({ night, awake }: { night: boolean; awake: boolean }) {
    const [on, setOn] = useState(false);
    const [volume, setVolume] = useState(START_VOLUME);
    const [player, setPlayer] = useState<Player | null>(null);
    const context = useRef<AudioContext | null>(null);
    const filmHeard = useFilmHeard();

    const toggle = () => {
        if (on) {
            setOn(false);
            return;
        }
        setOn(true);
        if (context.current) return;
        // The sound has to start inside the press, or Safari refuses it, so it can't wait for the file below.
        const ctx = new AudioContext();
        context.current = ctx;
        void ctx.resume();
        import("./music")
            .then(({ createPlayer }) => {
                // The scene may have gone (the list instead) while the file was on its way.
                if (context.current === ctx) setPlayer(createPlayer(ctx));
            })
            .catch(() => {
                // No file, no music: the button goes back to off rather than claiming to play.
                if (context.current !== ctx) return;
                context.current = null;
                void ctx.close();
                setOn(false);
            });
    };

    const style = on && awake && !filmHeard ? (night ? "night" : "day") : null;
    useEffect(() => player?.setVolume(volume), [player, volume]);
    useEffect(() => player?.play(style), [player, style]);

    useEffect(() => () => player?.dispose(), [player]);
    useEffect(
        () => () => {
            void context.current?.close();
            context.current = null;
        },
        [],
    );

    return { on, toggle, volume, setVolume };
}

/** Whether a film on the page is playing with its sound on (the Gallery's, GalleryMedia.tsx). */
function useFilmHeard() {
    const [heard, setHeard] = useState(false);
    useEffect(() => {
        const films = new Set<HTMLVideoElement>();
        const update = () => setHeard([...films].some((v) => v.isConnected && !v.paused && !v.ended && !v.muted && v.volume > 0));
        const changes = ["pause", "ended", "volumechange"];
        // Media events don't bubble, but they can be caught on the way down. The rest are listened for on the
        // film itself: closing its panel takes it off the page, and it pauses after that.
        const onPlay = (e: Event) => {
            if (!(e.target instanceof HTMLVideoElement)) return;
            const film = e.target;
            if (!films.has(film)) for (const type of changes) film.addEventListener(type, update);
            films.add(film);
            update();
        };
        document.addEventListener("play", onPlay, true);
        return () => {
            document.removeEventListener("play", onPlay, true);
            for (const film of films) for (const type of changes) film.removeEventListener(type, update);
        };
    }, []);
    return heard;
}
