# Adding a project

Projects live in `content/projects/`. **One markdown file per project.** Drop a file in, refresh —
it appears. No TypeScript, no component edits, no imports to remember.

```bash
cp content/projects/_TEMPLATE.md content/projects/my-new-project.md
```

Then edit the new file and save. The dev server picks it up on refresh.

The filename becomes the URL slug (`my-new-project.md` → `my-new-project`), so use lowercase and
hyphens.

---

## The shortest possible project

Everything else is optional. This is the minimum that will build:

```markdown
---
title: My Project
category: Full-Stack
summary: One sentence that shows on hover and in the card.
tech:
  - Python
  - Postgres
problem: |
  What was actually wrong, and for whom.
solution: |
  What you built, and what changed as a result.
---
```

---

## Every field

### Required

| Field | Type | Notes |
| --- | --- | --- |
| `title` | text | Shown on the card and modal |
| `category` | text | Free-form — see [Categories](#categories) |
| `summary` | text | One sentence, appears on card hover |
| `tech` | list | What you **actually built with**. See [Honesty](#honesty) |
| `problem` | text block | Section 01 of the modal |
| `solution` | text block | Section 02 of the modal |

### Optional

| Field | Type | Notes |
| --- | --- | --- |
| `order` | number | Lower shows first. Default 999, then alphabetical |
| `featured` | true/false | Card spans two columns |
| `img` | path | e.g. `/projects/Thing.png`. Omit → branded placeholder, never a broken image |
| `confidential` | true/false | Client/government NDA — see [Confidential projects](#confidential-projects) |
| `status` | block | Maturity badge on the card — `label` + `tone` |
| `demo` | URL | Live, working link. **Omit rather than guess** |
| `repo` | URL | Public source |
| `meta` | list | The fact grid in the modal |
| `callouts` | list | Highlighted panels under Problem or Solution |
| `solutionHeading` | text | Overrides "Solution & Architecture" |
| `world` | block | The project's card in `/world` — see [The /world card](#the-world-card) |
| `video` | block | A film in the cover image's slot on the case study — see [`video` and `gallery`](#video-and-gallery) |
| `gallery` | list | Screenshots under the case study, each with `src`, `alt` and an optional `caption` |
| `mediaCredit` | text | Attribution line under the gallery |
| `guide` | block | Step-by-step "how to use it" section on the case study — see [`guide`](#guide) |

### Multi-line text

Use `|` and indent. Line breaks inside are fine — they get collapsed into a paragraph:

```yaml
problem: |
  First line of the paragraph, which can run
  across as many lines as you like in the file.
```

### `status`

The maturity badge. Be accurate — this is what stops an interviewer assuming more than exists.

```yaml
status:
  label: Shipped in production
  tone: green
```

`tone` is one of `blue`, `purple`, `green`, `amber`. On a status badge the colour carries a fixed
meaning, so a reader can scan the grid without reading every label:

| Tone | Means | Labels in use |
| --- | --- | --- |
| `green` | Real software, in use by someone | `Live · Deployed`, `Shipped in Production`, `Open Source · v0.1 on npm`, `Live on this site` |
| `blue` | Prototype or coursework, not in production | `Interactive Prototype`, `Course Project · Solo Build` |
| `purple` | Built inside a time-boxed event | `Built in 24h · Tanda Hackathon 2026` |
| `amber` | A judged prize | `Winner · UQ Illuminate 2026` |

Reuse an existing label wherever it is true, rather than inventing a near-synonym — two cards
saying the same thing two ways reads as noise, not nuance.

`icon: award` adds a crown glyph. It is the only icon available and it is for a prize awarded by
other people, never for self-assessed status.

### `meta`

The grid of facts in the modal. `wide: true` spans both columns, `mono: true` renders monospace
(good for stacks and data sources), `badge: <tone>` renders a coloured pill.

```yaml
meta:
  - label: My Role
    value: Full Stack Engineer
  - label: Context
    value: UQ Ventures Program
  - label: Architecture
    value: Django · Postgres · Redis
    mono: true
    wide: true
  - label: Impact
    value: +30% Processing Efficiency
    badge: blue
    wide: true
```

### `callouts`

Highlighted panels. `section` places it under `problem` or `solution`. `quote: true` renders it as
an italic pull-quote; otherwise supply `title` and optionally `icon`.

```yaml
callouts:
  - section: problem
    tone: blue
    quote: true
    body: |
      86% of surveyed users reported high frustration with current arrangements.

  - section: solution
    tone: green
    icon: "🪙"
    title: "Technical Highlight: Token Economy"
    body: |
      Users earn tokens via daily check-ins, which meters AI query cost.
```

### `video` and `gallery`

For a project that can't have a live demo or a public repo (team-owned infrastructure, a paid API,
a private course repo), a short film and a few screenshots are the proof instead. The film takes
the cover image's slot on the case study page, and the flagship banner gets a "Watch the film"
link. `img` stays the card thumbnail and the film's default poster.

```yaml
video:
  src: /projects/my-project/film.mp4     # under public/
  # poster: /projects/my-project/poster.jpg   # defaults to `img`
  caption: What the film shows, and whose work it is.

gallery:
  - src: /projects/my-project/screen.jpg
    alt: What is on the screen, for someone who can't see it.
    caption: What it shows, and which part was yours.

mediaCredit: Third-party assets and their licences; who made the screens.
```

Every path must exist under `public/` or the build stops. Keep the film small: 720p H.264 with
`+faststart` is plenty for a ~45%-wide player (the Formosa Bauhaus film went from 28 MB to 4.6 MB):

```bash
ffmpeg -i film.mp4 -vf scale=1280:-2 -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart public/projects/my-project/film.mp4
```

### `guide`

For a project other people can run themselves (a Claude Code skill, a CLI, a library). Renders under
the case study as numbered steps, each with an optional copy-able command or prompt, then
screenshots of what comes out, then a "Good to know" list. The case study also gets a link to it
under the Live Demo / View Source buttons. JourneyMate is the worked example.

```yaml
guide:
  eyebrow: Part 2 · The Claude Code skill      # optional, default "How to use it"
  heading: Use the JourneyMate skill
  intro: |
    One or two sentences: what you give it, what you get back.
  compare:                                      # optional: when this is a different form of what
    heading: How this differs from the app above  # the case study describes above
    intro: One or two sentences.
    left:  { title: Part 1 · The app, points: [ "..." ] }
    right: { title: Part 2 · The skill, points: [ "..." ] }
  requires: What you need before step 1.        # optional
  example:                                      # optional: a finished result to look at first
    label: See a finished trip first
    url: https://example.com/example
  steps:                                        # required
    - title: Install the skill (once)
      body: |
        What to do, in plain words.
      command: |                                # optional, shown as Terminal with a Copy button
        git clone ...
      prompt: |                                 # optional, shown as "Say this to Claude"
        Plan a 3-day trip ...
  result:                                       # optional: phone-sized screenshots
    heading: What you get
    intro: One sentence.
    screens:
      - src: /projects/my-project/screen.webp   # must exist under public/
        alt: What is on the screen.
        title: Plan
        caption: What it shows.
  notes:                                        # optional, one short sentence each
    - A limit, or how an estimate is labelled.
```

If the thing you can run is a different form of what the case study describes (an app, then a
skill built from it), say so: use `compare`, a `world`-style honest label, and a `callouts` entry in
the solution, so a first-time visitor is never surprised by a change of subject.

Write steps in the order someone does them, one action per step. Keep every claim true of the
project today (see [Honesty](#honesty)): the build fails if a screenshot path is missing.

---

## The /world card

A project can also stand somewhere in the walkable `/world` scene (`WORLD.md` §7, §8). Its title,
`status.label` and URLs come from the fields above, so only the body is new:

```yaml
world:
  zone: shed            # ferry, uq, gov, site, garage, shed or park
  link: repo            # demo, repo, or projects (its /projects/<slug> page)
  linkLabel: Read the source on GitHub
  card: |
    The same GPU job emits several times more CO₂ depending on which grid powers the
    datacentre, but region pickers only show price and latency. ...
```

- **Same facts, told another way.** First person, at most three sentences, ~45–60 words (the build
  rejects anything over 75), ending on the boundary where one exists. Never copy a sentence from
  `summary`, `problem` or `solution`.
- `link: demo` or `link: repo` fails the build if the project has no such URL.
- A card also needs an object to stand on: add one to `src/app/world/objects.ts`, or the build
  fails saying which card has nowhere to go.

## Categories

`category` is free text and the filter bar is **built from whatever categories exist**. Add a project
with `category: Data & AI` and a "Data & AI" filter button appears automatically.

Current: `Full-Stack`, `Business Automation`, `Product & Research`.

Spelling matters — `Full-Stack` and `Full Stack` become two different filters.

---

## Confidential projects

Some work — Finance Forms Automation is the example — can never have a public screenshot, because
the interface belongs to a client or a government department. That's a different situation from "I
haven't added a screenshot yet," and the two shouldn't look the same on the page.

Set `confidential: true` instead of `img`:

```yaml
img: null
confidential: true
```

This renders a blurred mock-dashboard with a lock icon and the project title, labelled **"Under
NDA"** — it reads as "something real is behind this, it's just covered," rather than the plain
initials card a missing-but-not-secret image gets. The mock shapes are generic geometry (a bar, a
few blocks), not a real interface, so there's nothing to misrepresent.

Don't set both `img` and `confidential: true` on the same project — if you have a real image to show,
just set `img` and leave `confidential` off.

---

## Honesty

`tech` lists what you **actually built with**. Anything planned rather than built goes in `meta`,
explicitly labelled.

BrisPulse is the worked example. It's a concept with a prototype, so:

```yaml
tech:
  - Systems Design
  - UX Research
  - Responsive Prototype

status:
  label: Concept & Systems Design
  tone: purple

meta:
  - label: Proposed Stack (not yet built)
    value: Django · Python · GTFS-Realtime
    mono: true
    wide: true
```

The tags previously claimed `Django · Python · GTFS-Realtime API` for something that was never
built. An interviewer opening with *"walk me through your GTFS integration"* ends the conversation
there, and every other answer you gave gets re-examined. Framing a concept honestly is not a
weakness — "I scoped a system, designed the data architecture and prototyped the interface" is a
legitimate thing to have done.

Same rule for `demo` and `repo`: **omit rather than guess.** A 404 from a portfolio link costs more
credibility than an absent link.

---

## When something is wrong

Content is validated at build time and fails loudly with the file and the field:

```
[content] journeymate.md: callouts[1].tone has tone "teal"; expected one of blue, purple, green, amber
```

That's deliberate. A build that refuses to start is better than a card that renders half-broken on
the day a recruiter opens it.

Common causes:

| Message | Cause |
| --- | --- |
| `"title" is required...` | Missing field, or a typo in the field name |
| `...expected one of blue, purple...` | Invalid `tone` |
| `"tech" is required and must be a list` | Wrote `tech: Python` instead of a `-` list |
| `Duplicate slug` | Two files with the same name |
| YAML parse error | Almost always indentation, or a `:` inside an unquoted value — wrap it in quotes |

Values containing a colon need quotes:

```yaml
title: "Technical Highlight: Token Economy"
```

---

## How it works

```
content/projects/*.md          ← you edit this
        │
        ▼
src/lib/projects.ts            ← reads, validates, throws on bad input (server only)
        │
        ▼
src/app/projects/page.tsx      ← Server Component, runs at build time
        │
        ▼
src/components/ProjectsView.tsx ← client UI: filter, cards, modal
```

`src/lib/project-schema.ts` holds the types and the tone colours, and is safe to import from client
components. `src/lib/projects.ts` touches the filesystem and must never be imported from a client
component.

Files starting with `_` are ignored, which is why `_TEMPLATE.md` doesn't show up as a project.

### Why files and not a database

For a handful of projects, markdown in git beats a database on every axis that matters here: the
site stays fully static (fast, free to host, nothing to keep running), content is version-controlled
and reviewable in a diff, and there is no admin UI to build or secure. A database would add hosting
cost, an auth surface, and a runtime dependency in exchange for nothing at this scale.

The loader is a clean boundary, though. `getProjects()` is the only thing that knows where content
comes from — swapping in Postgres later means rewriting that one function and nothing else.

If the goal is to *demonstrate* backend work, the portfolio's own content layer is the wrong place
to do it: nobody reviewing your application will ever see the admin UI. BrisPulse is where that
effort pays. See PLAN.md §5.
