/**
 * Project loader — reads `content/projects/*.md`.
 *
 * SERVER ONLY. This module touches the filesystem; importing it from a client component
 * will fail the build. Client code should import types and `toneClasses` from
 * `project-schema.ts` instead.
 *
 * Adding a project is a matter of dropping one markdown file into `content/projects/`.
 * See CONTENT.md.
 */

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import {
    TONES,
    WORLD_LINKS,
    STATUS_ICONS,
    WORLD_ZONES,
    type Project,
    type GuideStep,
    type ProjectGuide,
    type ProjectWorldCard,
    type WorldLinkKind,
    type WorldZone,
    type ProjectCallout,
    type ProjectGalleryItem,
    type ProjectMeta,
    type ProjectVideo,
    type StatusIcon,
    type Tone,
} from "./project-schema";

const CONTENT_DIR = path.join(process.cwd(), "content", "projects");

/**
 * Validation is strict and throws at build time with the offending filename and field.
 * A portfolio that renders a half-broken card is worse than one that refuses to build.
 */
class ContentError extends Error {
    constructor(file: string, message: string) {
        super(`[content] ${file}: ${message}`);
        this.name = "ContentError";
    }
}

type Raw = Record<string, unknown>;

function requireString(file: string, data: Raw, key: string): string {
    const v = data[key];
    if (typeof v !== "string" || v.trim() === "") {
        throw new ContentError(file, `"${key}" is required and must be a non-empty string`);
    }
    return v.trim();
}

function optionalString(file: string, data: Raw, key: string): string | undefined {
    const v = data[key];
    if (v === undefined || v === null) return undefined;
    if (typeof v !== "string") throw new ContentError(file, `"${key}" must be a string`);
    return v.trim() || undefined;
}

function requireTone(file: string, value: unknown, where: string): Tone {
    if (typeof value !== "string" || !TONES.includes(value as Tone)) {
        throw new ContentError(file, `${where} has tone "${String(value)}"; expected one of ${TONES.join(", ")}`);
    }
    return value as Tone;
}

function parseMeta(file: string, value: unknown): ProjectMeta[] {
    if (value === undefined) return [];
    if (!Array.isArray(value)) throw new ContentError(file, `"meta" must be a list`);

    return value.map((row, i) => {
        const r = row as Raw;
        if (typeof r?.label !== "string" || typeof r?.value !== "string") {
            throw new ContentError(file, `meta[${i}] needs both "label" and "value" strings`);
        }
        return {
            label: r.label,
            value: r.value,
            mono: r.mono === true,
            wide: r.wide === true,
            badge: r.badge === undefined ? undefined : requireTone(file, r.badge, `meta[${i}].badge`),
        };
    });
}

function parseCallouts(file: string, value: unknown): ProjectCallout[] | undefined {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) throw new ContentError(file, `"callouts" must be a list`);

    return value.map((row, i) => {
        const r = row as Raw;
        if (r?.section !== "problem" && r?.section !== "solution" && r?.section !== "result") {
            throw new ContentError(file, `callouts[${i}].section must be "problem", "solution" or "result"`);
        }
        if (typeof r?.body !== "string" || !r.body.trim()) {
            throw new ContentError(file, `callouts[${i}].body is required`);
        }
        return {
            section: r.section,
            tone: requireTone(file, r.tone, `callouts[${i}].tone`),
            icon: typeof r.icon === "string" ? r.icon : undefined,
            title: typeof r.title === "string" ? r.title : undefined,
            body: r.body.trim(),
            quote: r.quote === true,
        };
    });
}

/** A media path must point at a real file under public/, or the page would ship a broken player. */
function requirePublicFile(file: string, value: unknown, where: string): string {
    if (typeof value !== "string" || !value.startsWith("/")) {
        throw new ContentError(file, `${where} must be a path under public/ starting with "/"`);
    }
    if (!fs.existsSync(path.join(process.cwd(), "public", value))) {
        throw new ContentError(file, `${where} points at ${value}, which is not in public/`);
    }
    return value;
}

function parseVideo(file: string, value: unknown): ProjectVideo | undefined {
    if (value === undefined) return undefined;
    const v = value as Raw;
    return {
        src: requirePublicFile(file, v?.src, "video.src"),
        poster: v.poster === undefined ? undefined : requirePublicFile(file, v.poster, "video.poster"),
        caption: typeof v.caption === "string" ? v.caption.trim() : undefined,
    };
}

function parseGallery(file: string, value: unknown): ProjectGalleryItem[] | undefined {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) throw new ContentError(file, `"gallery" must be a list`);
    return value.map((row, i) => {
        const r = row as Raw;
        if (typeof r?.alt !== "string" || !r.alt.trim()) throw new ContentError(file, `gallery[${i}].alt is required`);
        return {
            src: requirePublicFile(file, r.src, `gallery[${i}].src`),
            alt: r.alt.trim(),
            caption: typeof r.caption === "string" ? r.caption.trim() : undefined,
        };
    });
}

function parseGuide(file: string, value: unknown): ProjectGuide | undefined {
    if (value === undefined) return undefined;
    const g = value as Raw;
    const text = (v: unknown, where: string): string => {
        if (typeof v !== "string" || !v.trim()) throw new ContentError(file, `${where} is required and must be text`);
        return v.trim();
    };
    if (!Array.isArray(g.steps) || g.steps.length === 0) {
        throw new ContentError(file, `guide.steps is required and must be a non-empty list`);
    }
    const steps: GuideStep[] = g.steps.map((row, i) => {
        const r = row as Raw;
        return {
            title: text(r?.title, `guide.steps[${i}].title`),
            body: text(r?.body, `guide.steps[${i}].body`),
            command: typeof r.command === "string" ? r.command.trim() : undefined,
            // A prompt is a sentence, not a script: the file wraps it for readability, so join the lines.
            prompt: typeof r.prompt === "string" ? r.prompt.trim().replace(/\s+/g, " ") : undefined,
        };
    });

    let example: ProjectGuide["example"];
    if (g.example !== undefined) {
        const e = g.example as Raw;
        example = { label: text(e?.label, `guide.example.label`), url: text(e?.url, `guide.example.url`) };
    }

    let compare: ProjectGuide["compare"];
    if (g.compare !== undefined) {
        const c = g.compare as Raw;
        const column = (v: unknown, where: string) => {
            const col = v as Raw;
            if (!Array.isArray(col?.points) || col.points.length === 0 || col.points.some((x) => typeof x !== "string")) {
                throw new ContentError(file, `${where}.points must be a non-empty list of strings`);
            }
            return { title: text(col.title, `${where}.title`), points: col.points as string[] };
        };
        compare = {
            heading: text(c?.heading, `guide.compare.heading`),
            intro: text(c?.intro, `guide.compare.intro`),
            left: column(c?.left, `guide.compare.left`),
            right: column(c?.right, `guide.compare.right`),
        };
    }

    let result: ProjectGuide["result"];
    if (g.result !== undefined) {
        const r = g.result as Raw;
        if (!Array.isArray(r.screens) || r.screens.length === 0) {
            throw new ContentError(file, `guide.result.screens must be a non-empty list`);
        }
        result = {
            heading: text(r.heading, `guide.result.heading`),
            intro: typeof r.intro === "string" ? r.intro.trim() : undefined,
            screens: r.screens.map((row, i) => {
                const s = row as Raw;
                const where = `guide.result.screens[${i}]`;
                return {
                    src: requirePublicFile(file, s?.src, `${where}.src`),
                    alt: text(s?.alt, `${where}.alt`),
                    title: text(s?.title, `${where}.title`),
                    caption: text(s?.caption, `${where}.caption`),
                };
            }),
        };
    }

    let notes: string[] | undefined;
    if (g.notes !== undefined) {
        if (!Array.isArray(g.notes) || g.notes.some((n) => typeof n !== "string")) {
            throw new ContentError(file, `guide.notes must be a list of strings`);
        }
        notes = g.notes as string[];
    }

    return {
        eyebrow: typeof g.eyebrow === "string" ? g.eyebrow.trim() : undefined,
        heading: text(g.heading, `guide.heading`),
        intro: text(g.intro, `guide.intro`),
        compare,
        requires: typeof g.requires === "string" ? g.requires.trim() : undefined,
        example,
        steps,
        result,
        notes,
    };
}

function parseWorld(file: string, value: unknown, data: Raw): ProjectWorldCard | undefined {
    if (value === undefined) return undefined;
    const w = value as Raw;
    if (!WORLD_ZONES.includes(w?.zone as WorldZone)) {
        throw new ContentError(file, `world.zone is "${String(w?.zone)}"; expected one of ${WORLD_ZONES.join(", ")}`);
    }
    if (!WORLD_LINKS.includes(w.link as WorldLinkKind)) {
        throw new ContentError(file, `world.link is "${String(w.link)}"; expected one of ${WORLD_LINKS.join(", ")}`);
    }
    // A card that links to a field the project doesn't have would ship a dead button.
    if ((w.link === "demo" || w.link === "repo") && typeof data[w.link] !== "string") {
        throw new ContentError(file, `world.link is "${w.link}" but the project has no "${w.link}" URL`);
    }
    if (typeof w.linkLabel !== "string" || !w.linkLabel.trim()) throw new ContentError(file, `world.linkLabel is required`);
    if (typeof w.card !== "string" || !w.card.trim()) throw new ContentError(file, `world.card is required`);
    const card = w.card.trim().replace(/\s+/g, " ");
    const words = card.split(" ").length;
    // §7: at most three sentences, ~45–60 words. A little slack, never a wall of text.
    if (words > 75) throw new ContentError(file, `world.card is ${words} words; keep it under 75 (WORLD.md §7)`);
    return { zone: w.zone as WorldZone, link: w.link as WorldLinkKind, linkLabel: w.linkLabel.trim(), card };
}

function parseProject(file: string, data: Raw): Project {
    const slug = optionalString(file, data, "slug") ?? file.replace(/\.md$/, "");

    const techRaw = data.tech;
    if (!Array.isArray(techRaw) || techRaw.some((t) => typeof t !== "string")) {
        throw new ContentError(file, `"tech" is required and must be a list of strings`);
    }

    let status: Project["status"];
    if (data.status !== undefined) {
        const s = data.status as Raw;
        if (typeof s?.label !== "string") {
            throw new ContentError(file, `"status.label" must be a string`);
        }
        let icon: StatusIcon | undefined;
        if (s.icon !== undefined) {
            if (typeof s.icon !== "string" || !(STATUS_ICONS as readonly string[]).includes(s.icon)) {
                throw new ContentError(file, `"status.icon" must be one of: ${STATUS_ICONS.join(", ")}`);
            }
            icon = s.icon as StatusIcon;
        }
        status = { label: s.label, tone: requireTone(file, s.tone, `status.tone`), icon };
    }

    const order = data.order === undefined ? 999 : Number(data.order);
    if (!Number.isFinite(order)) throw new ContentError(file, `"order" must be a number`);

    return {
        slug,
        title: requireString(file, data, "title"),
        category: requireString(file, data, "category"),
        order,
        img: optionalString(file, data, "img") ?? null,
        confidential: data.confidential === true,
        summary: requireString(file, data, "summary"),
        tech: techRaw as string[],
        featured: data.featured === true,
        status,
        demo: optionalString(file, data, "demo"),
        repo: optionalString(file, data, "repo"),
        meta: parseMeta(file, data.meta),
        problem: requireString(file, data, "problem"),
        solution: requireString(file, data, "solution"),
        solutionHeading: optionalString(file, data, "solutionHeading"),
        result: optionalString(file, data, "result"),
        callouts: parseCallouts(file, data.callouts),
        video: parseVideo(file, data.video),
        gallery: parseGallery(file, data.gallery),
        mediaCredit: optionalString(file, data, "mediaCredit"),
        guide: parseGuide(file, data.guide),
        world: parseWorld(file, data.world, data),
    };
}

/** Reads and validates every project. Sorted by `order`, then title. */
export function getProjects(): Project[] {
    if (!fs.existsSync(CONTENT_DIR)) {
        throw new Error(`[content] Missing directory: ${CONTENT_DIR}. See CONTENT.md.`);
    }

    const files = fs
        .readdirSync(CONTENT_DIR)
        .filter((f) => f.endsWith(".md") && !f.startsWith("_") && f !== "README.md");

    const projects = files.map((file) => {
        const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
        const { data } = matter(raw);
        return parseProject(file, data as Raw);
    });

    const seen = new Set<string>();
    for (const p of projects) {
        if (seen.has(p.slug)) throw new Error(`[content] Duplicate slug "${p.slug}"`);
        seen.add(p.slug);
    }

    return projects.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

/** One project by slug, or undefined. Used by `/projects/[slug]`. */
export function getProject(slug: string): Project | undefined {
    return getProjects().find((p) => p.slug === slug);
}
