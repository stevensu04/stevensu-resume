/**
 * Project content schema — shared by the loader and the UI.
 *
 * Deliberately free of `fs` / `gray-matter` imports so client components can import the
 * types and the tone map. The filesystem side lives in `projects.ts`, which is server-only.
 */

export const TONES = ["blue", "purple", "green", "amber"] as const;
export type Tone = (typeof TONES)[number];

/**
 * Optional glyph on a status badge. Deliberately a tiny closed set: a badge is three words of
 * uppercase 10px type, and an icon there has to earn its place. `award` is for a judged prize,
 * never for self-assessed status.
 */
export const STATUS_ICONS = ["award"] as const;
export type StatusIcon = (typeof STATUS_ICONS)[number];

export interface ProjectMeta {
    label: string;
    value: string;
    /** Monospace — for stacks, data sources, architecture strings. */
    mono?: boolean;
    /** Render the value as a coloured pill instead of plain text. */
    badge?: Tone;
    /** Span the full width of the meta grid. */
    wide?: boolean;
}

export interface ProjectCallout {
    section: "problem" | "solution" | "result";
    tone: Tone;
    /** Emoji or short glyph shown beside the callout. */
    icon?: string;
    title?: string;
    body: string;
    /** Italic pull-quote styling with a left rule. */
    quote?: boolean;
}

/** The /world zones a project card can stand in (WORLD.md §3). */
export const WORLD_ZONES = ["ferry", "uq", "gov", "site", "garage", "shed", "park", "club", "parkride", "transit", "seoul", "dw"] as const;
export type WorldZone = (typeof WORLD_ZONES)[number];

/**
 * Which existing field a /world card links out to. The URL itself is never repeated.
 * `projects` means the project's own case study page, `/projects/<slug>`.
 */
export const WORLD_LINKS = ["demo", "repo", "projects"] as const;
export type WorldLinkKind = (typeof WORLD_LINKS)[number];

/**
 * A project's card in the /world scene (WORLD.md §7, §8). Title, status label and URLs come from
 * the project's own fields, so the card can't drift from /projects. Only the body is new: the
 * same facts told another way, first person, ending on the boundary.
 */
export interface ProjectWorldCard {
    zone: WorldZone;
    link: WorldLinkKind;
    linkLabel: string;
    card: string;
}

/**
 * A short film shown in place of the cover image on the case study page. The stand-in for a live
 * demo when the project can't have one (team-owned infrastructure, paid APIs, private repo).
 */
export interface ProjectVideo {
    /** Path under public/. Encode H.264 + AAC with +faststart so it starts before it finishes downloading. */
    src: string;
    /** Path under public/. Defaults to the project's `img`. */
    poster?: string;
    /** One line under the player: what it shows, and whose work it is. */
    caption?: string;
}

/** One screenshot in the case study's gallery. */
export interface ProjectGalleryItem {
    /** Path under public/. */
    src: string;
    alt: string;
    caption?: string;
}

/** One numbered step in a how-to guide. */
export interface GuideStep {
    title: string;
    body: string;
    /** Shell commands to run, one block with a copy button. */
    command?: string;
    /** Something to type to the agent, in a block with a copy button. */
    prompt?: string;
}

/** A screenshot of what the tool produces. */
export interface GuideScreen {
    /** Path under public/. */
    src: string;
    alt: string;
    title: string;
    caption: string;
}

/**
 * A "how to use it" section on the case study page, for a project that other people can run
 * themselves (a Claude Code skill, a CLI, a library). Numbered steps with copyable commands and
 * prompts, then what comes out, then the limits.
 */
export interface GuideCompareColumn {
    title: string;
    /** What this version is, as short phrases. */
    points: string[];
}

export interface ProjectGuide {
    /** Small label above the heading, e.g. "Part 2 · The Claude Code skill". Defaults to "How to use it". */
    eyebrow?: string;
    heading: string;
    intro: string;
    /**
     * Two columns, for when the thing you can run is a different form of what the case study
     * described above (an app, then a skill). Tells a first-time reader what changed and why.
     */
    compare?: { heading: string; intro: string; left: GuideCompareColumn; right: GuideCompareColumn };
    /** One line: what you need before step 1. */
    requires?: string;
    /** A finished example to look at before installing anything. */
    example?: { label: string; url: string };
    steps: GuideStep[];
    /** What comes out, as screenshots. */
    result?: { heading: string; intro?: string; screens: GuideScreen[] };
    /** "Good to know": limits and honesty notes, one short sentence each. */
    notes?: string[];
}

export interface Project {
    slug: string;
    title: string;
    /** Free-form. The filter bar is built from whatever categories exist. */
    category: string;
    /** Lower numbers first. */
    order: number;
    /** null renders a branded placeholder rather than a broken image. */
    img: string | null;
    /**
     * True when the real screenshot can't be shown (client or government NDA). Renders a
     * blurred mock-dashboard with a lock icon and "Under NDA" label instead of the plain
     * initials placeholder — states the reason instead of leaving a recruiter to guess
     * whether the image was simply never added.
     */
    confidential?: boolean;
    summary: string;
    tech: string[];
    featured?: boolean;
    /** Honest one-word maturity signal, shown on the card. */
    status?: { label: string; tone: Tone; icon?: StatusIcon };
    /** Live, working URL. Omit rather than guess — a 404 is worse than no link. */
    demo?: string;
    repo?: string;
    meta: ProjectMeta[];
    problem: string;
    solution: string;
    solutionHeading?: string;
    /**
     * 03 - Result. Optional on purpose: concept- and design-stage projects have no outcome yet,
     * and an empty section is more honest than an invented one (CONTENT.md → honesty).
     */
    result?: string;
    callouts?: ProjectCallout[];
    video?: ProjectVideo;
    gallery?: ProjectGalleryItem[];
    /** Attribution for the video and gallery — third-party assets, team-made screens. */
    mediaCredit?: string;
    /** Optional: step-by-step instructions for using the project yourself. */
    guide?: ProjectGuide;
    /** Optional: the project's card in /world. */
    world?: ProjectWorldCard;
}

/** The project's case study page. One place, so /projects and /world can't disagree. */
export function caseStudyHref(slug: string): string {
    return `/projects/${slug}`;
}

/** Filter options, derived from the content so a new category needs no code change. */
export function categoriesFrom(projects: Project[]): string[] {
    return ["All", ...Array.from(new Set(projects.map((p) => p.category)))];
}

/** Static class maps — Tailwind needs complete class strings at build time. */
export const toneClasses: Record<Tone, { badge: string; panel: string; title: string; body: string }> = {
    blue: {
        badge: "bg-blue-50 text-blue-800",
        panel: "bg-blue-50 border-blue-100",
        title: "text-blue-900",
        body: "text-blue-800",
    },
    purple: {
        badge: "bg-purple-50 text-purple-800",
        panel: "bg-purple-50 border-purple-100",
        title: "text-purple-900",
        body: "text-purple-800",
    },
    green: {
        badge: "bg-green-50 text-green-800",
        panel: "bg-green-50 border-green-100",
        title: "text-green-900",
        body: "text-green-800",
    },
    amber: {
        badge: "bg-amber-50 text-amber-800",
        panel: "bg-amber-50 border-amber-100",
        title: "text-amber-900",
        body: "text-amber-800",
    },
};
