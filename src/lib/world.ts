/**
 * Single source for every /world card that isn't a project (WORLD.md §7, §8), like `site.ts` is
 * for site-wide copy. Project cards live in each project's front matter (`world:`) and are turned
 * into the same shape by `projectWorldCards`.
 *
 * Client-safe: no `fs`. The /world page reads projects on the server and passes plain cards down.
 */
import { caseStudyHref, type Project, type WorldZone } from "./project-schema";
import { site } from "./site";

export type WorldLink = { label: string; href: string };

export type WorldCard = {
    /** Matches an object in `src/app/world/objects.ts`. */
    id: string;
    zone: WorldZone | "airport" | "gallery" | "exit";
    /** Line 1, bold: the name. */
    title: string;
    /** Line 1, after the name: `status.label` for projects; org · place · dates for career cards. */
    subtitle?: string;
    body: string;
    links: WorldLink[];
};

export type GalleryPhoto = {
    /** Under public/. null until Steven supplies the photo: the slot says so instead of guessing. */
    src: string | null;
    alt: string;
    caption: string;
};

/** A film on the Gallery's screen, as the /world page resolves it from the project's front matter. */
export type GalleryFilm = {
    slug: string;
    title: string;
    src: string;
    poster: string;
    caption: string;
    href: string;
};

/**
 * The Gallery's card (WORLD2.md §13): its photos and films are drawn from GALLERY_PHOTOS and the
 * films the page passes down, not from `body`. Open from the start (decision G1), not a tour stop (G2).
 */
export const GALLERY_CARD: WorldCard = {
    id: "gallery",
    zone: "gallery",
    title: "The gallery",
    body: "Photos from outside the CV, and the films of three projects.",
    links: [],
};

/** Career and story cards. Copy from WORLD.md §7, which is where it is reviewed. */
const ALL_WORLD_CARDS: WorldCard[] = [
    {
        id: "esun",
        zone: "ferry",
        title: "E.SUN Commercial Bank",
        subtitle: "Taipei · Aug 2022 – Apr 2024",
        body: "Two years on the customer side of workflows somebody else had designed. I worked with the digital banking team to fix the worst of them and cut client wait times by 10%. Then I decided I'd rather build them than work around them.",
        links: [{ label: "See the full timeline", href: "/about#experience" }],
    },
    {
        id: "crossing",
        zone: "airport",
        title: "The crossing",
        subtitle: "Taipei → Brisbane",
        // The one card over the §7 limits, which it earns: it answers the question interviewers ask.
        body: "Banking was stable and structured, and after a while it stopped pulling me forward — so I went looking for what would. Once I threw myself into learning IT, I found opportunity and challenge in equal measure. The AI era began while I was still at the bank, and I sensed it would start replacing the work people do. So I moved to the side that builds it — and that sense keeps proving right.",
        links: [],
    },
    {
        id: "degree",
        zone: "uq",
        title: "Master of Information Technology",
        subtitle: "The University of Queensland · Feb 2025 – Nov 2026",
        body: "GPA 6.0/7.0, Distinction average. Databases, HCI, cloud, algorithms, information retrieval. Coursework finishes November 2026; graduating December 2026.",
        links: [{ label: "Education", href: "/about#education" }],
    },
    {
        id: "timetable",
        zone: "uq",
        title: "Off the timetable",
        body: "Vice President of the UQ Graduate Union of Taiwanese Students — strategic planning for 100+ members and the university liaison work nobody volunteers for. Social media coordinator for the Australia Career Forum, writing the copy that filled rooms of 50+. Both taught me more about stakeholders than any course did.",
        links: [{ label: "Activities", href: "/about#activities" }],
    },
    {
        id: "one-more-thing",
        zone: "site",
        title: "One more thing",
        body: "The version of me you're walking around came out of this project.",
        links: [],
    },
    {
        // No project file yet (WORLD.md §8, §14 Q1), so it links to the timeline.
        id: "skyveil",
        zone: "garage",
        title: "Skyveil Studio",
        subtitle: "Co-founder · Aug 2026 – Present",
        body: "An independent studio making hand-tracked browser games — webcam in, no controller, no download. Our first title, Veilcore, is built as a museum and a theatre. The team made it together, and I worked mostly on its Cradle and Archery rooms. It took second place, UQRL Best Exhibition, at UQ Reality Labs' Exhibition Night 2026. Built with MediaPipe and Three.js — the second of which you're standing in.",
        links: [{ label: "See the experience", href: "/about#experience" }],
    },
    {
        // Part-time, and not on the CV, which is why it has a stop here. Facts: Steven's LinkedIn entry.
        id: "seoul-garden",
        zone: "seoul",
        title: "Seoul Garden",
        subtitle: "Front of house · Part-time · Jul 2025 – Aug 2026",
        body: "Front of house at a Korean buffet restaurant in Brisbane, part-time alongside my degree. My role grew to cover floor supervisor, bartender, cashier and host, and I worked with the team to keep service steady through peak hours. It isn't on my CV, so it lives here.",
        links: [],
    },
    {
        id: "dw-steakhouse",
        zone: "dw",
        title: "D.W. Steakhouse",
        subtitle: "Supervisor · Part-time · Aug 2026 – Present",
        body: "Supervisor at a steakhouse in Brisbane, part-time. I served tables, ran the till and dealt with whatever unexpected came up on the floor. It isn't on my CV, so it lives here.",
        links: [],
    },
    GALLERY_CARD,
    {
        id: "exit",
        zone: "exit",
        title: "Before you go",
        // The only line repeated anywhere on the site (§7): site.summary, once, here.
        body: site.summary,
        links: [
            { label: "Download the CV", href: site.cv },
            { label: "Email", href: `mailto:${site.email}` },
            { label: "LinkedIn", href: site.linkedin },
            { label: "GitHub", href: site.github },
        ],
    },
];

/** The exit board's second line: availability, plus work rights once they are confirmed. */
export const EXIT_FOOTNOTE = [site.availability, site.workRights].filter(Boolean).join(" · ");

/**
 * The Gallery's seven photos, in the order of its frames (`GALLERY_FRAMES` in src/app/world/gallery.ts):
 * the headshot first, in the middle of the back wall. Captions are drafts in Steven's register (§7);
 * he supplies the photos and the final wording. `src: null` renders an honest empty slot.
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
    { src: null, alt: "Steven, headshot", caption: "This is me. Hello." },
    { src: null, alt: "Steven on a tennis court", caption: "Tennis Club president at Tamkang. Still play. Still lose to the same people." },
    { src: null, alt: "Steven's school track and field team", caption: "School team, track and field." },
    { src: null, alt: "The UQ Graduate Union of Taiwanese Students committee", caption: "The committee, 2026." },
    { src: null, alt: "Brisbane in February 2025", caption: "First week here, February 2025." },
    { src: null, alt: "Photo to come", caption: "Caption to come." },
    { src: null, alt: "Photo to come", caption: "Caption to come." },
];

/**
 * The project films on the Gallery's screen (WORLD2.md §13, decision G3), in the order it shows them.
 * Everything but the poster comes from each project's own `video:` front matter, so a film's file and
 * caption are written once. The posters are frames from the films (the Eco Router one is its own).
 */
const GALLERY_FILM_REFS: { slug: string; poster: string }[] = [
    { slug: "club-velvet", poster: "/world/gallery/club-velvet-poster.webp" },
    { slug: "formosa-bauhaus", poster: "/world/gallery/formosa-bauhaus-poster.webp" },
    { slug: "eco-router", poster: "/projects/eco-router/film-poster.jpg" },
];

/** The Gallery's films, from the projects (server side, where the front matter is read). */
export function galleryFilms(projects: Project[]): GalleryFilm[] {
    return GALLERY_FILM_REFS.map(({ slug, poster }) => {
        const p = projects.find((x) => x.slug === slug);
        if (!p?.video) throw new Error(`[world] the Gallery's film "${slug}" has no project video`);
        return { slug, title: p.title, src: p.video.src, poster, caption: p.video.caption ?? "", href: caseStudyHref(slug) };
    });
}

/**
 * The Gallery opens to visitors only once every photo exists. Until then the building stands shut,
 * as scenery: no card, no label, nothing that says "Photo to come" on a public page (§1: finished,
 * or not shipped). Filling in all seven `src` values above switches it on everywhere
 * (`scripts/gallery-photos.mjs` makes the files).
 */
export const GALLERY_READY = GALLERY_PHOTOS.every((p) => p.src !== null);

/** The non-project cards that are live: everything, minus the Gallery until its photos exist. */
export const WORLD_CARDS: WorldCard[] = ALL_WORLD_CARDS.filter((c) => c.id !== "gallery" || GALLERY_READY);

/** A project's front-matter `world:` block, as a card. Title, status and URLs are the project's own. */
export function projectWorldCards(projects: Project[]): WorldCard[] {
    return projects.flatMap((p) => {
        if (!p.world) return [];
        const href = p.world.link === "projects" ? caseStudyHref(p.slug) : p.world.link === "demo" ? p.demo! : p.repo!;
        return [
            {
                id: p.slug,
                zone: p.world.zone,
                title: p.title,
                subtitle: p.status?.label,
                body: p.world.card,
                links: [{ label: p.world.linkLabel, href }],
            },
        ];
    });
}
