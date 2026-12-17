"use client";

import { useEffect, useRef } from "react";
import { GALLERY_PHOTOS, type GalleryFilm } from "@/lib/world";

/**
 * What the Gallery holds (WORLD2.md §13), as DOM: the seven photos with their captions, then the
 * project films, each a real `<video controls>` with its caption and its case study. The location
 * panel shows it in the Gallery's card, and so does the list. This is the accessible copy of what
 * hangs on the walls in 3D.
 *
 * `focus` (the panel, from E in Explore) marks one item and scrolls to it: `photo-n`, or
 * `film:<slug>`, which also starts that film, muted, unless the visitor prefers reduced motion.
 * `shown` false (the list while it is only there for screen readers) leaves the films' posters off,
 * because a browser fetches a `<video>`'s poster even when it can't be seen.
 */
export default function GalleryMedia({ films, focus = null, dense = false, shown = true }: { films: GalleryFilm[]; focus?: string | null; dense?: boolean; shown?: boolean }) {
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!focus) return;
        const item = root.current?.querySelector<HTMLElement>(`[data-media="${focus}"]`);
        if (!item) return;
        item.scrollIntoView({ block: "nearest" });
        const video = item.querySelector("video");
        if (video && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            video.muted = true;
            video.play().catch(() => {});
        }
    }, [focus]);
    const marked = (id: string) => (focus === id ? "ring-2 ring-blue-600 ring-offset-2" : "");

    return (
        <div ref={root}>
            <ul className={`grid grid-cols-2 gap-2 ${dense ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
                {GALLERY_PHOTOS.map((photo, i) => (
                    <li key={i} data-media={`photo-${i + 1}`} className={`rounded-lg text-[11px] leading-snug text-gray-600 ${marked(`photo-${i + 1}`)}`}>
                        {photo.src ? (
                            // eslint-disable-next-line @next/next/no-img-element -- small, local, already sized by the gallery script
                            <img src={photo.src} alt={photo.alt} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
                        ) : (
                            <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-gray-100 text-[10px] text-gray-400">Photo to come</div>
                        )}
                        <p className="mt-1">{photo.caption}</p>
                    </li>
                ))}
            </ul>
            <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">Films</h4>
            <ul className="mt-2 space-y-4">
                {films.map((film) => (
                    <li key={film.slug} data-media={`film:${film.slug}`} className={`rounded-lg ${marked(`film:${film.slug}`)}`}>
                        <video controls playsInline preload="none" poster={shown ? film.poster : undefined} src={film.src} className="aspect-video w-full rounded-lg bg-black" aria-label={`${film.title}: the film`} />
                        <p className="mt-1.5 text-sm font-semibold text-gray-900">{film.title}</p>
                        {film.caption && <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{film.caption}</p>}
                        <a href={film.href} className="mt-1 inline-block text-sm font-semibold text-blue-600 hover:underline">
                            → Read the case study
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
