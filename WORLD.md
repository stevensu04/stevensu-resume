# /world — Spec

**What:** a walkable, semi-gamified 3D world at `/world`, where visitors steer Steven's avatar around
one riverside block and learn who he is.
**Status of this doc:** design agreed, nothing built. Written 10 Nov 2026 from a design discussion.
**Since 26 Nov 2026:** `/world` 2.0 (a lit floating island, a Global view and first-person Explore) is
planned and logged in `WORLD2.md`, which supersedes §6's camera and lighting rules. Everything else here
(content rules, honesty grammar, accessibility) still applies.
Read alongside `PLAN.md` (positioning, priorities) and `CONTENT.md` (content rules — they apply here
in full).

---

## 0. Decisions already made

| Question | Decision | Why |
| --- | --- | --- |
| Where does it live? | **`/world`, its own route.** `/` is untouched. | `PLAN.md` §9 rejected Three.js on the hero for bundle, LCP and accessibility reasons. A lazy-loaded separate route doesn't contradict that. The recruiter with 45 seconds still gets the fast page. |
| How do you move? | **Steer the avatar**, plus a 60-second guided tour. | Steering is the game feel. The tour is for people who won't steer. Same scene, two drivers. |
| Mobile? | **Full interaction.** Tap-to-move is the primary touch input; a d-pad is secondary. | Tap-to-move behaves the same with a mouse and a finger and doesn't cover the screen. |
| How big? | **One riverside block**, about 80 × 60 m. Not two cities. **Grown to 80 × 88 m on 26 Nov 2026** by one street to the south (§3, zone 8). | One finished block beats three rough districts. The growth is one street, not a second district: +37.5% of slab, and its only stop is Club Velvet. **Three islands since 22 Dec 2026** (`WORLD2.md` §14): Brisbane, a southern island with South Bank and the airport, and Taipei. The stops are still 11. |
| Where do the models come from? | **Kenney, CC0:** City Kit Commercial, Suburban and Roads, plus the Watercraft Kit. A few hand-made blocks fill the gaps. Chosen 11 Nov 2026 after a side-by-side test (§6). | No Meshy subscription. Each kit is shaded through one small palette texture, which is the cheapest route to a consistent art direction for a non-artist. |
| Which avatar? | **The DECO7381 Steven rig**, reused with Team 41's permission. | Rigged, animated and already meshopt-compressed. See §9. |
| Real photos? | **In the Gallery**, unlocked by exploring. | Photos are the reward, never the gate. |
| Confidential projects? | **Generic geometry only**: a shuttered door, frosted glass. | Same rule as `ConfidentialPlaceholder` (`PLAN.md` §13). A modelled screen would be a new disclosure surface. |
| Is it a project? | **Yes, project #9**, with its own case study. | A WebGL scene that is fast, accessible and works with a keyboard is better engineering evidence than anything inside it. |

---

## 1. Why this exists, and the one condition

Three.js already appears in Steven's real work twice: Formosa Bauhaus (DECO7381) and Skyveil Studio
(Veilcore). The world is **evidence for a claim the site already makes**, not a new identity. That's
the only reason worth building it for.

The condition follows from it: **finished, or not shipped.** A janky world argues the opposite of
what it's for. If the art stalls at grey boxes (§13), `/world` stays unlisted until it doesn't.

`PLAN.md` §11 still holds: graduate programs barely read portfolios. This pays off mostly in direct
applications to startups and SMEs, and in interviews he has already reached. It does not outrank
`PLAN.md` §5.

---

## 2. What the visitor experiences

1. **`/world` paints a poster first.** A static isometric render of the block (plain `next/image`),
   the headline, and two buttons: **Take the 60-second tour** and **Walk it yourself**. The WebGL
   bundle only loads on click. A phone visitor who never taps pays almost nothing.
2. **Tour mode.** Steven walks the route himself (the walk animation already exists), the camera
   follows, and the headline card of each zone opens in turn. Next, previous and exit are always
   available. Finishing the tour counts every zone as explored.
3. **Walk mode.** Tap or click the ground and Steven walks there. WASD and arrow keys work on desktop,
   and a d-pad works on touch. Walking into a zone's trigger shows its objects; tap one to open its card.
4. **Always visible, top right:** *Read the CV* and *See all projects*. Never behind a menu.
5. **Bottom left:** the explored counter, `3 of 7`.
6. **The Gallery** fills one photo per explored zone and opens its door at 7 of 7.
7. **The exit noticeboard** is the last stop on the route, and it's reachable any time.

**Never gate information.** Every card can be opened from the first second. Only the photos are a
reward.

---

## 3. The map

Since 22 Dec 2026 there are three islands (`WORLD2.md` §14 has the plan to scale). North is up, and the
default view looks from the south-east.

```
   ┌────────────────┐    ┌───────────────────────────────────────────────┐
   │ TAIPEI         │    │ BRISBANE                                      │
   │                │    │  The Star       2 UQ Library     3 Government │
   │ skyline and    │    │                                    tower      │
   │ Taipei 101     │    │ ════════════ north street ═══════════════════ │
   │ (not walkable) │    │  6 Open-source  5 Skyveil        4 Shopfront  │
   │          ║     │    │    shed           museum                      │
   │          ║     │    │  7 Journey      Gallery     11 Park and ride  │
   │        runway  │    │    park                      12 Transit       │
   │          ║     │    │  8 Club Velvet  9 Seoul Garden  control centre│
   │ 1 E.SUN and    │    │                10 D.W. Steakhouse  → Exit     │
   │   StarLens     │    │ ════════════ night street ═══════════════════ │
   └────────────────┘    └──────────────────────╥────────────────────────┘
      ~ ~ ~ ~ ~ ~ ~   Brisbane River   ~ ~   Story Bridge  ~ ~  ferry ~ ~
                         ┌──────────────────────╨────────────────────────┐
                         │ SOUTHERN ISLAND                               │
                         │  Wheel, Streets Beach,   bus loop   ✈ Airport │
                         │  BRISBANE letters                   terminal  │
                         │ ════════════════ runway ═════════════════════ │
                         └───────────────────────────────────────────────┘
```

- **Eight content zones** count towards the explorer counter (seven until 26 Nov 2026, when zone 8 was added on the night street below the back row). There are
  **twelve** now (eleven until BrisPark's building, 24 Dec 2026). The Gallery, the airport and the exit are facilities, not zones: they have no number and
  don't count.
- **Scale:** Steven is rigged at 1.72 m. At about 2.2 m/s, the whole route takes 70–90 seconds at
  an easy pace.
- **The snake route is a suggestion, not a rail.** The block is open, so visitors can walk straight to
  any zone. Following it front to back simply tells the career in order.
- **Taipei is past tense only.** It is a place since 22 Dec 2026 (`WORLD2.md` §14, decision A1): stop 1,
  where the tour starts, with E.SUN, StarLens and the skyline behind them. The rule still holds. The words
  say arrival and look back (*Look back · Taipei · 2022–2024*, and *Back to Brisbane* once there), never a
  trip home. Nothing anywhere suggests moving back (`PLAN.md` §1, "Not on the site").

| # | Zone | Objects (cards) | Source |
| --- | --- | --- | --- |
| 1 | Taipei (*Ferry landing* until 22 Dec 2026; the id is still `ferry`) | E.SUN Commercial Bank · StarLens, closed door | `/about`, `starlens.md` |
| — | Airport | The crossing · the way to Taipei and back in Explore | **new** |
| 2 | UQ corner | Degree · volunteer noticeboard · EventNow stall | `/about`, **mostly new**, `eventnow.md` |
| 3 | Government tower | Finance Forms (frosted, padlocked) | `finance-forms.md` |
| 4 | Shopfront | Formosa Bauhaus · "one more thing" (on a fitting mirror) | `formosa-bauhaus.md`, **new** |
| 5 | Skyveil museum and theatre | Veilcore arcade cabinet | `/about` (no project file yet; see §8) |
| 6 | Open-source shed | Eco Router | `eco-router.md` |
| 7 | Journey park (*Prototype park* until 25 Dec 2026; the id is still `park`) | JourneyMate: the pavilion, with the lawn round it | `journeymate.md` |
| 8 | Club Velvet | The club, with its bouncer and queue out front | `club-velvet.md` |
| 9, 10 | Seoul Garden, D.W. Steakhouse | Two part-time jobs | `src/lib/world.ts` |
| 11 | Park and ride (id `parkride`) | BrisPark | `brispark.md` |
| 12 | Transit control centre (id `transit`; number 11 until 24 Dec 2026) | BrisPulse | `brispulse.md` |
| — | Gallery | 7 photos | **new** |
| — | Exit noticeboard | Positioning, availability, work rights, links | `src/lib/site.ts` |

**Easter egg:** one tennis racquet leaning on a fence near the UQ corner (Tamkang Tennis Club
president). Steven reacts to it, and that's all. It has no card and doesn't count.

---

## 4. Honesty grammar

A 3D world makes everything look built. That's the biggest risk in this whole feature, so the
geometry has to say the same thing the status badge says.

| What exists | Geometry | Used for |
| --- | --- | --- |
| Shipped or live | Full building or stall, lit, door open | Eco Router, EventNow, Formosa Bauhaus, BrisPulse, BrisPark |
| Shipped but confidential | Real building, **deliberately opaque**: shuttered, frosted, padlocked | StarLens, Finance Forms |
| In progress | Scaffolding and a crane | Nothing at present (Formosa Bauhaus until 16 Nov 2026) |
| Shipped and live, but a one-weekend build | Full building, lit, with the door held only by a rope; the people outside play the game's own rule (see §3, zone 8) | Club Velvet |
| Interactive prototype | **Never a building:** a scale model on a plinth, or open ground with nothing on it that has a door | JourneyMate, as a park since 25 Dec 2026 (a model on a plinth before that, as was ParkEase, BrisPark's prototype, until 24 Dec 2026) |
| Concept | Blueprint table with a translucent wireframe and no walls | Nothing at present (BrisPulse until 26 Nov 2026) |

Rules:

1. **Geometry is authored per project, not derived from `status.tone`.** The tones don't map cleanly.
   `eventnow.md` is tone `blue` ("Course Project · Solo Build") but it's live and deployed. JourneyMate
   is also `blue`, and it's a prototype. The test for every object is that it must never look more
   built than its status label says.
2. **Print `status.label` on every project card, verbatim**, read from the markdown. Geometry can be
   misread. A sentence can't.
3. **No invented interiors and no invented screens.** Confidential objects stay closed.
4. **Real marks only where Steven chose them.** The UQ crest (he is an alumnus) and E.SUN's logo
   (his employer) are shown because he supplied them and decided to use them on 11 Nov 2026. Star
   Trade's mark (the bolt alone, no Chinese name and no wordmark, at his request) joined them on
   27 Nov 2026, on the StarLens building. They mark where he studied and worked, and nothing else. There are still no government crests
   (Finance Forms stays frosted), and no mark goes on a project that isn't Steven's own. A city
   landmark is not a brand: Taipei 101 implies nobody's endorsement, so it is
   modelled as itself.
5. **If BrisPulse's walking skeleton ships** (`PLAN.md` §5), it moves from the blueprint table to a
   building. That move is the reward for doing the real work. **Done 26 Nov 2026:** BrisPulse is live,
   so it has a building (now zone 12). **And 24 Dec 2026:** so is BrisPark, which had ParkEase's plinth (zone 11).

---

## 5. "Semi-gamified": the complete list

**In:**
- **Explorer counter:** `N of 7`.
- **Light-up on visit:** zones start slightly desaturated and come to full colour once explored, so
  one glance shows what's left. This is the whole delight budget, and it costs almost nothing.
- **Gallery unlock:** one photo per zone, and the door opens at 7 of 7.
- **One easter egg:** the tennis racquet.

**Out, and not to be revisited:** achievements, badges, XP, levels, scores, timers, inventory,
quests, and any gating of facts. Never gamify a credential. "LVL 6.0 GPA" is the failure mode that
ends the conversation. **Make the interaction playful and keep the text plain.**

---

## 6. Art direction

> **Superseded in part by `WORLD2.md` (26 Nov 2026).** The world is now **lit**: real light and baked
> soft shadows, Lambert materials, lamps that glow (D2). It's a **floating island** with Taipei on an
> islet (D4; an island of its own since 22 Dec 2026), and the camera plan moves to perspective with free orbit (D3, Phase 2). The rules below
> about unlit `MeshBasicMaterial`, "no real-time lights, no shadow maps" and "no free orbit" no
> longer apply. The rest (kit first, palette discipline, bring the avatar down to the world's
> style, occlusion fade, idle motion) still does.

**A diorama on a table.** The block sits on a floating slab with rounded edges and a soft shadow
underneath. All four reference reels use this frame, and it makes everything in the scene read as a
model, the avatar included.

- **Kit first: Kenney.** City Kit Commercial (2.1), Suburban (2.0) and Roads, plus the Watercraft Kit,
  all CC0. Nothing from any other kit family, Kenney's own Nature Kit included (see the comparison
  below). Hand-make only what the kits don't have: noticeboard, blueprint table, three plinths, exit
  sign, shuttered door, the Formosa Bauhaus shopfront, river surface, pier, palm trees and the ferry. All of it
  is box-level work in Blender, coloured from the kits' colormaps.
- **Palette:** six colours plus one accent, picked from the kits' colormaps. The accent is the site's
  `blue-600`.
- **Lighting:** bake it, as a lightmap or vertex colours, and use `MeshBasicMaterial`. No real-time
  lights, no shadow maps, no post-processing. This is both the mobile-performance answer and the look
  itself.
- **The avatar must be brought down to the world's style.** The DECO7381 rig carries a photo-derived
  texture, while the kit is flat-shaded. A realistic figure in a cartoon world looks wrong in a way
  visitors feel but can't name. Fix it on the avatar side: flat or toon material (adapt `relight.ts`)
  and a 256 px texture. At isometric distance he's 60–80 px tall on screen, so detail is invisible
  anyway. Never make the world more realistic to match him.
- **Scale:** one Kenney road tile is 8 m (two lanes plus footpaths), so the city kits run at 8 m per
  unit. On that scale a mid-rise is about 10 m and the tallest skyscraper about 33 m. The Watercraft
  Kit uses its own unit, so it is scaled per model.
- **Camera:** orthographic, **pitch locked**, follows the avatar. Azimuth turns only in 90° steps,
  from two buttons or Q/E. Free orbit destroys the isometric look within seconds.
- **Occlusion:** when a building hides Steven, fade it. A visitor notices this immediately if it's
  missing.
- **Idle motion is what makes it alive,** more than polygon count: water swell (vertex shader), trees
  swaying (the banyan's crown included), the arcade screen flickering, a ferry crossing every ~30 s. All
  of it is cheap. All of it stops under `prefers-reduced-motion`.

### Kit comparison (11 Nov 2026)

All three candidates went side by side on a local test page, at the same real-world scale and
through the §6 camera, with `MeshBasicMaterial` standing in for the shipped look.

| | Kenney City Kit ×3 + Watercraft | KayKit City Builder Bits (free) | Quaternius Downtown City MegaKit |
| --- | --- | --- | --- |
| Format | GLB, external `Textures/colormap.png` | glTF + `.bin` | glTF |
| Texture | One 512 px colormap per kit, four in all | One 1024 px gradient atlas | "Shared texture sets" |
| Unlit | Holds up: the shading is painted into the colormap | Holds up, for the same reason | Not tested |
| Coverage | Skyscrapers, low-detail backdrop towers, bridge and pillars, construction fence and cones, houses, fences, two trees, boats, buoys | 8 low-rise buildings (tallest ~12 m), roads, cars, props, one bush. No trees, water, boats or towers. The park is in the paid EXTRA. | 315 modular pieces; buildings are assembled wall by wall |
| Size | 25 models in the test, 11,074 tris | 13 models, 7,201 tris; the whole free set is 1.7 MB | The free zip alone is 223 MB |

- **Kenney wins on coverage.** It's the only family that covers zones ①, ③ and ④ (boats, towers,
  a building site) without leaving the family.
- **Kenney's Nature Kit is out.** It has no texture: each model has two to four flat PBR colours,
  designed to be lit. Rendered unlit, it goes pastel and flat next to the city kits. The river tiles
  and palms are what it would have added, and they're cheaper to hand-make than to rebake. Use
  Suburban's `tree-large` and `tree-small` instead.
- **No ferry in the Watercraft Kit looks like a CityCat.** The ocean liners read as the Titanic.
  Hand-make a small catamaran, or adapt `boat-speed-*`.
- **Four colormaps, not one.** Either merge them into one atlas in the `gltf-transform` step, or
  accept four materials. That's four draw calls once merged per material, well inside the < 80 budget.
- **Source files:** `kenney_city-kit-commercial_2.1.zip`, `kenney_city-kit-suburban_20.zip`,
  `kenney_city-kit-roads.zip` and `kenney_watercraft-pack.zip` from kenney.nl. They stay out of the repo.
  Only the processed GLBs in `public/world/` get committed. kenney.nl refuses non-browser downloads, so
  fetch them by hand.

---

## 7. Card copy

### Card anatomy

- **Line 1:** name · `status.label` for projects; org · role or place · dates for career cards.
- **Body:** at most three sentences, ~45–60 words, first person, the way he'd say it in an interview.
- **Last sentence states the boundary**, where one exists ("proposed, not built", "nothing is wired to
  a sensor", "the glass stays frosted"). Drawing your own line reads as knowing where it is.
- **One link out**, to the real content.
- **No sentence copied from `/projects` or `/about`.** These are the same facts told another way. The
  only repeated line on the whole site is `site.summary`, and it appears once, on the exit noticeboard.
- **Banned words** from `PLAN.md` §1 still apply: no "student", "passionate about" or "freelancer".
  "UQ Graduate Union of Taiwanese Students" is a proper noun and is fine.

### 1 · Taipei

*Ferry landing* until 22 Dec 2026. The crossing moved to the airport then, with its words unchanged.

> **E.SUN Commercial Bank** · Taipei · Aug 2022 – Apr 2024
> Two years on the customer side of workflows somebody else had designed. I worked with the digital
> banking team to fix the worst of them and cut client wait times by 10%. Then I decided I'd rather
> build them than work around them.
> → See the full timeline

> **StarLens** · Shipped in Production
> Taiwan's green-power trading desk ran on scattered Excel exports and manual crawls. Four weeks, team
> of two: I built nightly Airflow pipelines into MongoDB and took page latency from 4s to under 2s.
> The interface is proprietary, so this door stays shut.
> → Read the case study

### Airport

> **The crossing** · Taipei → Brisbane
> Banking was stable and structured, and after a while it stopped pulling me forward — so I went
> looking for what would. Once I threw myself into learning IT, I found opportunity and challenge in
> equal measure. The AI era began while I was still at the bank, and I sensed it would start
> replacing the work people do. So I moved to the side that builds it — and that sense keeps
> proving right.

This is the only card on the site that isn't on the CV, and it answers the question interviewers
actually ask. It's translated from Steven's own three points (10 Nov 2026), plus an ending he
approved. At four sentences and ~73 words it's over the card limits, which this one card earns.

- **"while I was still at the bank"** comes from the dates. E.SUN ran Aug 2022 – Apr 2024, which
  spans ChatGPT's launch in Nov 2022, so he saw the shift from inside the industry it was coming for.
- **危機感 means AI replacing people.** Steven confirmed this on 10 Nov 2026. It's rendered as
  "replacing the work people do" rather than "replacing people". The meaning is the same, but on a
  page asking to be hired it reads as an observation, not alarm.
- **"So I moved to the side that builds it"** was added with Steven's approval. It answers "won't AI
  replace developers too?" before anyone asks, and it sets up `site.summary` on the exit board ("I
  write the code that replaces it").
- The word "passion" is deliberately absent. `PLAN.md` §1 bans "passionate about", and "it stopped
  pulling me forward" shows the same thing without the cliché.

Below the card, in Explore only, a button to the other city (22 Dec 2026):

> Look back
> **Taipei · 2022–2024**

From Taipei the same button reads **Back to Brisbane**, and it also stays on screen at the bottom left.

### 2 · UQ corner

> **Master of Information Technology** · The University of Queensland · Feb 2025 – Nov 2026
> GPA 6.0/7.0, Distinction average. Databases, HCI, cloud, algorithms, information retrieval.
> Graduating November 2026.
> → Education

> **Off the timetable**
> Vice President of the UQ Graduate Union of Taiwanese Students — strategic planning for 100+ members
> and the university liaison work nobody volunteers for. Social media coordinator for the Australia
> Career Forum, writing the copy that filled rooms of 50+. Both taught me more about stakeholders than
> any course did.
> → Activities

> **EventNow** · Course Project · Solo Build
> Small Brisbane organisers juggle listings, registrations and attendee lists across separate tools.
> EventNow does the lot — type "tech meetup at Fortitude Valley next Friday for 80 people" and an
> agentic parser fills the form, constrained to real venues. Django, HTMX, DRF, Postgres, built solo.
> → Try the demo

### 3 · Government tower

> **Finance Forms Automation** · Shipped in Production
> The department processed invoices on paper, so validation depended on whoever happened to be
> looking. I built the digital approval workflow on Power Apps, Power Automate and SharePoint —
> projected to cut processing time by 30%. It's a government interface, so the glass stays frosted.
> → Read the case study

### 4 · Shopfront

> **Formosa Bauhaus** · Winner · Smart Tech Award · UQ Illuminate 2026
> Single-image 3D generators turn one product photo into a whole mesh, so most of what a shopper
> rotates was never photographed — it was inferred. Our storefront labels which surfaces came from
> evidence and which the AI invented. Team of six; I built the merchant console and the store's
> shopping flow, and joined them to the live backend.
> → Read the case study

> **One more thing**
> The version of me you're walking around came out of this project.

### 5 · Skyveil museum and theatre

> **Skyveil Studio** · Co-founder · Aug 2026 – Present
> An independent studio making hand-tracked browser games — webcam in, no controller, no download.
> Our first title, Veilcore, is built as a museum and a theatre. The team made it together, and I
> worked mostly on its Cradle and Archery rooms. It took second place, UQRL Best Exhibition, at UQ
> Reality Labs' Exhibition Night 2026. Built with MediaPipe and Three.js — the second of which
> you're standing in.
> → See the experience

### 6 · Open-source shed

> **Eco Router** · Open Source · v0.1 on npm
> The same GPU job emits several times more CO₂ depending on which grid powers the datacentre, but
> region pickers only show price and latency. Eco Router maps all 134 AWS, Google Cloud and Azure
> regions to their grids so an agent can ask which is cleanest. The source is public — that's the
> point of this one.
> → Read the source on GitHub

### 7 · Journey park

(BrisPulse and BrisPark started here, and their cards are still listed here; they are stops 12 and 11 now.)

> **BrisPulse** · Capstone · Concept & Design
> Mapping tools optimise travel time and ignore how crowded a station exit feels. I scoped the system,
> designed the data architecture and prototyped the interface — including spatial-equity guardrails,
> so a "calmer" route never redistributes crowds onto residential streets. The Django and
> GTFS-Realtime stack is proposed, not built.
> → Read the case study

> **BrisPark** · Live · Deployed
> Is it worth driving into Brisbane, or is the train the better deal? I took a Figma prototype three of
> us designed and rebuilt it as a live site that prices parking, park & ride and public transport for
> the same trip. It works from the council's forecast, so it can't tell you which bays are empty.
> → Compare a trip

> **JourneyMate** · Interactive Prototype
> Travel planning is spread across five or more apps. JourneyMate puts it in one, with a token
> economy — you earn tokens by checking in daily, and they meter what the AI costs to run. Vanilla
> JavaScript, built in the UQ Ventures program.
> → Open the demo

### Gallery

Door, while locked:

> **The gallery**
> Seven places, seven photographs. Opens at 7 of 7.

One line per photo. These captions show the register. Steven supplies the photos and final wording.

> *Headshot* — "This is me. Hello."
> *Tennis* — "Tennis Club president at Tamkang. Still play. Still lose to the same people."
> *Track* — "School team, track and field."
> *GUTS* — "The committee, 2026."
> *Brisbane* — "First week here, February 2025."

### Exit noticeboard

> **Before you go**
> I came from banking, so I ask why the workflow exists before I write the code that replaces it.
> Graduating Nov 2026 · Available for 2027 graduate programs · ⟨work rights⟩
> → Download the CV  → Email  → LinkedIn  → GitHub

`⟨work rights⟩` reads `site.workRights`, which is currently `null`, and the clause is omitted while
it is. Visitors who reach this board are the most likely to get in touch, so leaving the line empty
costs more here than anywhere else on the site.

---

## 8. Where the content lives

The world is **a view over existing content, not a second copy of it.** It follows the same
single-source rule as `CONTENT.md`.

- **Project cards:** add an optional `world` block to the project front matter, validated by
  `src/lib/project-schema.ts` in the same fail-loudly way as everything else:
  ```yaml
  world:
    zone: open-source-shed
    card: |
      The same GPU job emits several times more CO₂ ...
  ```
  `title`, `status.label` and the links come from the existing fields, so they can't drift.
- **Everything else** (career cards, noticeboard, crossing, gallery captions, exit) goes in
  `src/lib/world.ts`, a single source like `site.ts`.
- **Skyveil has no project file.** Its card currently has nothing to read from, so its link points to
  `/about#experience`. Adding `content/projects/veilcore.md` would fix this properly and give the most
  Three.js-relevant work its own entry. **Recommended.**
- **Links out need routes to land on.** Every "Read the case study" wants `/projects/[slug]`
  (`PLAN.md` §6). Until that exists, cards open `/projects` and the visitor has to find the card
  again.

### New content Steven has to produce

| Item | Size |
| --- | --- |
| The crossing: why he left banking | **Done** (§7), from Steven's own three points |
| Noticeboard copy | Draft above; he adjusts the tone |
| Seven photos and seven captions | The real time cost is digging through albums |
| `site.workRights` | One line |
| Veilcore: is it publicly playable, and does it get a `veilcore.md`? | One decision |
| Formosa Bauhaus console screenshot | `formosa-bauhaus.md` still has no `img`, and its "before the 26 Oct showcase" note is now overdue |

About 700 words of English in total, roughly half a focused day. The photos will take longer than the
writing.

---

## 9. Technical architecture

Verified against `node_modules/next/dist/docs/` and the installed tree on 10 Nov 2026. Version numbers
were checked against npm on the same day.

### Stack

```
three@0.187.0
@react-three/fiber@9.8.2
@react-three/drei@10.7.9        deep imports only
@gltf-transform/cli             devDependency, offline asset step
```

- **R3F 9.8.x bundles its own reconciler.** Don't install `react-reconciler`. Its peer range is
  `react >=19 <19.4`, which the declared `19.2.4` satisfies.
- **The App Router runs Next's vendored React** (`19.3.0-canary`, aliased in
  `node_modules/next/dist/build/create-compiler-aliases.js`), not the `react@19.2.4` in
  `package.json`. The internals symbol R3F depends on exists in both builds. The risk is low but not
  zero, which is why M0 exists.
- **React Compiler is on** (`reactCompiler: true`). It doesn't conflict with R3F, because mutations
  in `useFrame` happen outside render. If a component misbehaves, opt it out with `"use no memo"`.
  Don't switch the whole site to annotation mode.
- **Turbopack is the default for dev and build.** Adding a `webpack` key makes `next build` fail.
  Configure anything extra under `turbopack`.
- **`drei` barrel imports can add 200 kB+.** Add `three` and `@react-three/drei` to
  `experimental.optimizePackageImports`, and still import deep paths by hand.

### Route shape

```
src/app/world/page.tsx      Server Component — exports metadata, renders the shell
  └─ WorldShell.tsx         "use client" — dynamic(() => import('./Scene'),
                              { ssr: false, loading: () => <Poster/> })
       └─ Scene.tsx         <Canvas> and everything 3D
```

That order is required. `ssr: false` isn't allowed in a Server Component
(`01-app/02-guides/lazy-loading.md`), and the same doc notes automatic code splitting isn't supported
when a Server Component dynamically imports a Client Component. `ssr: false` also removes every
hydration hazard: `document`, `devicePixelRatio`, measured canvas size and unseeded randomness. Keep
three out of `src/app/page.tsx`. It's already `"use client"`, so any import there pulls the library
into the homepage chunk.

### Interaction

- **Picking:** R3F's `onClick` and `onPointerOver` on meshes. No manual `Raycaster`. Set
  `raycast = null` on scenery so only the ~15 interactive objects are tested.
- **Cards are real DOM**, positioned from `vector.project(camera)` in `useFrame`. Don't use drei's
  `<Html transform>`, which throws away selection, focus order and the accessibility tree.
- **Movement:** a kinematic controller on the XZ plane, clamped to a hand-authored walkable polygon.
  Tap-to-move raycasts the ground plane and walks a straight line, which is enough for an open block.
  **No physics engine.** Rapier's ~600 kB of WASM would solve a problem this world doesn't have.

### Reused from DECO7381 (with Team 41's permission)

Paths are relative to `DECO7381/team-41-formosa-bauhaus/src/prototype/`. Credit Team 41 in each
ported file's header comment and in the case study.

| File | Reuse | What changes |
| --- | --- | --- |
| `public/models/steven/optimised/*.glb` | The avatar | See the size note below |
| `src/storefront/scene/StevenCharacter.tsx` | Nearly as-is: clip cross-fade, SkeletonUtils clone, hidden until posed | Drop the `../../auth/body` dependency and use the fixed rig body |
| `src/storefront/scene/clipScale.ts` | As-is | — |
| `src/storefront/scene/relight.ts` | Adapted | Flat or toon instead of relit PBR, to match the kit (§6) |
| `src/storefront/scene/JourneyController.tsx` | **Input layer only**: key map, pointer capture, `AvatarMotion` state, `AvatarBoundary` | Its layout (`mallLayout`, `forestLayout`), `journey`, `gardenSound` and camera imports are all replaced |
| `src/storefront/Storefront.tsx` (`storefront__touch`) | The d-pad buttons, as the secondary touch input | Tap-to-move is new code |
| `src/storefront/scene/cameraMode.ts` | **Not reused** | Written for a perspective follow and first-person camera. This world is orthographic. |
| `secret-garden.glb` (18 MB), `garden-walk.glb` (12 MB), `daylight.hdr` (6.9 MB) | **Not reused** | Far too heavy for mobile, and the wrong art style |

**Avatar size note.** All six optimised GLBs embed the full 28k-triangle mesh and its WebP texture,
roughly 1.1 MB each. `StevenCharacter` loads four of them (rigged, idle, walk, run), about **4.4 MB, of
which ~3.3 MB is duplicate**. Fix it with one offline `gltf-transform` pass: keep the mesh only in the
rigged file and strip mesh and texture from the three clip files. Expected total is ~1.1 MB plus small
clip files, but **measure it after the pass**. Reducing to 256 px for the flat look (§6) shrinks it
further.

### Performance budget

| Item | Budget |
| --- | --- |
| `/` and `/projects` first-load JS | **Unchanged.** If either moves, something leaked. |
| `/world` JS on top of the ~200 kB every route shares | ≤ 350 kB gzip (M0 measured ~233 kB) |
| Scene GLB | ≤ 1.5 MB target, 2.5 MB hard ceiling |
| Avatar (after the fix above) | ~1.2 MB |
| Draw calls / triangles | < 80 / < 150k |
| Mid-range Android | 45–60 fps, `dpr={[1, 1.5]}` |
| Poster paint | < 1.5 s |
| Interactive on 4G | ≤ 4.5 s |

The JS rows are measured from M0 onwards (§11). The rest are still planning estimates. **`next build`
no longer prints per-route sizes.** Next 16 removed them (`02-guides/upgrading/version-16.md`), so
measure in the browser instead: run `next start`, load each route, and sum the Resource Timing
`encodedBodySize` of its scripts.

**Assets:** **meshopt over Draco**, because its decoder is smaller and faster on weak ARM cores, and
low-poly models gain little from Draco. The output goes into `public/world/`. Scenery repeats use
`InstancedMesh`. Load in this order: poster, then ground and buildings, then props and the avatar
behind a second `Suspense` boundary.

- **Kit:** `npm run world:kit` (`scripts/build-world-kit.mjs`) reads the four Kenney zips from
  `~/Downloads`, or from a path you pass it. It keeps only the models the block uses and writes
  `public/world/kit.glb`: one named node per model, run through `dedup`, `prune`, `weld`, `reorder`,
  `quantize` and meshopt. Rerun it whenever `placements.ts` needs a model that isn't in the kit yet.

---

## 10. Accessibility and fallbacks: non-negotiable

This site claims HCI credibility. A 3D world that fails here undoes it.

- **Nothing exists only in the world** except the crossing, the noticeboard copy and the Gallery
  photos. Those three should also appear on `/about`, so that losing the canvas loses nothing.
  **The crossing is done:** on 10 Nov 2026, `/about`'s "This sparked my passion…" sentence was
  replaced with a shorter version of it, worded differently so the card isn't a copy (§7).
- **Keyboard:** Tab cycles objects in route order with a visible focus ring, and the camera eases to
  each one. Enter opens, Escape closes, arrows and WASD move, Q and E rotate the view. The open card
  traps focus.
- **Screen readers:** the canvas is `aria-hidden`. Underneath it sits a real ordered list of zones and
  cards as links and buttons.
- **`prefers-reduced-motion`:** no idle motion, no camera easing, no ferry. The tour becomes a stepper
  with cuts, and the avatar stays in idle.
- **No WebGL2:** probe `canvas.getContext('webgl2')` before mounting. If it fails, stay on the poster
  and render the zone list as cards underneath. The site's browser baseline (Chrome 111+, Safari 16.4+)
  has WebGL2 throughout, so this mostly catches blocked GPUs.
- **Slow device:** an FPS watchdog falls back to the poster after a few bad seconds. Pause the render
  loop on `visibilitychange` and when the canvas leaves the viewport.
- **Sound** is off by default, with a toggle. Never autoplay.

---

## 11. Milestones

Planning numbers for AI-assisted part-time work. M3 is smaller than a from-scratch estimate because of
the reuse in §9.

| | Milestone | Hours |
| --- | --- | --- |
| **M0** | **Gate.** A `<Canvas>` renders a spinning cube on `/world` under Turbopack and the React Compiler. A click fires. Prod build and Vercel deploy are green. Measure per-route JS in the browser (§9). | 4–6 |
| M1 | Ortho camera, slab, placeholder blocks, tap-to-move on a flat plane, click opens a DOM card | 10–14 |
| M2 | Scene built from the kit, palette, baked light, idle motion | 15–25 |
| M3 | Avatar ported, clip-only GLBs, flat relight, keyboard + d-pad + tap-to-move | 6–10 |
| M4 | `world` schema field, `world.ts`, all cards, tour, counter, Gallery unlock | 8–12 |
| M5 | Mobile performance pass, fallbacks, keyboard, screen reader, reduced motion | 12–18 |
| M6 | Occlusion fade, easter egg, sound toggle, case study write-up | 8–12 |
| | **Total** | **~63–97** |

### M0 results (11 Nov 2026)

**Passed locally.** `src/app/world/` has the Server page, the client shell with `ssr: false`, and a
spinning cube. These are script bytes, gzip, measured on `next start` in the browser:

| Route | Before | After |
| --- | --- | --- |
| `/` | 210.0 kB | 210.0 kB |
| `/projects` | 199.8 kB | 199.8 kB |
| `/about` | 199.4 kB | 199.4 kB |
| `/world` | — | 432.7 kB in total. One 238.1 kB chunk (904 kB raw) is three + R3F. |

- R3F renders under the vendored React canary with the compiler on. `useFrame` animates. Clicking the
  cube counts, and clicking empty space doesn't. The `dpr` clamp holds: a 1024 px canvas gets a
  1536 px backing store.
- The three + R3F chunk falls inside the §3 estimate of 215–250 kB. Its size is consistent with R3F
  pulling in the whole three namespace, so `optimizePackageImports` for `three` probably won't shrink
  it. Revisit in M5 only if the budget gets tight.
- `@react-three/drei` isn't installed yet because M0 didn't need it. Add it when M1 needs a specific
  helper, and use deep imports only.
- Pinned: `three@0.187.0`, `@react-three/fiber@9.8.2`, `@types/three@0.187.0`. No `react-reconciler`
  was hoisted, and `npm audit` flags nothing new from them.
- One console warning, `THREE.Clock: This module has been deprecated`. It comes from R3F's internals
  on three 0.187, not this code. It's harmless and will go away when R3F moves to `THREE.Timer`.
- **Vercel:** deployed from `988151b` and checked live. The cube renders, clicks count, the page is
  `noindex, nofollow`, and the console is clean.
- **Not yet verified:** the reduced-motion branch (the test browser can't emulate the media query) and
  a real phone.

**Asset kit decided: Kenney** (§6). Ship M1 behind the unlisted URL within the first week, so something
real exists on the internet early.

### M1 results (11 Nov 2026)

**Passed locally**, in dev and on `next start`. The parts:

- `zones.ts`: the §3 layout as data (metres, +z away from the river), plus the slab, river and walkable
  bounds.
- `scene/Stage.tsx`: the slab, river, Taipei skyline and one grey block per zone.
- `scene/Player.tsx`: the kinematic walk and the camera rig.
- `scene/CardAnchor.tsx`: projects the open zone onto its DOM card.
- `scene/shading.ts`: boxes whose faces carry fixed light in vertex colours, so even the placeholders
  use `MeshBasicMaterial` with no real-time light (§6).

What works:

- Tap or click the ground and Steven walks there at 2.2 m/s. Clicking the river clamps the target to
  the bank.
- Tap a block and its card opens at once while he walks over (§2: never gate information).
- Focus moves to the card's close button. Escape or tapping the ground closes the card.
- Q, E and two buttons rotate the view in 90° steps, with easing. Under reduced motion there is no
  easing and he moves instantly.
- On `sm` and up the card is pinned above its block. On a phone it is a bottom sheet.

Bundle:

- `/`, `/projects` and `/about` load byte-identical chunks to the M0 build (same hashes). To check
  this, M1 was stashed, M0 rebuilt, and the two compared.
- `/world` totals 446.7 kB against the shared 201.7 kB, so it adds about 245 kB, still inside the
  350 kB budget. All the world code lives in the three + R3F chunk (247 kB gzip).
- **Measure on a second navigation.** The first page load after `next start` over-counted by about
  13 kB, and that is where M0's 210.0 kB came from. The real shared baseline is 201.7 kB.

Decisions made while building:

- **The skyline hides when the camera looks from the river side** (azimuth steps 1 and 2). From there
  it would stand between the camera and the block, and a backdrop only works behind.
- **Zoom:** about 48 m across on a desktop, so Steven is about 37 px tall. Pixels per metre never drop
  below 14, so on a phone he stays about 24 px tall, and the camera follows him. That is shorter than
  §6's 60–80 px, which was a texture-budget estimate. Revisit with the real avatar in M3.
- **Walkable area is a rectangle** for now. The polygon arrives with the real buildings in M2.

Not in M1, per §11: the poster (cards render once the scene loads), the counter, the tour, real card
copy (M4), WASD and d-pad (M3), the screen-reader list and focus trap (M5).

### M2 results (11 Nov 2026)

**Passed locally** in dev and on `next start`. The grey blocks are gone. The block is now built from
the Kenney kit plus hand-made props.

- **`public/world/kit.glb`:** 36 models in 4 materials (one colormap per kit). The file is 291 KiB,
  and 153 kB goes over the wire with gzip. That's about a tenth of the 1.5 MB scene budget.
- **`placements.ts`:** every model placement, in metres. A placement names a model, its centre and
  quarter turns. The kit's own bounding box stands the model on the ground and gives its collision
  footprint. The file can't be called `layout.ts`, because Next would treat that as the route's
  layout.
- **`scene/KitInstances.tsx`:** one `InstancedMesh` per model part. **`scene/Props.tsx`:** the
  hand-made parts.
  - Pier, CityCat-style ferry, StarLens shutter, frosted door with padlock, volunteer and exit
    noticeboards, building-site core with scaffolding and crane, arcade cabinet, park grass, blueprint
    table and two plinths.
  - Every static box is merged into one mesh, with colour and light both baked into vertex colours.
- **Honesty grammar (§4) in geometry:**
  - EventNow and Eco Router: open, full buildings.
  - StarLens: shuttered. Finance Forms: frosted and padlocked.
  - Formosa Bauhaus: a concrete core, scaffolding and a crane.
  - ParkEase and JourneyMate: scale models on plinths.
  - BrisPulse: a translucent wireframe on a blueprint table.
- **Idle motion (§6):**
  - The river swells in a vertex shader.
  - A ferry crosses every 30 s and spends 8 s at the pier.
  - The crane's jib turns, and the arcade screen flickers softly.
  - All of it stops under reduced motion.
  - Trees don't sway yet. They're instanced, so swaying needs a shader. That's left for M6.
- **Walking:** Steven slides round building and prop footprints, can walk out onto the pier, and
  clicking the river clamps his target to the bank. Tapping a zone opens its card and walks him to a
  point just south of it.
- **Taipei** uses Kenney's 188-triangle low-detail towers, scaled, tinted towards the sky, and set
  further back. It still hides when the camera faces it from the river side.
- **Loading:** a "Loading the block…" status shows until the kit has mounted.

Measured:

| | Budget (§9) | M2 |
| --- | --- | --- |
| Draw calls | < 80 | 45, down from 91 before the props were merged |
| Triangles | < 150k | 23,179 |
| Scene GLB | ≤ 1.5 MB | 291 KiB (153 kB over the wire) |
| `/world` JS on top of shared | ≤ 350 kB | ~271 kB (472.6 vs 201.7). GLTFLoader and the meshopt decoder added ~26 kB. |
| `/`, `/projects`, `/about` | unchanged | `/` is still 201.7 kB |

Not yet:

- The E.SUN sign text and any lettering. That needs a font, and comes with the M4 cards.
- Zone light-up on visit (M4), occlusion fade (M6) and the racquet on its fence (M6).
- A real phone. The FPS numbers on a mid-range Android are the open M5 question.

### M3 results (11 Nov 2026)

**Passed locally** in dev and on `next start`. The blue box is gone and Steven walks the block.

- **`public/world/steven.glb`** is built by `npm run world:avatar` (`scripts/build-world-avatar.mjs`)
  from the DECO7381 optimised GLBs.
  - It keeps one copy of the mesh and moves the Idle, Walk and Run clips onto that skeleton, matching
    bones by name.
  - The mesh is simplified from 28,166 to 9,310 triangles. UV seams stop it going lower.
  - The texture is now a 256 px JPEG instead of a 2048 px WebP.
  - **Result: 340 KiB, and 250 kB over the wire, against the 4.4 MB the storefront loaded.** Gzip
    barely helps because the data is already meshopt-compressed.
  - The texture step uses macOS `sips`, so the script is macOS-only. That's fine for a one-off asset
    step.
- **`scene/Avatar.tsx`** adapts Team 41's `StevenCharacter`. It keeps the clip cross-fade and the
  rule that he stays hidden until posed. What changed:
  - `useLoader` and a plain `AnimationMixer` replace drei, so drei is still not installed.
  - The material is a flat `MeshBasicMaterial`, so the relight step is no longer needed.
  - It uses the fixed rig body.
  - `clipScale.ts` is ported unchanged, so he no longer grows 18 cm when he stops.
- **Figure scale is 1.2**, so he stands about 2 m tall against Kenney's ~2.5 m doors. A soft contact
  shadow sits under him, because a light-clothed figure on light pavement disappeared without one.
- **Camera zoom:** about 34 m across on a desktop, so he's ~55 px tall, close to §6's 60–80 px. The
  floor is 16 px/m on phones, where he's ~30 px tall.
- **Input:**
  - Tap-to-move works as before. A tap more than 14 m away makes him run at 4.4 m/s instead of
    walking at 2.2 m/s.
  - WASD and the arrow keys move relative to the view, and Shift runs. A held key cancels any tap
    target. Arrow keys no longer scroll the page.
  - Releasing keys on window blur stops him, so he doesn't keep walking.
  - On coarse pointers there's a d-pad, Team 41's `storefront__touch` buttons with pointer capture.
- **Fallback:** while `steven.glb` loads, the old box stands in. An error boundary, Team 41's
  `AvatarBoundary`, keeps the box if the file fails.
- **Reduced motion:** he holds the first frame of Idle and moves without a walk cycle.

Measured:

| | Budget (§9) | M3 |
| --- | --- | --- |
| Avatar | ~1.2 MB | 340 KiB, 250 kB over the wire |
| Scene GLBs total | ≤ 1.5 MB | 627 KiB (kit + avatar), 403 kB over the wire |
| `/world` JS on top of shared | ≤ 350 kB | ~290 kB (491.7 vs 201.7). SkeletonUtils and the avatar code added ~19 kB. **About 60 kB of headroom is left.** |
| `/`, `/projects`, `/about` | unchanged | `/` is still 201.7 kB |

Not yet:

- **Walk-cycle speed versus ground speed.** The clips play at their authored rate. At 2.2 m/s his
  feet slide a little. Tune `timeScale` per clip once it can be watched on a real screen at 60 fps.
- The camera doesn't ease on Tab between objects yet. That's M5's keyboard pass.
- A real phone, still.

### M4 results (11 Nov 2026)

**Passed locally** in dev and on `next start`. The world now says something.

- **Content is single-source (§8).**
  - The eight project cards live in each project's front matter as `world: { zone, link, linkLabel,
    card }`. `projects.ts` validates them: the zone and link kind must be known, the linked URL
    must exist, and the body must be 75 words or fewer.
  - The other eight cards live in `src/lib/world.ts`: E.SUN, the crossing, the degree, off the
    timetable, one more thing, Skyveil, the Gallery and the exit.
  - The server page joins both sets and **fails the build** if a card has no object or an object
    has no card. `CONTENT.md` documents the field.
- **Tapping an object opens its card.** `objects.ts` places 16 tappable objects, one per card, over
  the model or prop that stands for it. Zones are no longer tappable as a whole.
  - Each card follows the §7 anatomy: name · status or org line, body, one way out.
  - External links open in a new tab and say so to screen readers.
- **The explorer counter** sits bottom left (`3 of 7 explored`). A zone counts as explored when
  Steven walks into it (with 2 m of slack) or when one of its cards is opened.
- **Light-up on visit (§5)** comes from one shader patch, `scene/explore.ts`, on the four kit
  materials and the merged props.
  - Inside an unexplored zone, colour is pulled 70% towards grey. It fades to full colour over
    about 0.8 s, or instantly under reduced motion.
  - The street, trees outside zones and the skyline stay in colour.
- **The Gallery unlocks at 7 of 7.** It shows seven slots with the draft captions from §7. The photos
  are `null` until Steven supplies them, and each empty slot says "Photo to come".
- **The exit board** shows `site.summary`, the availability line, and CV, Email, LinkedIn and GitHub
  links. `site.workRights` is still `null`, so that clause is left out.
- **The intro** appears once the block loads, with two buttons: *Take the one-minute tour* and *Walk
  it yourself*.
- **The tour** has nine stops: the crossing, degree, Finance Forms, Formosa Bauhaus, Skyveil, Eco
  Router, BrisPulse, the Gallery and the exit.
  - Steven moves at 1.4× pace, with the walk cycle sped up to match. Each stop holds 3 s after he
    arrives. The estimate is about 64 s, so the button says "one-minute", not "60-second".
  - Previous, Pause, Next and Exit are always there (WCAG 2.2.2).
  - Tapping the ground or pressing a movement key ends the tour.
  - Finishing it explores every zone. Under reduced motion it becomes a stepper with no
    auto-advance.
- **Top right, always:** *Read the CV* and *All projects*, shortened to *CV* and *Projects* on phones.
  On phones the controls stack in two rows.

Measured:

- `/world` JS is 494.8 kB, so M4 added about 3 kB, and **about 57 kB of headroom is left.**
- `/` is 201.7 kB and `/projects` is 204.5 kB, both unchanged. The `world` types added to
  `project-schema.ts` are constants only.

Still open. All of it is content, not code:

1. **Seven Gallery photos** and their final captions (`GALLERY_PHOTOS` in `src/lib/world.ts`).
2. **`site.workRights`**, shown on the exit board.
3. **Veilcore** (§14 Q1). Skyveil's card links to `/about#experience` until there's a project file.
4. **`/projects/[slug]`** (`PLAN.md` §6). Every "Read the case study" link lands on `/projects`
   until that route exists.
5. The E.SUN sign lettering, carried over from M2.

### M5 results (11 Nov 2026)

**Passed locally** in dev and on `next start`. Each item below checks off a §10 or §2 requirement.

- **Poster first (§2.1).** `/world` now opens on a still of the block with the headline and three
  ways in: *Take the one-minute tour*, *Walk it yourself*, and *Rather read it as a list?*. **No
  three.js is downloaded until a button is pressed.**
  - The poster is `src/app/world/poster.webp`, 2560 × 1600 and 92 kB. `next/image` serves it at
    about 47 kB.
  - The page itself costs 208.1 kB of JS against the shared 201.7 kB, about 6 kB extra.
  - Once a button is pressed, the poster stays behind the transparent canvas until the block has
    loaded, so nothing flashes.
  - **Re-render the poster whenever the block changes:**
    1. Open `/world?poster` in `npm run dev`. That mode is development-only: the whole block, full
       colour, nothing moving, no UI, `preserveDrawingBuffer` on.
    2. Size the window to about 1280 × 880.
    3. Composite the canvas onto `#eef1f5` and save it as WebP over the old poster.
  - *Since 18 Dec 2026 one command does all of it:* `scripts/world-poster.mjs` writes the poster, its
    copy `public/projects/World.webp`, and the link preview's `og-background.jpg`. Since /world 2.0
    the sky is a CSS gradient behind a transparent canvas, so the script screenshots the canvas's
    area, with Next's dev badge hidden, rather than compositing onto a flat colour.
- **WebGL2 probe (§10).** It runs on the button press. If it fails, the visitor stays on the poster and
  gets the list.
- **The list (§10).** `WorldList.tsx` is always in the DOM: an ordered list of the 9 zones and all 16
  cards in route order, with the full copy and links. While the scene runs it's `sr-only` and the
  canvas is `aria-hidden`, so this is what a screen reader reads. With no WebGL, a slow device or a
  visitor who chose it, the list becomes visible, scrolls into view and takes focus.
- **Keyboard (§10).** Tab walks the 16 objects in route order. The camera eases to each one and a
  blue ring marks it.
  - Enter opens the card. Focus moves into the card and Tab is trapped inside it.
  - Escape closes it and returns focus to the object.
  - Arrows/WASD, Shift, and Q/E work as before.
  - Verified with real key presses on Finance Forms.
- **Pause when unseen (§10).** `frameloop` is `never` while the tab is hidden or the scene has
  scrolled out of view, checked with IntersectionObserver plus `visibilitychange`.
- **Slow device (§10).** A watchdog in the canvas works in two steps:
  - It waits 3 s, then averages fps over 4 s, ignoring gaps over 250 ms.
  - Under 30 fps it drops the pixel ratio to 1. If the next window is still under 20 fps, it swaps
    the scene for the list, which offers *Try the 3D view anyway*.
  - **The thresholds are guesses until a mid-range Android has been measured (§14 Q5).**
- **Reduced motion:** unchanged from M2–M4. Nothing idles, the camera cuts, he holds Idle, and the
  tour is a stepper.

Not verified:

- **A real phone, a real screen reader, and the OS reduced-motion setting.** The test browser can
  emulate none of them faithfully.
- The watchdog's fallback. It can't be triggered without a genuinely slow GPU.
- First-paint timings. The test pane runs in the background and throttles frames, so its LCP
  numbers mean nothing. Measure on Vercel from a phone, against §9's poster < 1.5 s budget.

### M6 results (11 Nov 2026)

**Passed locally** in dev and on `next start`. This was the last build milestone. What's left before
`/world` is listed is content and a phone (see "To launch" below).

- **One shared shader, three jobs.** `scene/explore.ts` became `scene/worldShader.ts`. It is still
  one patch on the kit materials and the merged props, and still adds no draw calls.
  - **Light-up on visit**, as in M4.
  - **Occlusion fade (§6).** A fragment nearer the camera than Steven and within ~2.4 m of him on
    screen is dithered away in a soft-edged circle. When he walks behind a building he shows through
    it. Verified behind StarLens. It works per-fragment, so it works across instancing, where fading
    whole objects couldn't.
  - **Tree sway.** Trees get their own copy of the kit material with `WORLD_SWAY` on: a slow lean that
    grows with height and is offset per instance. It stops under reduced motion along with
    everything else.
- **The easter egg (§3).** A red racquet leans on the fence by the UQ corner. When Steven stops within
  2.2 m he turns to it and hops once (a turn only under reduced motion), and it re-arms when he walks
  away. It has no card and doesn't count. *The hop wasn't watched: the background test pane runs at
  about 1 fps, so the walk there takes minutes. The placement and the turn logic were checked.*
- **Feet no longer slide.** I measured the clips from `steven.glb`: Walk carries the rig 1.22 m/s at
  its authored rate, and Run 2.41 m/s. Each clip now plays at ground speed ÷ (clip speed × 1.2 figure
  scale), about 1.5× for both, times the tour pace. `WALK_SPEED` and `RUN_SPEED` now live in
  `scene/input.ts`, shared by the controller, the tour timer and the avatar.
- **The case study is drafted, not published.** It's `content/projects/_world.md`. The leading `_`
  keeps it off `/projects`, because listing it would list `/world` before it's finished (§1).
  - The copy is a draft for Steven to rewrite.
  - The `meta` line about AI assistance is his to word.
  - `img` expects the poster copied to `public/projects/World.webp`.
- **The sound toggle (§10) is not built, on purpose.** (Built with the music on 23 Dec 2026: WORLD2.md §15.) The world has no sound. A toggle that does
  nothing would be the kind of dishonest UI the rest of the world avoids. If sound is ever added,
  build the toggle with it, off by default.

Measured: `/world` is 208.1 kB before a button is pressed (unchanged). With the scene loaded it's
504.6 kB, about 303 kB on top of the shared bundle, which leaves **~47 kB of headroom**. `/` is
still 201.7 kB.

### After M6: first phone test (11 Nov 2026)

Steven recorded `/world` on an iPhone 18 Pro. The recording averages 59.8 fps, and the poster,
walking, d-pad, cards and counter all worked. There is no Android in the set, so the watchdog's
mid-range thresholds stay unverified. That doesn't block launch.

Fixed from what the recordings showed:

- **The racquet seemed not to work.** It did fire, but a 0.3 m hop is about 5 px at phone zoom, and it
  only fired once he had fully stopped. Now coming within 2.5 m sets it off: a 🎾 bubble shows over
  his head for 2.5 s, he turns to the racquet, and he hops twice at 0.55 m. Under reduced motion he
  only turns, with no hop. It re-arms at 5 m. Verified with `?at=17.6,-12.6`, a development-only
  start position for testing a spot without walking there.
- **The ferry now looks like a CityCat**, modelled on a photo of one: white twin hulls, a royal-blue
  body with a raked bow, the yellow stripe sweeping up to the cabin, a dark window band, a white
  roof, a wheelhouse forward and a mast. It is about 24 m long.
  - It's built from side profiles extruded across the beam. `paint()` in `shading.ts` bakes the same
    fixed sun into any shape from its normals, and all the parts merge into one draw call.
  - It docks alongside the pier's east side.
- **The rotate buttons rendered as empty circles on iOS.** iOS fonts have no ⟲ or ⟳, so the buttons
  now use inline SVG arrows.

- **Steven got stuck on walls, and the racquet only fired from one side.** Both had the same cause.
  Collision used each model's bounding box, so an L-shaped fence blocked the whole 3.5 × 10 m yard it
  encloses, and trees, parasols and planters were all bigger than they looked. Walking was a straight
  line that gave up at the first corner. Coming from the government tower, he stopped on the
  invisible edge of a planter, more than 2.5 m from the racquet.
  - **`scene/nav.ts`** builds a 0.5 m walk grid from the solid models' own triangles below head
    height (1.9 m), plus the hand-made solids, grown one cell for his body.
  - **Tap-to-move now plans a route**: Dijkstra over the grid, 8-connected, no corner cutting, with
    the corners pulled tight by line-of-sight. When the target can't be reached he goes to the
    nearest spot that can.
  - The keyboard still slides along walls, now against the true shapes.
  - Verified: from (26, −9.5) in front of the tower, a tap by the racquet routes round the planter,
    he arrives, and the 🎾 shows.
  - `?nav` (development only) draws the blocked cells in red, to check the grid against the models.

- **Taipei moved to the far bank, and the visitor can zoom.** Taipei used to stand 20-odd metres
  beyond the river, so at the follow zoom it was always off screen and only showed in the poster.
  - It now stands on a narrow far bank (`FAR_BANK` in `zones.ts`) right across the water, with a
    line of trees along the edge. It's still tinted towards the sky and never walkable, and it
    still hides when the camera faces it from the river side. This matches the §3 map, and it
    frames the crossing card: the ferry comes over from Taipei's side.
  - **Zoom** works as one continuous level, between "whole block" (the slab and Taipei in frame)
    and 1.6× the follow zoom, eased. As it widens, the camera drifts from Steven to the middle of
    the block. You can drive it with the mouse wheel or trackpad, two-finger pinch on touch
    screens (instead of zooming the page), the + and − keys, or a whole-block button next to the
    rotate buttons.
  - At either limit the wheel scrolls the page as normal, so the world never traps the scroll.
    §6 rules out free orbit, not zoom.
  - Verified: the follow view shows Taipei across the river from the ferry landing, the button
    toggles to the whole block, the wheel limits pass through, and a pinch prevents page zoom on a
    phone-sized viewport.
  - **The poster was re-rendered** with Taipei on its new bank, which also brings in the CityCat and
    the racquet.

- **Taipei 101 is the tallest building on the far bank**, at Steven's request. It replaces the
  generic tall tower that §4 rule 4 had been stretched to cover; that rule is about employers and
  institutions, not city landmarks.
  - `scene/Taipei101.tsx` builds it box-level: a podium, a base that narrows as it rises, the eight
    flared bamboo sections, the crown and the spire. It's about 28 m to the tip, roughly twice the
    towers round it.
  - It's tinted like the rest of the far bank, merged into one draw call, and hidden with the
    skyline.
  - The poster was re-rendered with it.

- **The Gallery is hidden until it has photos**, so a public page never shows seven "Photo to come"
  slots (§1: finished, or not shipped). `GALLERY_READY` in `src/lib/world.ts` is true only once
  every one of the seven `src` values is filled in. Until then:
  - the Gallery building is scenery, with no card and no tap target;
  - the tour has eight stops and ends at the exit board;
  - the list view skips it;
  - at 7 of 7 the counter reads "you've seen it all".
  Filling in the photos switches all of it back on, with no other change.

- **Running is easier to find, and phones can run.** Shift-to-run had worked since M3 but nothing
  said so.
  - On mouse-and-keyboard screens (`pointer: fine`) the hint now ends "· hold Shift to run".
  - On phones, holding any d-pad direction for 0.8 s (`DPAD_RUN_AFTER_MS`) breaks into a run, and
    letting go drops back to a walk. That's the phone's Shift. Verified: the run flag is off at
    0.4 s, on at 1.1 s, and off on release.
  - A tap more than 8 m away now runs, down from 14 m (`RUN_DISTANCE` in `scene/input.ts`). The tour
    timer shares the same constant.
  - The 2.2 m/s walk is unchanged, because the walk cycle is tuned to it.

- **The shortcuts are written down.** Q and E rotating the view is the convention in isometric and
  city-builder games, with both keys beside WASD, so they stay. Nothing on screen said so, though.
  - The rotate and zoom buttons now carry hover tooltips: "Rotate view left (Q)", "Rotate view
    right (E)" and "Zoom out to the whole block (−)".
  - A keyboard button beside them, on `pointer: fine` screens only, opens a short legend: WASD and
    arrows walk, Shift runs, Q/E turn the view, +/− zoom, Tab/Enter visit and open, Esc closes.
    Escape or the button closes it.

### Launched (11 Nov 2026)

`/world` is listed. Steven chose to launch before the on-device reduced-motion and VoiceOver
checks; both remain on the list below.

- **Nav:** World sits to the right of Projects, on desktop and in the mobile menu.
- **`noindex` is dropped**, so the route is indexable, with its canonical on the production domain.
- **Project #9:** `content/projects/world.md` is published as *Walk Around My Career*, with
  status "Live on this site" and the poster as its card image. Its "Live Demo" opens `/world` in
  the same tab, because on-site demos no longer open a new tab.

### Landmarks (11 Nov 2026)

At Steven's request, each building now carries something that says whose it is. They live in
`scene/Landmarks.tsx`: one merged mesh for everything that stays still, plus the flag and Olie's
head, which move. Both stop moving under reduced motion. That adds four draw calls.

- **StarLens:** six solar panels on the roof, raised on frames so they clear the parapet. They tilt
  north, which is the way panels face in Brisbane.
- **UQ:**
  - A purple shield with a gold rim and an open book sits over the entrance. It is a generic
    university crest, not UQ's registered one, which §4 rule 4 still keeps off the page.
  - The Aboriginal flag flies on a pole out front: black over red, with the yellow circle in the
    middle. It has been free to reproduce since 2022. It stays in full colour while the rest of the
    unexplored zone is greyed out.
- **Skyveil:** Olie the owl perches on the garage ridge. She is brown and cream, with ear tufts, a
  facial disc and yellow eyes, and turns her head every few seconds. Her look is a stand-in until
  Steven sends a reference.
- **The Gallery is now a gallery.** The Kenney `building-e` is gone. In its place is a white
  building with a glass front, sawtooth skylights, a canopy and two banners, plus a red sculpture
  on a plinth out front. It is still scenery until the photos exist. Its footprint, the
  sculpture's and the flagpole's are in `PROP_SOLIDS`.
- The poster and `public/projects/World.webp` have been re-rendered.

**Second pass, the same day.** Steven sent the UQ crest and the E.SUN logo, and asked for more:

- **Real marks.** The UQ crest replaces the generic shield, out flush with the balconies so they
  don't hide it. E.SUN's round mark sits on a white disc on the bank's front. Both are images in
  `public/world/brand/`, shown on planes under the world shader, so they grey out with their zone
  until it is explored. §4 rule 4 is amended to match.
- **Two flags.** The Australian flag now flies beside the Aboriginal flag, in the place of honour
  (the viewer's left). It is drawn on a canvas: Union Jack, Commonwealth Star, Southern Cross. Both
  flags keep their full colours in an unexplored zone.
- **Jacarandas.** The two Kenney trees beside UQ are now jacarandas in flower, each with a ring of
  fallen blossom.
- **The tennis fence.** The orange Kenney fence the racquet leaned on looked like construction
  hoarding, which belongs to the site across the street. It is now a dark green chain-link fence,
  like a tennis court's.
- **The prototype park says what each prototype is:**
  - BrisPulse (traffic, 2032 Olympics): a traffic signal and a gold, silver and bronze podium
    beside the blueprint table.
  - ParkEase (parking): a model car park with a sensor light over each bay.
  - JourneyMate (travel, public transport): a model bus stop under a bobbing map pin.
  - The two kit scale models are gone.
- **A bus on the street** (`scene/Transit.tsx`): a Metro-style articulated bus that drives on the
  left and pulls in at a shelter on each side. It waits if Steven is in its lane ahead, and is cut
  off at the table's edge so it doesn't drive off into the air. Under reduced motion, and in the
  poster, it stands at the first stop.
- **Brisbane Metro livery**, from Steven's photo:
  - a dark body, a white skirt under a blue line, and a thin gold roofline;
  - silver ribbed bellows;
  - white doors on both sides, striped yellow and black;
  - the yellow dotted wave along each side;
  - a blue panel where the "Brisbane Metro" lettering goes.

  The long car carries the cab, and the bus pulls up with its front door at the shelter. It is a
  city's transit, like the CityCat, so §4 rule 4 doesn't apply.
- **Fix: the bus vanished mid-road.** The loop was half as long as it should have been. Each pass
  ended at x = 0, and the bus jumped to the start of the other lane. Each pass now runs the whole
  street (−52 to 52), so the bus changes lanes only off the table. A simulation of two loops
  confirms both stops and no jumps.

### The building site becomes the shopfront (16 Nov 2026)

Formosa Bauhaus was finished, then nominated by its supervisor and selected for UQ Illuminate 2026.
Scaffolding and a crane said "in progress", so by §4 the geometry was now wrong. Zone 4 is a
finished building, `scene/Formosa.tsx`, and the zone's name is **Shopfront** (its id stays `site`,
because the content files point at it).

- **Modelled on the team's real storefront**, as it opens the showcase film. Two shops side by side,
  colours sampled from the film's frame:
  - **BAUHAUS:** white, black fascia, a blue circle, red square and yellow triangle in the window,
    and a white "opening soon" card (that half was a placeholder in the real build too).
  - **FORMOSA:** the brand's dark green fascia with a gold edge and the three marks, glass in green
    frames, an open arched doorway onto a green garden wall, and two potted trees by the door.
  - **The banyan** from the FORMOSA garden grows in a courtyard behind the shop. Its crown clears
    the roof, so the building can be picked out from across the block, and it sways like the
    jacarandas.
- **The project's idea, built in.** The default camera, from the south-east, is the photograph.
  The faces it sees (south, east) keep their colour. The faces it never sees (north, west) are
  hatched grey clay, the way the store shows surfaces no photo covered. A sign on the north wall
  says it in words: "This side was never photographed, so it stays grey." Turning the camera
  is how a visitor finds it.
- **"One more thing"** moved from the cones to a fitting mirror outside the door: the avatar came
  out of this project, and the fitting room is where it was used.
- **Removed:** the crane (its turning jib was one of the idle motions), the scaffolding, the
  construction fence, cones and barrier. Those three Kenney models are still in `kit.glb`. Dropping
  them needs the kit rebuilt from the Kenney zips, which aren't in the repo.
- **Illuminate isn't in the geometry.** The card prints `status.label` ("Selected · UQ Illuminate
  2026"), and §4 rule 4 keeps marks to the ones Steven chose. *Changed 27 Nov 2026, once it won:
  see "The award on the roof" below.*
- **Draw calls:** +6 (one merged static mesh, the crown, the hatching, two fascias and the sign),
  −1 for the crane's jib.
- **Poster re-rendered**, and its copy `public/projects/World.webp` with it: 2560 × 1600, WebP
  quality 80, 92.8 kB. Done headlessly, which matches the manual steps above: Playwright drives the
  installed Chrome (`channel: "chrome"`) to `/world?poster` on the dev server at 1280 × 880, presses
  *Walk it yourself*, waits for the block, composites the canvas onto `#eef1f5` and saves a PNG,
  which Pillow encodes to WebP.

### Zone 8: Club Velvet and the night street (26 Nov 2026)

Club Velvet is the game Steven's hackathon team built at the Tanda AI Hackathon 2026 (200+
participants, about 24 hours, did not place). It is project #10, with the card in `club-velvet.md`
(`world:` block, `zone: club`). Credited as a three-way co-creation, as Steven asked.

- **The slab grew from 80 × 64 m to 80 × 88 m (+37.5%).** `SLAB.maxZ` went 32 → 56, `WALKABLE.maxZ`
  30.5 → 54.5, and the whole-block zoom level and camera centre were re-fitted (`Player.tsx`). A
  second street, `STREET_SOUTH` (z = 52), carries Kenney road tiles with a zebra crossing by the club.
  The Taipei bank and river are untouched, so nothing north of the old edge changed.
- **Why a street and not a district:** one more content stop doesn't need 35% more ground, but the
  block had no room for a tenth project that wasn't squeezed beside another. The strip's other
  buildings (Kenney `building-a`, `c`, `e`, `j`, kept low) and trees are **scenery with no card and
  no zone**, so they stay in full colour and nobody reads them as work.
- **The club (`scene/ClubVelvet.tsx`)** is hand-made, in the game's own look: red brick, a pink
  CLUB VELVET sign over MEMBERS ONLY, two lit windows, a gold crown on the parapet, a dumpster with
  a stray cat, and Gus the bouncer behind a rope. A queue of five stands on the footpath. No screen
  from the game is modelled (§4 rule 3).
- **Idle motion is the game's rule:** while Gus has his back turned the queue creeps towards the
  rope, he flashes "!" and turns round, everyone freezes, then he turns away and the queue is sent
  back. Seven-second loop. Under reduced motion Gus faces the queue and nobody moves.
- **Tour:** one stop added after BrisPulse, so the route is now ten stops (about 75 s).
- **Copy:** "Eight stops" on `/world`, its link preview and the homepage link.
- **Draw calls:** +11 (one merged static mesh, Gus, the "!", five queuers, the sign glow, two
  textured planes), counted against §9's < 80 budget.

### Three buildings re-modelled from Steven's photographs (26 Nov 2026)

Steven supplied a reference photograph for each, and the Kenney block each one stood in is gone
(its `placements.ts` entry is removed and its footprint is a `PROP_SOLIDS` rect instead):

- **UQ corner, the degree: `scene/GreatCourt.tsx`.** The sandstone Forgan Smith Building on the
  Great Court: a tall central tower with a stepped crown, two lower wings, tan courses, tall narrow
  windows between pilasters, steps to the door. The crest hangs on the tower's front. The roof flags in
  the photograph are left off; the two out front already fly on the ground.
- **Open-source shed, Eco Router: `scene/DataCentre.tsx`.** A data centre, because Eco Router is
  about where a datacentre's power comes from: three dark halls stepping down towards the street,
  pale metal roofs, a glazed office with an open lit door, a white path across a lawn, and one wind
  turbine (turning; still under reduced motion) standing for the wind farm in the photograph. Still
  shipped, so still a whole building with its door open (§4).
- **Government tower, Finance Forms: `scene/GovTower.tsx`.** A Brisbane government tower, in dark
  blue glass with rounded corners, a thin white seam up the front, two darker plant floors, and a pale
  rim round a roof cut on a slant (36 m on the west edge falling to 30.4 m on the east, so the default
  camera sees the slope), covered in solar panels, with a mast on the high side. It sits on a podium whose front is
  the frosted door's plane, so the frosted glass and the padlock (`Props.tsx`) are unchanged and the
  door still stays shut (§4). No crest, and nothing says which department (§4 rule 4). A city
  landmark isn't a brand.
- Their hit areas in `objects.ts` were re-fitted to the new heights (UQ 15.4 m, tower 42 m with its
  mast, data centre 5 m).

### Ring road, wider river, Eco Router door (26 Nov 2026)

- **Eco Router's blue door flickered when zooming out.** The data centre's blue glass band and its
  yellow door overlapped by 0.4 m with their fronts in the same plane, so the depth buffer couldn't
  choose between them. The glass now stops 0.4 m short of the door, which stands 0.1 m proud of it. The
  gaps between Club Velvet's sign layers were widened for the same reason (0.01 m to 0.05 m or more).
- **The river is 20 m wide, not 8** (`RIVER.minZ` -32 to -44), so Taipei stands 12 m further back and is
  less hidden by the near bank's buildings: a sight line over a building rises 0.7 m per metre it
  travels, so each extra metre of river shows 0.7 m more of what's behind. The skyline buildings were
  also scaled up a fifth, the pier and the CityCat's lane moved out to match (`PIER.minZ`,
  `FERRY_LANE_Z`) and the buoys moved to the middle of the water.
- **The two streets are one ring road.** A connector at each margin (x = -44 and x = 44) joins the
  north street to the night street, so the slab is 96 m wide, from 80. The kit has no bend, so the
  four corners are hand-made in `scene/Roads.tsx`, in the kit's measured dimensions and colours
  (asphalt ±2.4 m, gutter to 3.2 m, footpath to 4 m and 0.08 m up, read from `kit.glb`).
- **Two buses run it** (`scene/Transit.tsx`), one each way, driving on the left: bus A clockwise in the
  outer lane, bus B anticlockwise in the inner lane. The route is a rectangle with rounded corners
  (radius 6.5 m outer, 3.5 m inner), and each of the three cars follows it on its own so the bus bends
  round the corners. Each bus stops at one shelter on each street: the two on the north street
  existed, the two on the night street are new (the south one stands past the old slab edge, so the slab
  now runs to z = 60). Steven still holds a bus up if he stands in its lane.

### To launch (all content or devices, no code)

*Kept for the record. What's still open, all non-blocking:*

- On-device checks of reduced motion and VoiceOver.
- The Gallery photos.
- Veilcore's project file.
- A mid-range Android.

1. **A real phone**, ideally a mid-range Android. *iPhone 18 Pro done (see above); no Android
   available.* Check:
   - the poster appears in under 1.5 s;
   - the frame rate holds;
   - the watchdog thresholds are right;
   - the feet look right at 60 fps.
2. **A screen reader** (VoiceOver on iOS or macOS) through the list and a card, and the OS
   reduced-motion setting.
3. ~~Seven Gallery photos~~ **Not blocking any more:** the Gallery stays hidden until all seven are in
   (`GALLERY_PHOTOS` in `src/lib/world.ts`).
4. **`site.workRights`** for the exit board.
5. **Veilcore** (§14 Q1). Skyveil's card links to `/about#experience` until there's a project file.
6. **The case study.** Rewrite `_world.md` in your own words, add its image, and rename it to
   `world.md`.
7. **Then list it.** Drop `robots: { index: false }` from `src/app/world/page.tsx` and add `/world`
   to the nav.

Nice to have, not blocking:

- **`/projects/[slug]`** (`PLAN.md` §6), so "Read the case study" lands on the case study itself.
- The E.SUN sign lettering.

---

## 12. Do these first (from `PLAN.md`)

Each one is cheaper than the world and is costing more right now. A design-literate reviewer will hit
all of them before ever reaching `/world`.

1. `site.workRights`: still `null`.
2. `/projects` content that only appears on hover, which touch devices never see.
3. `/projects/[slug]` routes (`PLAN.md` §6), so cards have somewhere to land.
4. The outstanding `prefers-reduced-motion` work. Only `TechOrbit` respects it today; the
   word-stagger and `animate-pulse` still run regardless (`PLAN.md` §8). A 3D world on a site that
   hasn't finished this is indefensible.
5. Modal accessibility (`PLAN.md` §8): Escape, focus trap, `aria-modal`, focus restore. The world's
   cards need exactly the same behaviour, so build it once and use it in both places.
6. The Formosa Bauhaus image.

---

## 13. Risks

| Risk | Guardrail |
| --- | --- |
| **The art stalls at grey boxes** (the most likely way this dies) | Commit to one kit family and the palette before M1. Ship M1 unlisted in week one. |
| Reads as a toy and undercuts the career-change positioning | Plain text, a boundary sentence on every card, no gamified credentials (§5, §7) |
| The world looks more finished than the work | The honesty grammar (§4), with `status.label` printed on every project card |
| Hurts the pages that convert | Separate route, poster first, `ssr: false`, homepage JS watched (§9) |
| Content drifts from the markdown | `world` field in project front matter, and no second copy (§8) |
| An NDA leak through a modelled interior | Opaque geometry only (§4) |
| The avatar clashes with the world | Bring the avatar down to the kit's style, never the reverse (§6) |
| Time taken from what decides interviews | It doesn't outrank `PLAN.md` §5. If it's this or BrisPulse's walking skeleton, the skeleton wins. |

---

## 14. Open questions

1. **Veilcore.** Is it publicly playable? Does it get `content/projects/veilcore.md`?
2. **Which seven photos?**
3. **Work rights:** the line for `site.workRights`.
4. ~~Which kit family?~~ **Resolved 11 Nov 2026: Kenney** City Kit ×3 + Watercraft (§6).
5. **Test devices.** Which phone, and is there a mid-range Android in the set? That device decides
   whether the fallbacks matter.

### BrisPulse's building, a museum for Skyveil, Taipei 101 moved (26 Nov 2026)

- **BrisPulse is a building now, zone 9 (`scene/ControlCentre.tsx`).** Its status is "Live · Deployed",
  so §4 rule 5 applies: it moves off the blueprint table. It is a transit control centre east of the
  gallery and the exit, beside the ring road's east connector: a pale ground floor with a glazed front
  and a lit open door, a navy upper floor under a teal roof edge, a satellite dish and a mast for the
  feeds coming in. The screen over the door shows a stylised route map with dots moving along it, a
  LIVE pill and a "data age" bar that fills and restarts (every figure in the product carries its
  freshness). It draws no numbers and no timetable (§4 rule 3), and there is no archive or trends wing,
  because the product keeps no history yet. Zone id `transit`, number 9; Club Velvet stays 8.
- **The park is smaller** (13 × 10 m, zone 7): the blueprint table, wireframe, traffic signal and 2032
  podium came down with the concept. ParkEase and JourneyMate stay as models on plinths.
- **Tour:** the park's stop is now ParkEase (BrisPulse had been its card); BrisPulse is the stop after
  Club Velvet, still ten stops, about 70 s. `/world` copy says "Nine stops".
- **A kit building went:** Kenney `building-j` on the night street hid the new building from the
  south-west camera. The strip ends in a tree now.
- **Skyveil's building is a museum with a theatre behind it (`scene/SkyveilMuseum.tsx`)**, in place of
  the Kenney garage, because the studio's Veilcore is built as a museum and a theatre. The front is
  two arched bays showing the games Steven made, as the game's own rooms look: **Archery** (a sunset,
  a white sun, acacias, a target) and **Cradle** (a pale room, wires, round little birds), with a
  lit open door and red curtains between them. Cradle's birds also sit on the cornice with music notes
  drifting over (they stop under reduced motion), and two archery targets stand on easels in the
  forecourt. Olie, the studio's owl, perches over the door. The red fly tower behind is the theatre.
  The arcade cabinet stays out front.
- **Taipei 101 moved 13 m west** (`TAIPEI_101.x` 0 to -13) so the government tower no longer stands
  in front of it from the default camera; the skyline buildings and trees around it were nudged to match.
- **Skyveil's wording (26 Nov 2026):** the card, `/about` and the CV now say Veilcore is a team build and
  that Steven worked mostly on Cradle and Archery. No per-mode credit and no line counts; nothing is said
  about the parts he didn't work on.

### The ferry terminal (26 Nov 2026)

- **A bug: the ferry sailed through the pier.** The widened river left the pier's tip (z -30.8) inside the
  ferry's lane (z -31.5, beam ±2.9 m), so on arrival from the west the hull passed through the pier's
  timber deck, and the Kenney rowing boat (orange) sat in the way beside it. The buoys at z -33.5 and
  -35 were in the lane too.
- **The pier is a ferry terminal now (`scene/FerryTerminal.tsx`), modelled on Steven's photograph of the
  UQ St Lucia terminal:** a gangway from the bank (orange steel trusses under a thin dark roof), a
  floating pontoon with a dark hull and timber deck, a dark wing roof tilted up towards the east with a
  second plate over it, on posts, with a bench under it, and a tall tapered fin at the west end, dark on
  one side and white on the other, orange edges, "UQ ST LUCIA" in vertical letters on both faces.
  Steven chose to show the name (§4 rule 4).
- **Layout (`TERMINAL` in `placements.ts`, replacing `PIER`):** the pontoon lies along the bank at
  z -33.4 to -29.4; the ferry's lane is z -36.8, so it docks along the pontoon's river side
  (`dockX` -18) with 0.46 m to spare and never crosses anything. The buoys moved to z -41.5 and -41 and the
  rowing boat to (-9, -27). Steven can walk the gangway and the pontoon (`walk.ts`); the fin, the roof
  posts and the bench are walk-grid solids. The crossing card's hit area covers the whole terminal.
- **The terminal flickered between its two colours (fixed).** The pontoon's hull top and its deck top were
  the same height (0.05 m), so the depth buffer couldn't choose between dark grey and beige. The hull now
  tops out 0.05 m under the deck.
- **The rowing boat and the two buoys are gone** (Steven's call): the dinghy and the orange pillars on the
  river weren't wanted. The Watercraft Kit is no longer used by any placement.

### Two part-time jobs: zones 10 and 11 (26 Nov 2026)

Steven has worked two part-time jobs in Brisbane that are not on his CV (it has no room for them), so they
get a stop each here. The three plain Kenney buildings on the night street (`building-a`, `c`, `e`) are
gone; `scene/Restaurants.tsx` has the two shopfronts in their place, each modelled on an exterior photograph
Steven supplied, with the name in plain lettering and no logos or photographs (§4 rule 4):

- **Seoul Garden (zone 10):** a Korean BBQ buffet. Timber-framed front, white breeze-block walls at the
  ends, a glazed run with a long bench, a pink name sign, a row of clay jars along the top, hanging plants,
  a red popcorn cart by the door, and a red "ALL YOU CAN EAT" on the glass. The card says what his LinkedIn
  entry says: front of house, part-time, Jul 2025 to Aug 2026, floor supervisor, bartender, cashier and host.
- **D.W. Steakhouse (zone 11):** a black-framed glass front under a timber fascia with gold lettering and
  orange vinyl panels. The card says what Steven told us: supervisor, part-time, serving, the till and
  dealing with the unexpected. Started 7 Aug 2026 and still working there, so the subtitle reads "Aug 2026 – Present".
- Both are finished jobs, so whole buildings with the door open and lit (§4), with nothing modelled inside.
- **Copy:** the intro now says "Eleven stops ... plus two part-time jobs. Everything here is on my CV
  except those two", because "also on my CV" stopped being true. The tour button says "quick tour"
  (twelve stops now run about 75 s, not a minute). The tour visits both after Club Velvet.
- Zone ids `seoul` and `dw` (`WORLD_ZONES`, `zones.ts`); cards in `src/lib/world.ts`.

### The award on the roof (27 Nov 2026)

Formosa Bauhaus won the Smart Tech Award at UQ Illuminate 2026, and Steven asked for something on
the building that says so at a glance. `scene/Formosa.tsx` ("the award"):

- **A gold cup** on a dark plinth at the back of the BAUHAUS roof, faceted (an 8-sided lathe) to
  match the kit, with two handles and a star on top. It stands clear of the banyan's crown, which
  covers the FORMOSA roof, so it reads from across the island.
- **A winner sign** along the roof's front edge: "★ WINNER ★ / Smart Tech Award / UQ Illuminate
  2026" in white on the purple-to-orange gradient the event's own winner sign used. It's turned
  0.5 rad towards the default camera (south-east), because square to the street it was too oblique
  to read. Unlit (`MeshBasicMaterial`, like Club Velvet's neon), so it stays bright at night.
- **§4 rule 4 still holds:** no Illuminate, Optiver or UQ logo, only lettering. Rule 2 does too: the
  card prints `status.label`, which says the same as the sign.
- **Draw calls:** +1 (the sign). The cup, plinth and sign frame merge into the existing static mesh.

### Push-button crossings (27 Nov 2026)

Steven asked for the pedestrian push button at the zebra crossings, the one anyone who has lived
in Australia knows. `scene/CrossingSignals.tsx`:

- **Four poles,** one at each end of the two crossings (the street at x = 4, the night street at
  x = −4), on the footpath just west of the stripes. Each has a signal head facing across the road
  (red standing man over green walking man) and, on its east side, a "WALK WITH CARE" sign over a
  black button box with the arrow plate and the round steel button.
- **Click a pole** (Global view or Explore; the hit box is wider than the pole, because the button
  is a few pixels across) and that crossing runs the cycle: a two-note beep, the green man after
  2 s with the rapid tick for 6 s, the flashing red man with the slow tock for 4 s, then red.
  Pressing again mid-cycle does nothing, as with the real button. A drag that starts on a pole is
  still an orbit, not a press.
- **Sound** is synthesised with Web Audio (square-wave chirps), only ever after a press, so nothing
  plays unasked and no audio files load. It is the world's first sound; there is no mute yet,
  because nothing else makes a noise.
- **Reduced motion:** the red man holds steady instead of flashing. The sound still plays, because
  the visitor pressed for it.
- **§5:** this is a playful interaction, not a game mechanic. No counter, no reward, nothing gated.
- **Draw calls:** +9 (one merged mesh for the poles, four sign-and-button planes and four signal
  faces; each crossing's two faces share one material, so they change together).

### Veilcore's trophy on the museum (27 Nov 2026)

Veilcore took second place, UQRL Best Exhibition, at UQ Reality Labs' Exhibition Night 2026.
Steven sent a photo of the trophy and asked for it, scaled up, on the building. `scene/SkyveilMuseum.tsx`
("the trophy"):

- **As the real one looks:** a black cube about 1.5 m across, lettered "2026 / UQRL Best /
  Exhibition" in white on its front, with a white power-symbol ring (open at the top, a bar through
  the gap) standing on a short neck. The lettering shrinks per line to fit, because Arial Black at
  full size cut "Exhibition" off.
- **Where:** the roof's free front-left corner, over Archery (Olie is over the door, Cradle's birds
  on the right, the theatre tower behind), turned 0.45 rad towards the default camera. The lettering
  is unlit so it reads at night.
- **Copy:** the Skyveil card here (§7), `/about` and the CV each gained one sentence: "It took
  second place, UQRL Best Exhibition, at UQ Reality Labs' Exhibition Night 2026." Skyveil has no
  `/projects` case study yet (§14 Q1), so those three are where it is described.
- **Draw calls:** +1 (the lettering). The cube and ring merge into the museum's static mesh.

### A lamp for every zone, and the exit moves to the corner (27 Nov 2026)

At night the prototype park and the gallery had no lamp of their own, so they were the darkest
part of the block. Steven's rule: every zone has at least one. `placements.ts` (any `light-*`
placed there is lit by NightLife.tsx, halo and pool included):

- **Prototype park:** a `light-square` on its south-east corner by the back path (−16.4, 30), arm
  over the grass. It first stood between the plinths; Steven asked for it off the middle.
- **Gallery:** front right (4.6, 29.4), opposite the sculpture, arm towards the door.
- **Transit control centre:** front right (37.4, 37.4), clear of the information pillar on its
  front left. Its nearest lamp was the exit's, nearly 4 m off its corner.

**The exit noticeboard** moved from the back row (26, 22), where it was lost among the buildings,
to the block's south-west corner (−36, 43), by the ring road's bend: well apart from everything,
and on the way off the island, which is what an exit should feel like. The night street's lamp at
(−32, 46.8) lights it. Its zone, object, walk-grid obstacle and model moved together (`zones.ts`,
`objects.ts`, `placements.ts`, `Props.tsx`); the curved lamp that stood beside it stays for the
path between the shopfront and the control centre.


### South Bank, the Story Bridge and The Star; StarLens turned to the street (27 Nov 2026)

Steven asked for Brisbane's landmarks: the BRISBANE letters, Streets Beach and the Wheel at South
Bank, the Story Bridge lit up at night, and The Star (Queen's Wharf). All are scenery, like Taipei
101 (§4 rule 4: a city landmark is not a brand): no zone, no card, no number.

- **The island grew 20 m south.** Brisbane's land runs to z 82.5 (`Island.tsx`: `BRISBANE` cz 29.25,
  hd 53.25; `PLATFORM` cz 15, hd 74), `SLAB.maxZ` 60 → 82, `WALKABLE.maxZ` 58.5 → 80.5. The home view
  aims at z 20 (was 6) and stands a little further back (`homeDistance` 72/100 → 80/108), so the
  whole island still fits and sits in the middle of the frame.
- **South Bank** (`scene/SouthBank.tsx`, footprints in `zones.ts` `SOUTH_BANK`), in the new strip:
  - *The Wheel of Brisbane* at the west end: a white wheel 20 m across on two A-frames, 24 gondolas
    that hang level as it turns (one turn in two minutes; still under reduced motion), a red-and-black
    hub, a paved plaza and a ticket booth. West, because the camera looks from the south-east and a
    23 m wheel at the east end would stand in front of the whole block.
  - *Streets Beach* in the middle: sand, a turquoise lagoon in a stone rim (solid in the walk grid;
    the sand is walkable), eight palms, umbrellas and towels, the red-and-yellow lifesaving flags,
    sunbathers, and six swimmers bobbing.
  - *The BRISBANE letters* in the east, chunky letters on a 0.5 m grid, each in its own pair of
    colours on a mint plinth, facing south, the camera's side. The real panels are artists' work, so
    these are plain colour blocks, not copies.
- **The riverside** (`scene/Riverside.tsx`, `zones.ts` `RIVERSIDE`), the island's north-east corner:
  - *The Story Bridge* over the river's east end, Brisbane bank to Taipei's: a grey cantilever truss
    peaking over two piers that stand either side of the ferry's lane, its deck at 6.5 m so the
    ferry's wheelhouse (~4.8 m) passes under. At night strings of lamps along both top chords and
    the deck edges run through the rainbow, the colours flowing along the bridge, with coloured halos
    so they carry across the island and a rainbow reflection on the water. Held still under reduced
    motion. Not walkable.
  - *The Star*, beside the bridge's landing: a round tower of gold fins on dark glass, split by a
    vertical slot turned to the default camera, on a banded podium with the sky deck's ring on top.
    The fins and the podium's windows glow at night. Two kit trees that stood there were removed.
- **Vegetation** is now seeded per cell (`Vegetation.tsx`), so a new solid only reshuffles the plants
  beside it; this change reshuffled the island's trees once. Plants on the landmarks' footprints are
  dropped after scattering.
- **StarLens** (zone 1): the kit's `building-a` has its glass doors on its −z side, so at rot 0 they
  faced the river. It is turned round (rot 2) so they face the street, the shutter widened and moved
  to cover them (StarLens stays confidential), and Star Trade's mark (drawn, not loaded: the bolt
  alone, no Chinese name, no wordmark) hangs on a white plate above (`Landmarks.tsx`, §4 rule 4).
- **Poster, project image and link preview re-rendered** from the scene (Playwright and the installed
  Chrome on `/world?poster`, 1280 × 880 at 2×, encoded to 2560 × 1600 WebP q80; `og-background.jpg`
  re-cut with sips as `opengraph-image.tsx` describes).
- **Draw calls:** about +12 (South Bank's static mesh, the turning wheel, gondolas, swimmers; the
  bridge's steel, lamps, halos and reflection; The Star's shell, podium and crown; the Star Trade mark).

### The Riverwalk under the bridge, buses you can't walk through, signs that fit (27 Nov 2026)

Three things Steven found walking the new world:

- **He couldn't get close to the Story Bridge.** The Star's walk-grid footprint was a 10.8 m square,
  its corners reaching past the round podium, and between it, the government tower's planter and
  the bridge's abutment the gaps were narrower than a body; the north-east corner was sealed off.
  Now: The Star is a little slimmer (r 3.8) and east of the bridge's line (x 42.6), its footprint a
  cross rather than a square, and a **Riverwalk** boardwalk (`RIVERSIDE.riverwalk`; deck, piles and
  railing in `Riverside.tsx`; walkable through `walk.ts`, like the ferry's gangway) runs along the
  bank from x 32.5 to a lookout at 47.5, passing **under the bridge** between its abutment and first
  pier. Checked with the debug pathfinder from the north street, and from South Bank, to beneath the
  deck. At night you stand under the lit trusses.
- **He could walk through a bus.** Buses move, so they were never in the walk grid. Transit now writes
  each bus's body (centres every metre, which follow the articulated bus round the bends) into
  `ride.ts` every frame, and Player refuses a step into one, unless he is already inside its reach
  (a bus pulled up on him), so he can always step out. The bus he is riding is left out. Checked
  headlessly: walking at a bus standing at its stop, he stops 1.5 m from its centreline.
- **Restaurant signs were cut off** ("ALL YOU CAN EAT", D.W.'s orange panels): the font stack falls to
  a system font that runs wider on some machines. Every line on those signs now shrinks to fit its
  plate (`fit` in `Restaurants.tsx`).
- **The bus came apart on the bends** (seen from inside, looking back): each car and bellows was placed
  by the route's tangent at its own centre, so on a bend the joints opened. `articulate` in
  `Transit.tsx` now works back from the nose: each car's two ends sit on the route a straight
  car-length apart, and each bellows spans from one car's rear to the next car's front, so the joints
  stay joined and the bus folds round the corner. The rider sits in the front car as it actually lies.
  Checked headlessly from inside the north-west bend.

### Headlights, a concertina bellows, a darker beach, smooth palms (27 Nov 2026)

- **Headlights at night** (`HeadLights` in `Transit.tsx`, inside the front car's group so they turn and
  stop with it): a glow at each lamp and their light spread on the road ahead, fading in with the
  night. Transit now takes `night` from Scene.
- **The bus still didn't turn as one** (seen from inside, looking back): even with `articulate`, the
  bellows was a rigid box, so between angled cars the outside of the bend opened in wedges of
  daylight. The bellows is now a concertina rebuilt every frame (`shapeBellows`) from the two faces
  it joins, the rear face of one car and the front face of the next: its outside stretches, its
  inside squeezes, no gap. Ribbed texture, double-sided so it reads from inside too. The rigid bellows
  pieces now only place their shadow.
- **Walking in through the windscreen:** the bus body's circles stepped a metre from the tail, so the
  last one stopped 1.4 m short of the nose. They are now spread evenly from 0.3 m inside the tail to
  0.3 m inside the nose.
- **The beach glowed at night.** Its sand and lagoon are `ShapeGeometry`, whose UVs are the shape's own
  coordinates (−60 to −80 here), and the world shader treats uv.y below −50 as self-lit (the lamps).
  The UVs are dropped (`pad` in `SouthBank.tsx`), so the beach darkens with everything else.
- **Palms** were three stacked cylinders and looked broken; each trunk is now one tapered cylinder bent
  along a quadratic curve.
- **The Wheel's ticket booth** has a lit window on its plaza side and its south side, with a counter
  under each and a blue band over it.

### Quick quarter turns no longer lose the island (18 Dec 2026)

- **Pressing turn twice quickly sent the island off screen.** A request mid-flight read the camera's
  pose as aimed one metre ahead of the lens (`currentPose`), so the second quarter turn spun the
  camera on the spot instead of round the island, and when that flight landed the orbit's target was
  left a metre in front of a camera 250 m out. From there every drag or turn swung the island away.
  A flight now keeps the pose it last drew (`Flight.pose`), and a request mid-flight starts from that.
- **Quick presses add up.** A turn pressed mid-flight turns on from where the running flight lands,
  so two quick presses make a half turn and four come home. A turn flight carries its exact azimuth
  change (`spin`), which `mix` uses instead of the shortest way round, so a run of presses never
  turns back the other way.
- **A held Q or E turns once:** key repeat is ignored in Global view.

### Shift no longer leaves Global view (18 Dec 2026)

- **⇧⌘3 / ⇧⌘4 (a Mac screenshot) switched to Explore.** Shift is the run key, and in Global view every
  movement key took the controls, so pressing Shift first, before ⌘, dropped the visitor into
  Steven's eyes. Shift alone now neither switches to Explore nor ends the tour; W A S D and the
  arrows still do, and Shift still runs once walking.
- A key let go while ⌘, Ctrl or Alt is down is now still let go (only key presses with a modifier are
  ignored), so a Shift released mid-shortcut doesn't leave him running.

### UQ Library; the exit board moves beside the last stop (18 Dec 2026)

- **"UQ corner" is now "UQ Library"** (`zones.ts`): every other stop is named for a kind of place in
  a city (a landing, a tower, a museum, a steakhouse), and "corner" didn't say what stands there.
  The building is still the Forgan Smith Building on the Great Court (`GreatCourt.tsx`); only the
  name changed, so the panel reads "2 · UQ Library".
- **The exit noticeboard** moved from the block's south-west corner (−36, 43) to the lawn in front of
  the transit control centre (31, 42.5), still facing the night street, with the street lamp at
  (34, 46.8) beside it. The tour ends 11 → exit, and from the corner that last step crossed the
  whole island; now it is a few metres. Its zone, object, walk-grid obstacle and model moved
  together (`zones.ts`, `objects.ts`, `placements.ts`, `Props.tsx`). The vegetation keeps clear of
  zones and objects by itself, so the old corner grows trees again and the new spot is clear.

### Three islands (22 Dec 2026)

The layout changed: see §3 above and `WORLD2.md` §14. Entries before this one describe the world as it was
on their date, with the river to the north and Taipei on its far bank. `SLAB`, `FAR_BANK`, `RIVER`,
`WALKABLE`, `SOUTH_BANK`, `RIVERSIDE` and the pontoon in Explore are gone. The islands, the roads and the
walkable ground are in `land.ts`, and the airport's clock is in `airport.ts`.

### BrisPark's building, a park and ride (24 Dec 2026)

BrisPark went live, so §4 rule 5 applies to it as it did to BrisPulse: Steven asked for a building of its own.

- **Zone 11, *Park and ride* (`scene/ParkAndRide.tsx`)**, between the Gallery and BrisPulse's control centre: a
  car park with two open floors, a bus at the kerb below, and a plum stair tower with the lit door. The three
  signs up the tower are the three ways BrisPark compares (drive; drive, then ride; ride all the way). They light
  up in turn, none for longer than another. Under reduced motion all three stay alike.
- **What it leaves out, on purpose** (§4 rule 3): BrisPark works from the council's forecast, so there is no
  "spaces left" board, no light over a bay, and no price. Which bays have a car in them means nothing.
- **A road of its own** (`DRIVEWAY` in `placements.ts`) from the car park to the ring road, north of the control
  centre. Nothing is planted on it. It is scenery: no traffic turns in.
- **BrisPulse is 12 now**, so the tour still reads in order and its last step, 12 → exit, is still a short one.
  The tour has 14 steps: the park's is JourneyMate, whose plinth moved to (−24.5, 24.5), clear of the tree.
- **The footpath** that ended at the control centre's corner ends a little further south, and a short one leads to
  the tower's door, with a lamp beside it. The zone's plants went, as they do by themselves (Vegetation.tsx).
- **Draw calls:** one, for every sign together: they share one canvas. The model joins the static batch, and what
  lights up after dark uses `atNight`.
- **Measured** (production build, before → after): scene JS 343.1 → 345.6 kB, draw calls 89 / 97 → **90 / 98** (day /
  night, limit 100), triangles 141,125 / 144,651 → **141,679 / 145,207** (limit 150,000), about 60 frames a second on
  this Mac. The bus check and the air check pass. Every stop's name clears the controls at 390 × 844, 1024 × 768
  and 1280 × 800. At 360 px wide it didn't, at any stop: the buttons at the top wrapped onto a second row there, and
  the height the camera allowed for them was a constant. Fixed on 26 Dec 2026, below.
- **Copy (25 Dec 2026):** the intro ends "A few of these aren't on my CV yet." It said "Everything here is on my
  CV except those two", but BrisPulse, JourneyMate and EventNow aren't on the CV either, and now BrisPark isn't.
- **Not tested:** a real phone, and Safari.

### BrisPulse's building, redesigned to match the app (25 Dec 2026)

Steven asked for the dolphin on the building, then for a new exterior: BrisPulse had its own redesign on 22 Dec 2026
(the dolphin logo, ink navy or off-white controls instead of teal, a light map in the style of Apple Maps), and the
slate and teal building with a dark screen was from before it. Same footprint, zone, door and walk grid.

- **Colours** come from the BrisPulse repo: `tokens.css` (off-white, ink navy), `basemap.ts` (land, water, parks,
  roads), the Ride view's teal route and LIVE green, and the blue of the dolphin's pulse line.
- **The roof is Ride Mode**, because the whole-island view sees the roof before anything else: the Brisbane River
  from Toowong to Hamilton, the ferry's route and stops, a CityCat and the Story Bridge. It is simplified, not a
  map to read. The satellite dish went; the mast stayed, with a green lamp.
- **The screen** is the app's map page in its light theme, from the same river. Still no numbers and no timetable
  (§4 rule 3). The dots use the app's three colours, and which dot has which colour means nothing.
- **The dolphin is on the east wall itself**, with its pulse line running behind it. The first try was a
  round sign on the roof. **Steven's rule: a sign on a stand is for a prize**, like the one on Formosa Bauhaus's roof, so no other
  building gets one. The picture is `public/world/brand/brispulse.webp`, made from the BrisPulse repo's
  `brand/dolphin.webp` with that repo's own `make_icons.py` (it fills the body with white). It is his own project's
  logo, so §4 rule 4 holds. If the file doesn't arrive the wall has the pulse line only.
- **Draw calls:** none added. The dolphin shares the screen's canvas; the rest is in the static batch.
- **Measured** (production build, before → after): scene JS 345.6 → 348.1 kB, draw calls 90 / 98 (day / night, both
  unchanged), triangles 141,679 / 145,207 → **145,073 / 148,601** (limit 150,000, so about 1,400 are left), 60 frames a
  second on this Mac. The bus and air checks pass. The tour runs through at 390 × 844, 1024 × 768 and 1280 × 800.
- **Not tested:** a real phone, and Safari.

### Journey park: JourneyMate's stop is the park itself (25 Dec 2026)

With BrisPark gone to a building of its own, the prototype park held one model on one plinth. Steven first thought of
a building for JourneyMate, then asked for the island's only park to become JourneyMate's. That fits §4 better: it is
still an interactive prototype, so it gets open ground and nothing with a door.

- **The park is a trip** (`park.ts` has the layout, `scene/JourneyPark.tsx` the model). A trail starts at the pavilion,
  passes three stops and leaves by the back path. The stops are the kinds of place the app suggests most: a sight (an
  empty frame to look through), somewhere green (a pond) and somewhere to eat (a picnic table). Each has a map pin.
- **From the app:** its colours (paper, ink navy, terracotta), its wordmark on the pavilion, its tick boxes on the
  ground, and the trip page's suitcase, which goes round the trail and has a stop ticked as it leaves. The pavilion is
  the rain plan. Under reduced motion, and in the poster, the suitcase waits at the second stop.
- **What it leaves out, on purpose** (§4 rule 3): place names, times and prices.
- **The zone's id is still `park`**, its number still 7, and the card's text is unchanged. The lawn grew from 13 × 10 m
  to 18 × 12.1 m, the three trees moved to its edges, and the lamp moved to its south-east corner.
- **A tap on the lawn opens the card in Global view** and walks there in Explore (`grounds` in `objects.ts`). Without
  it only the pavilion could be tapped, and most of a park is grass.
- **The trail is one of the footpaths** (`Ground.tsx`), so people walk on it and nothing is planted on it.
- **Measured** (production build, before → after): scene JS 348.1 → 350.6 kB, draw calls 90 / 98 → **91 / 99** (day /
  night, limit 100, so **one is left**), triangles 145,073 / 148,601 → **145,579 / 149,107** (limit 150,000, so about 900
  are left), 60 frames a second on this Mac. The first version was over at night (150,763), so every footpath is now
  sampled each 0.75 m instead of 0.5 m. The next thing built here has to save something first.
- **Checked:** Steven can walk the whole trail and through the pavilion, and reach every object in Brisbane. The tour
  runs through at 390 × 844, 1024 × 768 and 1280 × 800. The bus and air checks pass.
- **Not tested:** a real phone, and Safari.

### Stop numbers clear the controls on small phones (26 Dec 2026)

On a phone 360 px wide the tour bar covered the number over the building at every stop (a phone shows only the number;
the name is in the panel). CV, Projects and the five round buttons need 334 px and had 328, so they took two rows, and
the camera cleared a height that was written down for one row.

- **One row again, down to 320 px:** under 374 px wide the two links have less padding, and under 343 px the row sits
  closer to the edges. The view gets those 32 px back: on a 360 × 640 phone, a third of the space between the tour
  bar and the panel.
- **The camera measures the controls** (`topRef` in `CameraRig.tsx`) instead of trusting a constant, so with larger text,
  where they still wrap, the number stays clear too. At 375 × 667, 390 × 844, 1024 × 768 and 1280 × 800 that comes to
  the same 172 and 128 px as before.
- **Checked** (production build): every stop at 320 × 568, 344 × 882, 360 × 640, 360 × 740, 375 × 667, 390 × 844, 412 × 915,
  1024 × 768 and 1280 × 800; at 360 × 740 again with text a quarter larger, and again under reduced motion. Also a tap on a building
  outside the tour, the music's slider and Explore at 360 px.
- **Known, not from this change:** on an upright tablet (768 × 1024) the building and its name were behind the panel at
  every stop (fixed the same day, below). On a phone on its side (740 × 360) the site's header covers four of the names.
- **Not tested:** a real phone, and Safari.

### Stops are framed beside the panel on upright tablets (26 Dec 2026)

From 640 px wide the panel is on the right, but the camera chose by the shape of the view, so on an upright tablet it
framed each stop as if a phone's sheet were at the bottom. At 768 and 820 px wide every stop's name was behind the panel,
and most of the building with it.

- **The camera measures the panel** (`panelRef` in `CameraRig.tsx`): where its left edge is says whether it is beside the
  view or a sheet, and the stop goes in the middle of what is left. On an upright tablet it also stands back, by how much
  taller than wide that space is (`BACK.tall`), so the whole building fits.
- **What moved:** nothing at 360 × 740, 390 × 844 and 1280 × 800, to the pixel. At 1024 × 768 the stops are about 30 px
  further left, in the middle of the space beside the panel.
- **Checked** (production build): every stop at 600 × 960 (a sheet), 640 × 900, 744 × 1133, 768 × 1024, 800 × 1280,
  820 × 1180 and 1024 × 1366, and the four sizes above; at 768 × 1024 also under reduced motion, a tap on a building
  outside the tour, the panel's own previous button, and going back to Global view with the panel open.
- **Not tested:** a real tablet, and Safari.
