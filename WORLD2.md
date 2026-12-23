# /world 2.0 — Phase 0: audit and technical proposal

**What:** upgrade `/world` into a *Cozy Miniature World* with two modes, **Global view** (the overview a
recruiter reads in 30 seconds) and **Explore** (walk the same world in first person).
**Status of this doc:** all five phases built on 26 Nov 2026, committed as `1b93f7d` and **live in
production since 26 Nov 2026** (stevensu-resume.vercel.app/world). The short version for a new session
is `WORLD2-HANDOFF.md`. Written 26 Nov 2026 from a full read of `src/app/world/`,
`src/lib/world.ts`, `WORLD.md` and the installed packages. **Steven approved D1–D6 as recommended on
26 Nov 2026** (§11), and Phase 1 started the same day. Progress is logged in §12.
Read it alongside `WORLD.md` (the v1 spec and its build log) and `CONTENT.md` (content rules, unchanged).

---

## 0. Summary

**The main finding:** the ChatGPT plan assumes a 3D *career map* that needs a world built around it. That
isn't what's in the repo. `/world` v1 is already a finished, launched, walkable world: 11 content zones, 18
cards, a 12-stop tour, an animated avatar, pathfinding, collision, a list alternative, a WebGL fallback, a
slow-device watchdog, keyboard access and reduced motion. About half of the plan's P0 and P1 list already exists.

So 2.0 isn't a rebuild. It is three real pieces of work:

1. **The look.** Today's world is a flat beige rectangle, unlit, with sparse cone trees (see `poster.webp`).
   The Cozy Miniature references are a floating island, grass everywhere, dense round trees, warm light
   and soft shadows. This is the biggest gap and the most work.
2. **Global view.** A real overview camera with orbit, hover labels, click-to-focus and a side panel. Today's
   camera follows Steven and can only zoom out.
3. **Explore.** A first-person controller. The hard parts (collision grid, movement, the avatar) already
   exist and can be reused.

**Six decisions are yours before Phase 1 starts** (§11). Three of them reverse choices written into
`WORLD.md` §6: unlit materials, the orthographic camera, and "no free orbit".

---

## 1. What exists today

### Architecture

```
src/app/world/page.tsx         Server Component: metadata, joins project + world cards, fails the build on orphans
  └─ WorldShell.tsx            "use client": poster first, WebGL2 probe, dynamic(Scene, { ssr: false }), list
       ├─ Scene.tsx  (521 ln)  <Canvas orthographic>, all state, keyboard, wheel/pinch zoom, tour, HUD
       │    ├─ scene/Stage.tsx         slab, river, far bank, kit instances, 12 hand-made buildings, hit boxes
       │    ├─ scene/Player.tsx        kinematic controller + iso camera rig + occlusion uniforms
       │    ├─ scene/Avatar.tsx        steven.glb, Idle/Walk/Run cross-fade
       │    ├─ scene/Transit.tsx       two Metro buses on the ring road
       │    ├─ scene/nav.ts            0.5 m walk grid from real triangles, Dijkstra + string-pulling
       │    ├─ scene/worldShader.ts    one patch on every material: explore light-up, occlusion fade, tree sway
       │    └─ CardAnchor / FocusAnchor / PlayerAnchor   project 3D points onto DOM elements
       ├─ ui.tsx               WorldCardView (dialog), TourBar, Counter, OutLinks, KeysHelp, DPad
       └─ WorldList.tsx        the always-present ordered list (screen readers, no-WebGL, "read as a list")

Data (no three.js, server-safe):
  zones.ts       11 content zones + gallery + exit: footprints in metres
  objects.ts     18 hit areas (one per card) + TOUR order
  placements.ts  every kit model placement, prop solids, skyline, terminal
  src/lib/world.ts + content/projects/*.md `world:` blocks   all card copy (single source)
```

**Stack:** Next 16.2.4 (Turbopack, React Compiler on), React 19.2, three 0.187, @react-three/fiber 9.8.2.
No drei, no physics, no postprocessing. Assets: `kit.glb` (Kenney CC0, 291 KiB) and `steven.glb` (340 KiB).

### Feature inventory

| Feature | State | Where |
| --- | --- | --- |
| Poster first, 3D downloads only on click | ✅ | `WorldShell.tsx` |
| Quick tour, 12 stops, ~75 s, prev/pause/next/exit, reduced-motion stepper | ✅ | `Scene.tsx`, `TourBar` |
| Self-exploration: tap-to-move with pathfinding, WASD/arrows, Shift run, d-pad | ✅ | `Player.tsx`, `nav.ts` |
| Collision against real geometry | ✅ | `nav.ts` |
| Text/list alternative | ✅ | `WorldList.tsx` |
| Zoom (wheel, pinch, +/−), 90° rotation (Q/E), whole-block toggle | ✅ | `Scene.tsx`, `Player.tsx` |
| Hover (accent patch on the ground + name chip) | ✅ basic | `Stage.tsx` `ObjectHit` |
| Click → card opens and Steven walks there | ✅ | `openCard` |
| Explorer counter and zone light-up | ✅ | `worldShader.ts` |
| Occlusion fade when a building hides Steven | ✅ | `worldShader.ts` |
| Mini Steven character (the plan's P2) | ✅ already | `Avatar.tsx` |
| Easter egg (racquet) | ✅ | `Player.tsx` |
| Idle life: ferry, buses, Club Velvet queue, Olie, turbine, sway | ✅ | various |
| WebGL2 probe, FPS watchdog, pause off-screen, reduced motion | ✅ | `WorldShell`, `Scene` |
| Keyboard: Tab through objects, focus trap, Esc | ✅ | `Scene`, `ui.tsx` |
| Free orbit / overview camera | ❌ | ruled out by WORLD.md §6 |
| First-person view | ❌ | — |
| Lighting, shadows, terrain, dense vegetation | ❌ | unlit by design (§6) |
| Location-level info panel | ❌ | one card per object today |
| Persistent building labels | ❌ | — |

### Where the ChatGPT plan doesn't match the repo

- **The district table** in the screenshots (Taipei District, Gaming District…) isn't used. The plan's
  own §6 lists the real 11 zones. Those stay, with their ids, order and content.
- **Already done**, so these drop out of the phases: quick tour, list alternative, collision, the mini
  character, the WebGL fallback, reduced motion, loading state, the slow-device fallback.
- **"Day/night" and "real-time shadows"** contradict WORLD.md §6, which chose baked light and
  `MeshBasicMaterial`. The Cozy look needs real light, so this is decision D2.
- **"Drag to rotate"** contradicts §6 ("free orbit destroys the isometric look"). That was true for an
  orthographic follow camera. It isn't true for a narrow-FOV perspective overview. This is decision D3.
- **"Discovery mode" and easter eggs** are fine within §5 (no badges, no XP, no gated facts), as long as
  every "discovery" opens an existing card and nothing new is invented.

---

## 2. Reuse, modify, build new

| Reuse as is | Modify | New |
| --- | --- | --- |
| Content pipeline: md `world:` blocks, `src/lib/world.ts`, build-time validation in `page.tsx` | `Scene.tsx`: split into canvas, HUD and store (it's 521 lines and owns everything) | `state/worldStore.ts`: mode, selection, tour, explored |
| `zones.ts`, `objects.ts`, `placements.ts` (coordinates stay valid) | `Player.tsx`: separate the controller from the camera rig | `camera/CameraDirector.tsx`: one camera, flights between poses |
| All 12 hand-made buildings (bespoke, photo-based, carry the honesty grammar) | `useKit.ts` and `shading.ts`: Basic to lit materials | `camera/GlobalControls.tsx` (three's OrbitControls, clamped) |
| `nav.ts` grid and pathfinding: also the first-person collision | `worldShader.ts`: add hover highlight, make the occlusion fade work in perspective, run on lit materials | `camera/ExploreController.tsx` (first person, optional third person) |
| `Avatar.tsx`, clips, `clipScale.ts` | `Stage.tsx`: the island replaces the slab boxes | `environment/`: Island, Water, Vegetation, Lighting, Life |
| `Transit.tsx`, ferry, queue, idle motion | `WorldCardView` → `ExperiencePanel` (location level, side panel or sheet) | `LocationLabels.tsx`, `ProximityPrompt.tsx` |
| Tour logic (stops, timing, pause), counter, light-up | `WorldShell` poster buttons and copy (copy needs your approval) | `ModeSwitcher`, `VirtualJoystick`, `ControlsGuide` |
| `WorldList.tsx`, probe, watchdog, `?poster`, `?nav`, `?at=` dev tools | Watchdog: add quality tiers before falling back to the list | `locations.ts`: per-zone framing, label anchor, stand point |

---

## 3. Visual direction: from today to Cozy Miniature

Measured against `poster.webp` and your references:

| Today | 2.0 |
| --- | --- |
| Flat rectangular slab with a thin edge | **A floating island**: an organic rounded outline with a thick layered skirt (grass lip, soil, rock), on a soft gradient background. Taipei sits on a **small islet across the water**, so the ferry crossing is literally from one island to the other. |
| Ground is mostly beige paving | **Grass by default.** Paving only for plazas and the ring road. Curved warm-tan footpaths link the zones. |
| ~25 Kenney cone trees | **150–300 instanced round trees** in 3–4 species and colours, plus bushes, hedges and flower beds. The jacarandas and banyan stay. Trees cluster into small parks between zones. |
| Flat blue river | **Stylised water**: depth tint, a soft foam line along the banks, gentle ripple. A small waterfall over the island edge is optional (P2). |
| Unlit, no shadows | **Warm sun + sky/ground light, soft shadows** baked once at load (§7), light fog for depth, darkened ground rings at building bases. |
| Zones float on the paving | **Each zone gets a plot**: an edged garden bed with hedges, a bench, a lamp, so the zones read as small districts. |
| Cool palette with a strong blue | **Pastel, natural palette tokens** in one file. The site's blue stays as the UI accent only. |
| No signage | **Location labels** in Global view: a small pill with number and name (DOM, so it's accessible). |
| Few people | **Tiny instanced pedestrians** on the footpaths (P2). The buses and CityCat already move. |

**Honesty grammar (WORLD.md §4) is preserved.** Only materials, light and surroundings change. StarLens stays
shuttered, Finance Forms frosted and padlocked, the prototypes stay on plinths, and Formosa's
"never photographed" faces stay grey clay. Every building is re-checked after re-lighting.

---

## 4. Scene architecture

```
WorldShell (poster → scene → list)
└─ Scene
   ├─ WorldCanvas  <Canvas> one PerspectiveCamera, shadows, frameloop pause off-screen
   │   ├─ Lighting          hemisphere + directional sun, static shadow map, fog, background
   │   ├─ Island            terrain top, skirt layers, Taipei islet          (procedural, merged)
   │   ├─ Water             river channel + foam shader
   │   ├─ Roads             existing ring road
   │   ├─ Buildings         existing kit instances + 12 hand-made modules (unchanged geometry)
   │   ├─ Vegetation        instanced trees / bushes / flowers (sway via worldShader)
   │   ├─ Life              Transit, ferry, queue, pedestrians
   │   ├─ Interaction       ObjectHit boxes, hover highlight, proximity detection
   │   ├─ Avatar            Steven (visible in Global view and third person)
   │   ├─ CameraDirector    owns the camera: home / focus / tour / explore poses + flights
   │   │   ├─ GlobalControls     OrbitControls, active only in Global view
   │   │   └─ ExploreController  first person (+ third-person toggle), active only in Explore
   │   └─ Watchdog / ExploreFade / ZoneWatcher   (existing)
   └─ WorldHud  (DOM)
       ├─ WorldHeader + ModeSwitcher + OutLinks
       ├─ LocationLabels (projected), ProximityPrompt, crosshair
       ├─ ExperiencePanel (one component, both modes)
       ├─ TourBar, Counter, camera controls, ControlsGuide
       └─ VirtualJoystick (touch, Explore only)
```

**State.** A small zustand store holds what the UI reacts to: `mode`, `selectedLocation`, `focusedCard`,
`hoveredLocation`, `tour`, `explored`, `quality`, `still`. Zustand is already in the bundle as a dependency
of R3F 9, so it costs 0 kB. It would be declared explicitly in `package.json` at the installed 5.1.0.
Per-frame values (positions, input, camera pose) stay in refs, as now, so nothing re-renders per frame and
the React Compiler stays happy.

**Location data.** `locations.ts` is a thin derived view, not a new copy of content:

```ts
type Location = {
  zoneId: string;              // from zones.ts
  number: number;              // career sequence (zone number)
  name: string;                // zone name
  objectIds: string[];         // from objects.ts, route order → which cards the panel shows
  label: [x, y, z];            // where the pill floats
  framing: { azimuth: number; distance: number; target: [x, y, z] };  // focus camera
  standPoint: [x, z];          // where Explore spawns / Steven walks to
};
```

Card copy stays in the markdown and `src/lib/world.ts`. `page.tsx` validation grows by one check: every
location has at least one object.

---

## 5. Two modes: camera and interaction

### State machine

```
 poster ──"Enter the world"──▶ GLOBAL ◀──────── exit / finish ───────┐
   │                            │  ▲                                  │
   │                  click bldg│  │close / reset                     │
   │                            ▼  │                                  │
   │                         GLOBAL·focus ──"Quick tour"──▶ TOUR (stop i) 
   │                            │
   │               "Explore" (spawns at the focused location, or where Steven stands)
   │                            ▼
   │                         EXPLORE ──"Global view" / Esc menu──▶ GLOBAL (selection kept)
   └─"Read as a list"──▶ LIST (DOM, unchanged)
```

There is **one camera and one scene.** Switching mode is a camera flight (about 1.2 s, eased; a cut under
reduced motion), never a remount.

### Global view (default)

- **Camera:** perspective, **narrow FOV (~22–25°)**, so it still reads as a miniature model rather than a
  wide-angle game. The home pose fits the whole island to the viewport's aspect.
- **Orbit:** three's own `OrbitControls` from `three/examples` (no new package). Free azimuth, pitch clamped
  to about 30°–62° from vertical so the camera never goes under the island, distance clamped, pan clamped
  to the island. Q/E still snap 90°, +/− still zoom. **Reset camera** flies home.
- **Hover:** the building lights up through `worldShader` (a `uHoverZone` uniform brightens that zone's
  footprint, at zero extra draw calls), and its label grows.
- **Click:** the camera flies to the location's framing, the building stays highlighted, and the
  **ExperiencePanel** opens with every card of that location (Ferry landing shows E.SUN, StarLens and the
  crossing). On desktop the framing shifts left so the panel doesn't cover the building.
- **Steven** is in the world as ambient life. When you select a building he walks there (today's
  `openCard → walkTo`), so Explore can start from where he stands. Clicking the ground deselects.
- **Taipei islet:** with free orbit, the binary hide (steps 1–2) becomes a fade that depends on the camera
  angle, so it never stands between the camera and the block.

### Quick tour

The tour keeps today's stops, timing and controls (12 stops, ~75 s, prev/pause/next/exit, a stepper under
reduced motion). What changes: the **CameraDirector** frames each location instead of following Steven,
and the panel shows each stop's card. Steven still walks the route below. Starting the tour from Explore
returns to Global view first. P2: a soft *career-journey line* traces the route on the ground as it plays.

### Explore (first person)

| | Desktop | Touch |
| --- | --- | --- |
| Move | WASD / arrows (move relative to where you look) | left virtual joystick |
| Look | mouse with pointer lock after a click on the canvas; drag-to-look if the lock is refused | drag on the right half |
| Sprint | Shift | push the joystick to its edge |
| Interact | E or click on the target | tap the prompt button |
| Menu / leave | Esc releases the pointer and opens a menu: *Resume · Global view · Controls* | Global view button |
| No mouse | ← → turn, ↑ ↓ move | — |

- **Camera:** eye at 1.6 m on Steven's position, FOV ~70°, pitch ±60°, no head bob (motion sickness and
  reduced motion). The near plane is 0.1 m.
- **Collision:** the existing `nav.ts` grid, built from triangles below 1.9 m and grown for the body, with
  the existing wall slide. You can't walk through walls, into the river or off the island.
- **Interaction:** the nearest object within ~4 m and inside a ~35° cone of the view shows
  *"E · Open StarLens"*. The same ExperiencePanel opens, scrolled to that card. The pointer lock is released
  while the panel is open, so its links can be clicked.
- **Third-person toggle (V)**, if you choose it in D1: same controller, camera 4 m behind Steven, with the
  existing occlusion fade. It keeps the avatar on screen, which is what the "One more thing" card refers to.
- **Phones:** Global view is the default and Explore is offered, never forced (plan §10).

### HUD layout (desktop)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ Walk around my career        [ Global view │ Explore ]           CV  Projects │
│ 11 stops · Taipei → Brisbane                                                │
│                                                        ┌──────────────────┐ │
│              ( 3D island )     ╭───────────╮           │ 1 · Ferry landing│ │
│                                │1 Ferry    │           │ E.SUN …          │ │
│                                ╰───────────╯           │ StarLens …       │ │
│                                                        │ The crossing …   │ │
│                                                        └──────────────────┘ │
│ ● 4 of 11 explored          ▶ Quick tour   ⟲ ⟳   ⌂ Reset   ☰ List   ⌨ Keys │
└───────────────────────────────────────────────────────────────────────────┘
Phones: the panel is a bottom sheet (max 60%), controls stack, labels thin out when crowded.
```

**New UI copy** (mode names, subtitle, prompts, the poster button) is new text. It will be listed for your
approval. No card copy changes.

---

## 6. Asset strategy

- **Keep** the Kenney kit (CC0) and all hand-made buildings. They're light (627 KiB for both GLBs) and
  most of the buildings were modelled from your photographs.
- **Procedural, in code**, for everything new: island terrain and skirt (an outline from seeded noise, so
  it's the same every load), water, round low-poly trees, bushes, flowers, rocks, hedges, benches, lamps
  and pedestrians. It's deterministic, costs no download, and is instanced.
- **Kenney Nature Kit is viable again.** v1 rejected it because it's designed to be lit and looked flat
  unlit. Once the world is lit (D2), it's an option. It would need a manual download, because kenney.nl
  refuses scripted downloads. **Plan: procedural first, Nature Kit only if the trees don't reach the quality.**
- **Avatar:** keep `steven.glb`. Its flat `MeshBasicMaterial` becomes a lit toon or Lambert material to match.
- **Housekeeping:** `kit.glb` still carries the crane, scaffolding and cones that are no longer used. They
  drop out the next time the kit is rebuilt from the Kenney zips.
- No paid assets and no generated meshes, in line with WORLD.md §0.

---

## 7. Performance and accessibility

### The lighting approach

- `MeshBasicMaterial` with baked vertex light becomes **`MeshLambertMaterial`** (the cheapest lit
  material). Vertex colours keep only the colour, so `paint()` drops `FACE_LIGHT`.
- **One directional sun with a shadow map rendered once** (`shadowMap.autoUpdate = false`, then a single
  `needsUpdate`). The world is static, so the shadow pass costs nothing per frame. It only re-renders if
  day/night changes. Moving things (Steven, buses, ferry, queue) keep cheap blob shadows.
- The `worldShader` patch hooks `opaque_fragment` and `clipping_planes_fragment`, which Lambert also has,
  so it ports as is.
- **Kenney colormaps have some shading painted in**, which may look doubled once lit. The Phase 1 spike
  checks this before anything else is committed.

### Budgets

| | Last measured (WORLD.md) | 2.0 target |
| --- | --- | --- |
| `/`, `/projects`, `/about` JS | 201.7 kB | **unchanged** |
| `/world` before any click | 208.1 kB | unchanged (poster first) |
| `/world` JS with the scene, on top of shared | ~303 kB (M6), **~47 kB headroom** | ≤ 350 kB. Orbit + pointer-lock controls ~5 kB gzip, zustand 0, new code est. 15–25 kB |
| GLBs | 627 KiB | ≤ 1.5 MB (procedural keeps this flat) |
| Draw calls | 45 at M2; **not re-measured since ~15 hand-made buildings were added** | measure first; ≤ 100 desktop |
| Triangles | 23k at M2 | ≤ 200k desktop, ≤ 120k low tier |
| Frame rate | iPhone 18 Pro 59.8 fps | ≥ 50 fps on a laptop iGPU, ≥ 45 on phones |

### Quality tiers

- **High** (fine pointer): dpr up to 1.75, 2048 shadow map, full vegetation, pedestrians.
- **Low** (coarse pointer, or the watchdog's first step): dpr 1, 1024 shadow map or blob shadows only,
  half the vegetation, no pedestrians.
- **The watchdog chain grows:** lower dpr, then the low tier, then the list (as today).

### Accessibility (all kept)

- The list stays, and the canvas stays `aria-hidden`.
- Tab through objects in Global view, with the camera flying to each.
- The panel is a dialog with a focus trap, Esc and focus restore.
- Explore works without a mouse (arrows turn, WASD moves, E interacts). Pointer lock is never needed on touch.
- Under reduced motion: camera cuts instead of flights, no idle motion, no head bob, and the tour is a stepper.

---

## 8. Implementation sequence

Each phase ends with a report and your approval, as the plan asks. Estimates are AI-assisted part-time
hours, the same unit WORLD.md uses.

### Phase 1 — Visual foundation · L · 18–28 h

1. **Baseline:** measure draw calls, triangles, JS and fps, and take screenshots, so every later number has
   something to compare against.
2. **Look spike behind `?look=v2` (development only):** lit materials, static shadows and the palette, on
   the current slab. Side-by-side screenshots. **→ approval gate.** It's cheap to abandon here.
3. Island terrain, skirt and Taipei islet; water shader.
4. Ground: grass, curved paths, zone plots, hedges.
5. Vegetation and small details, instanced.
6. Palette pass on every hand-made building and the kit; honesty-grammar check per building.
7. Re-render `poster.webp` and `public/projects/World.webp`; record the decisions in WORLD.md.

**The camera, tour and walking stay exactly as they are**, so Phase 1 can ship on its own.
**Done when:** the whole island is visible, all 11 locations are represented, content is unchanged, the art
direction is consistent, budgets hold, and the console is clean.

### Phase 2 — Global view · M–L · 14–20 h

Store and Scene split, perspective camera and CameraDirector, clamped orbit, reset, labels, hover
highlight, focus flights, location-level ExperiencePanel, the tour on the CameraDirector, HUD and
ModeSwitcher, keyboard Tab, reduced motion.
**To keep R2 (self-exploration) in place between phases**, "Explore" temporarily switches to today's
third-person follow walk, now in perspective. Phase 3 replaces it, and it becomes the V toggle.
**Done when:** every location is clickable with the right cards, links work, the tour runs end to end, and
Reset always gets back to the overview.

### Phase 3 — Explore · M–L · 14–20 h

First-person controller on the nav grid, pointer lock with the drag fallback, proximity prompt and E,
joystick and touch look, fly-in and fly-out transitions, selection kept across modes, the third-person
toggle, controls guide, eye-level collision checks at every location.
**Done when:** you can walk to every location, walls and water block you, the panels are the same ones as
in Global view, and switching modes doesn't reload the scene.

### Phase 4 — Polish · M · 8–14 h

Water motion, wind, pedestrians, a day/night toggle, the career-journey line, transition tuning, and
discovery details that only lead to existing cards (Skyveil → Veilcore, UQ → UQGUTS). Sound only with a
mute, off by default (WORLD.md §10).

### Phase 5 — Optimisation and release · M · 6–10 h

- Desktop Chrome and Safari, iOS Safari, Android Chrome, several viewports.
- Forced WebGL failure; budgets.
- `npm run lint`, `npm run build`, `npm run check:links`.
- WORLD.md and a handoff note.
- **Deploy only on your approval.**

**Total: about 60–92 h.**

---

## 9. Risks

| Risk | Guardrail |
| --- | --- |
| **First person exposes low detail.** The kit and the buildings were made for an isometric view from 100 m: plain backs, flat facades. | Eye-level checks in the Phase 1 spike. Add ground-level detail where Explore walks. Keep the FOV at 65–70°. |
| **The lighting pivot recolours everything.** Every hand-made colour was tuned unlit. | The palette pass is a named Phase 1 step, not an afterthought. The spike catches problems first. |
| **The draw-call budget may already be near or over 80.** | Measure in Phase 1 step 1. Merge per material where needed. |
| **About 47 kB of JS headroom.** | Controls come from `three/examples` (no new package) and zustand is already bundled. Measure after each phase. |
| First person on phones (controls, motion sickness) | Global view is the default, Explore is optional, no head bob. |
| Free orbit shows the backs of buildings | The Formosa grey faces are intentional. Other backs get a light detail pass in Phase 1. |
| The poster no longer matches the world | Re-render at the end of Phase 1 (the `?poster` pipeline exists). |
| Time taken from job applications (PLAN.md priorities) | Each phase can ship on its own. Phase 1 alone is the biggest visible win. |

---

## 10. Dependencies

- **No new runtime packages.** `OrbitControls` and `PointerLockControls` ship inside `three/examples/jsm`.
  Zustand (5.1.0) is already installed through R3F and would only be declared explicitly.
- **drei stays out.** Nothing here needs it, and WORLD.md §9 rejects `<Html transform>` for accessibility
  reasons. Labels and panels stay real DOM.
- **No physics engine:** the nav grid already does collision. **No postprocessing:** fog, the gradient
  background and shadows give the depth.
- **Next 16 rules re-checked** in `node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md`:
  `ssr: false` is still Client-Component-only, which the current `page.tsx → WorldShell → Scene` shape
  already respects. Turbopack only: no `webpack` key.

---

## 11. Decisions needed before Phase 1

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| **D1** | What does Explore look like? | (a) first person only · (b) first person + **V** toggles to a close third-person camera · (c) third person only | **(b).** First person is what you asked for. The toggle costs little (same controller, occlusion fade already exists) and keeps Steven's avatar on screen, which the "One more thing" card is about. |
| **D2** | Switch from unlit, baked light (WORLD.md §6) to real light and soft shadows? | yes, behind the spike gate · no, stay unlit and fake the shadows | **Yes, gated by the Phase 1 spike.** The Cozy look depends on it. |
| **D3** | Switch from orthographic, pitch-locked, 90°-only (WORLD.md §6) to a perspective camera with free orbit? | perspective, narrow FOV, clamped pitch · keep orthographic | **Perspective.** It's needed for first person and for smooth mode flights. Q/E snaps stay. |
| **D4** | World shape? | a floating organic island + Taipei islet · keep the rectangle, nicer edges | **Island + islet.** It's the reference look, and it makes the Taipei → Brisbane crossing visible. |
| **D5** | How do visitors enter? | keep poster first (click to load) · auto-load the scene on desktop | **Keep poster first.** It's why `/world` costs ~6 kB until someone clicks. The poster gets the new look and a primary *Enter the world* button that lands in Global view. |
| **D6** | What does a click open? | the location panel with all its cards · one card per object, as today | **Location panel.** It suits recruiters (one click, the whole stop). Explore's E still opens the panel scrolled to the object you faced. |

All six were approved as recommended on 26 Nov 2026.

---

## 12. Progress

### Phase 1 · step 1: baseline (26 Nov 2026)

Measured on the unchanged code: production build, `next start`, headless Chrome at 1280 × 880, with
`scripts/world-measure.mjs` (draw calls are counted per frame by wrapping the WebGL2 draw functions).

| | Measured | Budget |
| --- | --- | --- |
| `/` script | 192.3 kB | unchanged |
| Scene chunk loaded on the button press | **303.3 kB**, one chunk | ≤ 350 kB → **~47 kB headroom** |
| GLBs over the wire | kit 153.1 kB + avatar 250.1 kB | ≤ 1.5 MB |
| Draw calls, follow view | 45 | < 80 |
| Draw calls, whole-block view | **105** | < 80, **over** |
| Triangles, whole block | 38,630 | < 150k |
| Frame rate | 60 fps headless (capped there; not a device figure) | — |

- **Draw calls are over budget at whole-block zoom.** Frustum culling keeps the follow view at 45.
  Phase 2 makes the overview the default view, so merging per material becomes necessary (step 6 or
  Phase 5).
- **Measure the chunks the press adds, not page totals.** The pre-press total includes `<link>`
  preloads and moves with Next's prefetch timing. One early reading said 170 kB pre-press and
  ~25 kB headroom. That was this noise.

### Phase 1 · step 2: the look spike (26 Nov 2026) — approved the same day

**What:** `/world?look=v2`, development only. Real light and soft shadows on the current slab.
Add `&poster` for the clean whole-block still, or `&eye=x,z,yaw` for a 1.6 m first-person view.

| File | Change |
| --- | --- |
| `scene/look.ts` | new: the flag and the spike's palette and light values |
| `scene/LookV2.tsx` | new: lights, the material swap, static shadows, the eye camera |
| `Scene.tsx` | mounts LookV2 (development only), shadow settings, gradient background |
| `scene/Stage.tsx` | grass and bank colours under the flag; the block's group is named `world-stage` |
| `scene/shading.ts` | under the flag, vertices carry colour only (no baked `FACE_LIGHT`) |
| `scripts/world-measure.mjs` | new: the measurement and screenshot script above |

**Light:**

- **Sun (key):** warm, from the west-south-west at 42°, intensity 2.5, with the only shadows (2048
  map, PCF radius 3).
- **Fill:** shadowless, from the east, 0.7.
- **Sky:** hemisphere light, cool sky over warm ground, 1.2.
- **Tone and backdrop:** Neutral tone mapping; a sky-to-haze CSS gradient behind the canvas.

**Static shadows:** the map redraws only when the set of casters changes. A mesh in the block that
moves (the ferry, the queue, Olie, the turbine) stops casting the moment it moves.

**Verified:**

- **Per-frame cost unchanged:** 105 draw calls and 38,630 triangles at whole block, the same as the
  baseline, because the shadow pass doesn't run per frame.
- **Shipped code unchanged:** production loads the same single scene chunk, +29 bytes. In production
  `?look=v2` is inert: same chunks, the spike's chunk never loads, no style change.
  - A first version cost +5.8 kB of re-chunking because the lazy import's split point survived. The
    literal `process.env.NODE_ENV` test at the import fixed it.
- **No regression:** without the flag, development renders pixel-identical to the baseline
  (poster view).
- **Shadows read strongly:** lit grass against grass in shadow is about 31% in linear light.
- `eslint` and `tsc` are clean. The only console warning is the old R3F `THREE.Clock` one.

**What it showed:**

1. **Sun direction matters most.** A high south-west sun put every shadow behind its building, out of
   the camera's sight. West-south-west at 42° (a Brisbane late-summer afternoon) puts the shadows to
   the right of each building, where the default camera sees them.
2. **Kenney colormaps hold up when lit.** The feared double shading didn't show.
3. **Glowing things now read as paint:** Club Velvet's sign and windows, the control-centre screen,
   the arcade screen. The arcade flicker also stops, because the swap replaces its material behind
   its ref. Step 6 gives these an emissive treatment.
4. **The river doesn't take shadows** (a custom shader), so the tower's shadow stops at the bank.
   Step 3's water shader takes them.
5. **Eye level holds up better than feared.** The street, the Formosa storefront and Club Velvet all
   read at 1.6 m. Weak spots:
   - large blank walls (the data-centre hall);
   - greyed, unexplored zones look odd at eye level. Phase 3 decides whether Explore shows full colour.
6. **Shadow acne** on thin uprights (the noticeboard legs) was fixed with normal bias 0.09.
7. **The slab's edges are now green walls.** The island's skirt (step 3) replaces them.
8. **Moving things cast nothing:** Steven, the buses, the ferry. Blob shadows come later.

**Spike shortcuts, not to be kept:**

- Swapping materials by walking the scene. The real version sets the material where it's made.
- The movement detector. The real version marks moving meshes explicitly.
- The `eye=` camera (it's replaced by Phase 3's controller).

**Next, on approval:** steps 3–7 (island and water, ground, vegetation, palette pass, poster).

### Phase 1 · steps 2–7: the new look, built (26 Nov 2026) — approved the same day

The spike was adopted and rebuilt properly: no flag, no scene-walking material swap. The lit look is the
default.

**What's there now:**

- **Light** (`scene/Lighting.tsx`, `scene/look.ts`): the spike's three lights and Neutral tone mapping.
  - Materials are `MeshLambertMaterial` where they're made (~40 sites, scripted).
  - What should glow stays `MeshBasicMaterial`: the control-centre and arcade screens, Club Velvet's
    neon sign and glow, hover patches, Steven's contact shadow and marker.
  - The Taipei skyline stays unlit, as haze.
- **Lamps** (`shading.ts`, `worldShader.ts`): anything painted in a lamp colour (`#f2d98a` doors,
  `#f2c14e` windows, used for nothing else) is self-lit, so "lit, door open" (WORLD.md §4) still reads
  in shade.
  - The flag rides in `uv.y`: no new attribute, no draw call.
  - `shading.ts` no longer bakes a sun into vertices.
- **Static shadows** (`useStaticShadows`): every lit mesh in the block receives shadows and every
  static one casts. The map redraws on mount and when the skyline toggles, never per frame.
  - Moving parts are marked `userData.dynamic`: the turbine, Gus, the "!", the queue, the ferry,
    Skyveil's notes, JourneyMate's pin, the flags and Olie's head.
  - The bus shelters cast. The buses and Steven receive only.
- **The island** (`scene/Island.tsx`, decision D4):
  - **Brisbane:** a rounded landmass over the old slab's land.
  - **Taipei:** a long islet where the far bank was.
  - **Platform:** a floating platform of water round both, with a near-vertical soil-and-rock skirt
    tapering underneath. Outlines are pushed outwards only, so no walkable cell was lost.
  - **Water:** Lambert, so it takes shadows (the tower's shadow now crosses it). Gentle swell, deeper
    colour away from the shore, and a foam line from two signed-distance rectangles.
  - **The ferry** is clipped at the island's edge.
  - The whole-island zoom was re-fitted in `Player.tsx`.
- **Footpaths** (`scene/Ground.tsx`): two promenades between the rows and five spurs to the streets.
  One mesh; scenery only.
- **Vegetation** (`scene/Vegetation.tsx`), seeded:
  - ~200 round trees in three crown shapes, in noise-shaped groves, plus a fringe round the island's
    edge. Rare poinciana-red and gold accents.
  - Bushes, flower beds, and rocks along both shores.
  - **Clear of the scene's content:** roads, paths and every zone stay clear, with a wider margin on the
    camera side so no facade is hidden.
  - **Walking:** trunks and bushes join the walk grid (`blockDisc` in `nav.ts`). The grid and the
    vegetation are built together in one memo in `Stage.tsx`. `?nav` was checked: every zone is
    still reachable.
- **Poster** re-rendered at 2560 × 1600 from the scene itself, with the sky gradient (the wrapper
  element is screenshotted at 2×; Next's dev badge hidden). Copied to `public/projects/World.webp`.

**Measured** (production build, `scripts/world-measure.mjs`):

| | Baseline | Now |
| --- | --- | --- |
| `/`, `/projects`, `/about` script | 192.3 / 199.2 / 192.3 kB | unchanged (+18 bytes of manifest) |
| Scene chunk | 303.3 kB | **308.8 kB** (+5.5 kB) → ~41 kB headroom |
| GLBs | 403 kB over the wire | unchanged |
| Draw calls, follow / whole island | 45 / 105 | 51 / **111** |
| Triangles, whole island | 38.6k | 59.4k |
| Console | `THREE.Clock` warning | the same, nothing else |

**Checked:**

- `tsc`, `eslint` and `next build` are clean.
- A headless run worked end to end:
  - a tap on the lawn walks Steven there and the camera follows;
  - the occlusion fade still cuts round him;
  - Enter on StarLens opens its card;
  - after 14 s the tour is at stop 3 of 12, on Finance Forms, with 3 of 11 explored.
- Honesty grammar, zone by zone at 3×: StarLens shuttered, Finance Forms frosted and padlocked,
  prototypes on plinths, and the museum, data centre, control centre and restaurants all lit with
  their doors open. Club Velvet's sign and windows glow.

**Acceptance (§8, Phase 1):** whole island visible ✓ · all 11 locations ✓ · card copy unchanged ✓ ·
consistent art direction ✓ · JS and GLB budgets ✓ · clean console ✓ · **draw calls ✗.** The
whole-island view was already over the < 80 budget (105) and is now 111. Phase 2 makes that view the
default, so merging the hand-made buildings' static meshes (one material each, today) belongs at the
start of Phase 2.

**Open:**

1. **Poster alt text is new copy** (`WorldShell.tsx`), for Steven's approval: *"A small floating
   island seen from above, Brisbane on the main island and Taipei's skyline on an islet across the
   water: …"* The rest of the sentence is unchanged.
2. **The link-preview image** (`world/opengraph-image.tsx`, `og-background.jpg`) still shows the old
   look. Phase 5, or sooner if wanted.
3. **No real phone yet.** Frame rate is only measured headless (capped at 60). Phones get a
   1024 shadow map. The watchdog still lowers the pixel ratio, then falls back to the list. A shadows-off
   tier isn't built.
4. **Moving things have no shadow** (Steven keeps his contact blob). Phase 4.
5. Kenney's cone trees stand alongside the new round ones. It reads as mixed planting; noted, not changed.
6. **Explore mode:** unexplored zones are greyed. That looks odd at eye level (spike, point 5).
   Phase 3 decides.

### Phase 2: Global view (26 Nov 2026) — approved the same day, copy included

**Draw calls first.** Phase 2 makes the whole-island view the default, and it was at 111.

- **Static batching** (`scene/batch.ts`, `useStaticBatch`): once the block mounts, every static, opaque
  shared-shader mesh is baked in world space into one geometry per material. That's the kit's
  instanced models per colormap, and every hand-made vertex-coloured model in one. The originals are
  hidden.
  - The world shader works per fragment and the lamp flag rides in `uv`, so the result is
    pixel-identical (3 of 4.5 M pixels differ).
- **The skyline** is baked into one mesh per tint (`KitInstances.tsx`).
- **Result:** whole island **111 → 76** before the rest of Phase 2; **78** with it.

**The camera** (`scene/CameraRig.tsx`, decision D3):

- **Perspective, 24° FOV.** One camera; the canvas never remounts.
- **Global view:** three's own `OrbitControls` (no new package).
  - Drag turns the island; right-drag or two fingers move it.
  - Pitch is held between ~24° and ~64° from straight down, and the aim point can't leave the island.
  - The wheel and pinch zoom through the rig, so at either limit the page scrolls as before.
- **Every change of view is a flight** of ~1.1 s (a cut under reduced motion): reset, focus a location,
  a quarter turn (Q/E or the buttons), switching mode.
- **The home view** is fitted to the screen and opens at exactly the poster's framing.
- **Explore (interim):** v1's follow view in perspective, with Q/E quarter turns. Phase 3 replaces it
  with first person and keeps this as the V toggle.
- **The skyline** hides whenever the camera looks from the river side (with hysteresis), not only at
  fixed azimuths.

**Locations and the panel** (`scene/locations.ts`, `ui.tsx` `LocationPanel`, decision D6):

- **A location is a zone and its cards in route order**, derived from zones.ts, each card's `zone` and
  objects.ts. It's not a new copy of content.
- **Clicking any building or label** opens the location's panel: a right-hand panel on desktop (the
  camera frames the building beside it), a bottom sheet on phones (the camera lifts the building
  above it).
  - The clicked card is marked and scrolled into view; ← / → walk the locations in route order.
  - Focus moves in and is restored on close, Tab is trapped, Esc closes.
- **Card copy is unchanged**, rendered with WORLD.md §7's anatomy.
- **Hover and selection** brighten the zone's buildings (`uHover` / `uSelect` in the world shader; no
  draw calls).
- **Labels:** DOM pills over every location (number + name; number only on phones), projected each
  frame and decluttered. They're mouse shortcuts (`aria-hidden`, out of the Tab order); the
  existing sr-only object list stays the keyboard and screen-reader way in.
- **Clicks that end a drag** (an orbit) never select or deselect anything.

**The tour** runs on camera flights: each stop flies to its location and opens its panel on the stop's
card. Twelve stops at 6 s each take **72 s**. Steven walks the route below at 1.4× pace. The controls are
unchanged, and it's a stepper under reduced motion.

**The HUD:**

- **Top left:** the mode switcher, then the hint or the tour bar.
- **Top right:** CV and Projects, turn left / right, back to the whole island (Global view only),
  the keyboard legend.
- **Bottom left:** the counter and ▶ Quick tour.
- **Removed:** the whole-block button (Global view replaces it).
- **Keys:** walking keys in Global view switch to Explore.

**Also fixed:** the occlusion fade stippled the road in front of Steven, because road tiles use the
shared shader. It existed in v1 too, on kit roads. Now only fragments above 0.3 m are cut.

**The poster** opens with **Enter the world** (primary) and *Take the quick tour* (D5). It was
re-rendered from the new home view.

**Measured** (production build):

| | Phase 1 | Phase 2 |
| --- | --- | --- |
| `/`, `/projects`, `/about` script | 192.3 / 199.3 / 192.3 kB | unchanged |
| Scene chunk | 308.8 kB | **317.3 kB** (+8.5 kB: orbit controls, rig, panel) → ~33 kB headroom |
| Draw calls, whole island | 111 | **78** (default view) |
| Console | `THREE.Clock` only | the same |

**Checked, headless** (`tsc`, `eslint` and `next build` are clean):

- Enter → the Global view with labels.
- The UQ label opens "2 · UQ corner" with its three cards, framed beside the panel. Next goes to the
  government tower.
- Explore and back. Reset closes the panel and returns home.
- **All 12 locations** walked through the panel: 18 cards, 17 links, and every internal link returns 200.
- **The tour end to end:** 72 s, ending on the exit board at 11 of 11 explored.
- **Keyboard:** Tab to Eco Router, then Enter, opens its panel with focus inside; Esc closes it.
- **Phone** (iPhone 13 viewport, touch): number labels; a tap opens the Shopfront sheet with the
  building framed above it.
- **Reduced motion:** the tour is a stepper (no timer, no pause button), the camera cuts.
- **No console errors** in any run.

**Acceptance (§8, Phase 2):** every location clickable with the right cards ✓ · links work ✓ · the tour
runs end to end ✓ · Reset always returns to the overview ✓.

**New UI copy for Steven's approval.** Card copy is untouched.

- Poster: **"Enter the world"**, now primary; "Take the quick tour" is kept, as the secondary button.
- Modes: **"Global view"**, **"Explore"**. The switcher's accessible name: "How to see the world".
- Hints: "Drag to turn · scroll to zoom · click a building to open it" (mouse) and "Drag to turn ·
  pinch to zoom · tap a building" (touch). The Explore hint is unchanged.
- Buttons: "▶ Quick tour", "Turn the view left (Q)" / "right (E)", "Back to the whole island".
- Loading: "Loading the island…" (was "…the block…").
- Keyboard legend:
  - Drag — Turn the island (right-drag moves it)
  - Wheel / + − — Zoom
  - Q / E — Turn by a quarter
  - W A S D / arrows — Walk (switches to Explore)
  - Shift — Run
  - Tab / Enter — Visit each stop, open it
  - Esc — Close the panel
- Panel: the location's name with its number ("2 · UQ corner"); the stop navigation is labelled
  "Other stops".

**Open:**

1. **Explore is still v1's follow camera** (in perspective). First person is Phase 3.
2. **On a phone the island is small in portrait** (the home view fits its width). Labels are number
   badges there. Worth a look on a real device.
3. **Labels can sit under the HUD** at the screen's top edge when zoomed in. Cosmetic.
4. **Housekeeping:** `.next/types/` had byte-identical `… 2.ts` / `… 3.ts` copies (the same
   sync-conflict pattern as the untracked `… 2.jpg` files in the repo) that broke `tsc`. They were
   generated files and were deleted. If the folder is synced (iCloud Desktop), they may come back.
5. Carried over from Phase 1: the link-preview image, no real phone yet, moving things without
   shadows.

### Phase 3: Explore in first person (26 Nov 2026) — approved the same day, copy included

**Two views over one controller** (decision D1). Both share one yaw and pitch, and V switches between
them:

- **First person:** the eye is at 1.6 m on Steven's position, with a 70° FOV and a crosshair. His body
  isn't drawn (he still walks and collides).
- **Third person:** a chase camera ~5.5 m behind and above him (58° FOV). It walks the line behind him
  on the walk grid and pulls in rather than back through a wall. The occlusion fade now sizes its window
  to the camera's distance (~0.8 m up close, 2.4 m from far off).

**The camera** (`scene/CameraRig.tsx`):

- **Flights now ease FOV too**, so Global view swoops down into his eyes and back out. Explore starts
  facing the way the overview looked; Global view comes back facing the way he looked.
  - A bug found on the way: the return flight started from the stale orbit aim, because switching mode
    sets both props in one render. Fixed by starting flights from the mode the last frame was drawn in.
- **At eye level** the near plane drops to 0.15 m (walls are close) and a light fog fades in (70–260 m).
  The fog always exists and only its distances move, so it costs no shader recompile.
- **The skyline stays on in Explore**: it's ahead across the water, and toggling it would re-bake the
  shadows.
- **Unexplored zones grey out less at eye level** (`uDimAmount` 0.35 rather than 0.7), which settles
  Phase 1's open point 6.

**Hands** (`ui.tsx` `ExploreControls`, listeners on the scene's wrapper, so taps and clicks still reach
the canvas):

- **Keyboard:** WASD and ↑↓ walk, ← → turn, Shift runs, E opens what he's facing, V swaps the view.
- **Mouse:** drag to look. **L** locks the pointer for mouse-look; while it's locked, a click opens
  what he's facing and Escape frees it. Opening a panel frees it too, so its links work.
- **Touch:** a joystick wherever the left thumb lands (analog: a gentle push walks slower, the edge
  runs) and drag-to-look on the right. Tap a place to walk there, as before.
- The d-pad is gone; the joystick replaces it. `input.ts` gained an analog stick.

**Opening things** (`scene/Proximity.tsx`):

- **The target:** the object he's next to and facing (within ~4 m; a ~55° cone in first person, roughly
  ahead in third).
- **The prompt:** "E · Open …" with a keyboard, a button on touch.
- **The panel** is the same `LocationPanel` as Global view, scrolled to that card.
- **In Explore, opening a card doesn't walk him anywhere** (the visitor is driving); in Global view he
  still walks over.

**The HUD:**

- **Under the mode switcher:** First person / Third person.
- **The Explore hint:** "WASD to walk · drag to look (L locks the mouse) · E opens what you face" with
  a mouse, "Left thumb walks · drag to look · tap a place to walk there" on touch.
- **The keyboard legend** has its own list in Explore. Q/E turn only in Global view, because E opens
  things in Explore.

**A development hook, `?debug`,** like `?nav` and `?at`: it exposes Steven's position, the walk grid,
its pathfinder and the look controls to test scripts.

**Checked** (headless, development and production; `tsc`, `eslint` and `next build` are clean):

- **Every location can be walked to:** the walk grid's own pathfinder reaches all 18 objects' stand
  points from the start.
- **Walls block:** walking north into the ferry-landing buildings for 4.5 s stops at the facade
  (z −13.5). The camera doesn't clip.
- **Water blocks:** walking north off the bank for 4 s stops at z −22.49, inside the shore.
- **Eye level at every stop:** standing at each of 15 stops and facing it, the prompt offers the right
  card and nothing clips.
  - StarLens stays shuttered, Finance Forms frosted and padlocked, and the lit doors glow.
  - E opens the location's panel.
- **Modes:** V switches view. Global view → Explore → Global view keeps the **same canvas element**
  (no reload), and the selection is kept.
- **Touch** (iPhone 13 viewport, touch pointer events): a left-thumb push walks him ~6.6 m in 2 s (a
  run), he stops on release, and a right-side drag turns the view.
- **No regressions:** Phase 2's run passes unchanged (panels, next, modes, reset, tour). No console
  errors anywhere.

**Measured** (production build):

| | Phase 2 | Phase 3 |
| --- | --- | --- |
| `/`, `/projects`, `/about` script | 192.3 / 199.3 / 192.3 kB | unchanged |
| Scene chunk | 317.3 kB | **319.6 kB** (+2.3 kB) → ~30 kB headroom |
| Draw calls, Global view | 78 | 78 |
| Console | `THREE.Clock` only | the same |

**Acceptance (§8, Phase 3):** walk to every location ✓ · walls and water block ✓ · the same panels as
Global view ✓ · switching modes doesn't reload the scene ✓.

**New UI copy for Steven's approval:**

- "First person" / "Third person", with "Explore view" as the group's accessible name.
- The two Explore hints above.
- The prompt "Open …", plus the E key cap with a keyboard.
- "Esc frees the mouse".
- The Explore keyboard legend:
  - W A S D / ↑ ↓ — Walk
  - Drag / ← → — Look around
  - L — Lock the mouse to look (Esc frees it)
  - Shift — Run
  - E — Open what you're facing
  - V — First or third person
  - Esc — Close the panel

**Open:**

1. **No real device yet.** Joystick feel, look sensitivity (0.0035 rad/px mouse, 0.006 touch) and
   pointer lock in Safari need a real phone and a real Mac.
2. **Close up, some kit facades are plain** (the E.SUN wall). Phase 4's small details can help where
   Explore walks.
3. **Paths may shimmer** where they meet the grass far off at eye level (1.2 cm apart at a 0.15 m
   near plane). The fog mostly hides it. Lift them to ~3 cm if a device shows it.
4. Carried over: the link-preview image; moving things without shadows (Phase 4).

### Phase 4: polish (26 Nov 2026) — approved the same day, copy included

Chosen by what earns its place (§8: "do not add features just because they look impressive"):

- **Day and night** (one of Steven's own ideas). A sun/moon button, top right, eases the lights over
  ~1.2 s (at once under reduced motion):
  - **Light and sky:** moonlight from the same direction, so the baked shadows still fit and nothing
    re-bakes. A night sky crossfades in behind the canvas.
  - **Fog and skyline:** the fog turns blue, and the skyline's haze darkens.
  - **What glows:** the lamps (lit doors and windows), the screens and Club Velvet's sign keep their
    own glow, which is what makes night worth switching to.
  - **Defaults:** day, always in the poster. Not remembered between visits.
- **The career-journey line** (`scene/JourneyLine.tsx`; Steven's "route from Taipei to Brisbane").
  - **What:** during the quick tour, a gold dashed trail draws itself from Taipei's shore across the
    water to the ferry terminal, then on to each stop as the tour reaches it.
  - **Routing:** by the walk grid's own pathfinder, so it follows walkable ground and never cuts
    through a building.
  - **Visibility:** it shows only during the tour, fades out when the tour ends, and is hidden (no draw
    call) the rest of the time. Under reduced motion it jumps stop to stop and the dashes stand still.
- **Pedestrians** (`scene/Pedestrians.tsx`): ten people stroll the footpaths there and back, keeping to
  one side so two can pass, with a slight step bob.
  - Scenery only: no card, no count. They stand still under reduced motion.
  - Three instanced draw calls.
- **Moving contact shadows:** soft shadows under the pedestrians and under every bus car (sized from
  each car's bounds). This closes the "moving things have no shadow" item. Steven already had one.
- **Water:** a soft moving sparkle on open water, away from the shore.
- **Footpaths** lifted from 1.2 to 3 cm (`PATH_Y`), against the far shimmer at eye level (Phase 3,
  open point 3).

**Deliberately not done:**

- **Sound.** There is no audio, and WORLD.md §10 rules out a mute toggle that does nothing. Adding
  sound means sourcing licensed audio; Steven's call.
- **More hidden "discoveries"** (e.g. Skyveil → Veilcore). The stops they'd lead to are already
  clickable, so they'd add clutter without adding information (the plan allows discoveries only if they
  open existing cards). The racquet easter egg stays.
- **Extra wind.** Trees and bushes already sway through the world shader.

**Checked** (`tsc`, `eslint` and `next build` are clean):

- **Day, night and back** in Global view and in first person; night readable, lamps glowing.
- **The tour:** the line drew to stops 1, 4 and 11, following the paths (from UQ across the road to
  Formosa's door).
- **No regressions:**
  - Phase 2's run is unchanged.
  - **The full tour:** all 12 locations through the panel, 17 links with every internal one returning
    200, and the tour end to end in 72 s, ending on the exit board at 11 of 11.
- **No console errors**, development or production (night + tour in production too).

**Measured** (production build):

| | Phase 3 | Phase 4 |
| --- | --- | --- |
| `/`, `/projects`, `/about` script | 192.3 / 199.3 / 192.3 kB | unchanged |
| Scene chunk | 319.6 kB | **322.8 kB** (+3.1 kB) → ~27 kB headroom |
| Draw calls, Global view | 78 | **91**: pedestrians (3), one shadow per bus car, the rest. Within §7's ≤ 100 desktop budget, no longer under v1's 80. |
| Triangles | 59.4k | 61.3k |

**New UI copy for Steven's approval:** "Switch to night" / "Switch to day" (the button's label and
tooltip).

**Open (for Phase 5):**

1. **Draw calls 91:** batching the bus shadows into one instanced mesh would win back ~7.
2. **Night's brightness is a judgement call.** It's moody and still readable; tune `LOOK.night` by eye.
3. **Pedestrians walk through Steven** (no collision). It's rarely noticeable from above, and odd only
   in first person if you walk into one.
4. **Carried over:** the link-preview image (`opengraph-image.tsx`) still shows the v1 look; no real
   device yet.

### Phase 5: optimisation and release prep (26 Nov 2026) — done; live the same day

**Changed:**

- **Bus shadows** are one instanced mesh, updated from the cars' own matrices (`Transit.tsx`). The
  default view went from **91 to 82** draw calls.
- **The link-preview image** (`world/og-background.jpg`) was re-cut from the current poster, so a shared
  `/world` link shows the island. The card's copy is unchanged.

**Checked:**

| Check | Result |
| --- | --- |
| No WebGL (Chrome with WebGL disabled) | no canvas; the list appears with every stop |
| CPU throttled 4× (a mid-range phone's main thread, roughly) | **60 fps, 95th-percentile frame 16.7 ms** in Global view, during the tour, and walking in Explore. The GPU isn't throttled, so this proves the main thread only. |
| Viewports 1440 × 900, 1024 × 768, 768 × 1024, 390 × 844, 844 × 390 (touch for the last three) | all render; the panel opens (right-hand from `sm` up, a bottom sheet below); no errors |
| `npm run build` | passes |
| `tsc` | clean |
| `npm run lint` | **0 problems in the repo.** It reports 15,814 only because ESLint walks `.claude/worktrees/`, two old Claude Code worktrees (`feat/world-og`, `claude/nifty-hertz-02f89c`) with their own build output. Fix: add `".claude/**"` to `globalIgnores` in `eslint.config.mjs`, with Steven's OK. |
| `npm run check:links` | all 8 external project links alive |

**Measured, final** (production build):

| | v1 (baseline, 26 Nov) | 2.0 |
| --- | --- | --- |
| `/`, `/projects`, `/about` script | 192.3 / 199.2 / 192.3 kB | unchanged |
| `/world` before any click | poster only | poster only (unchanged) |
| Scene chunk | 303.3 kB | 322.9 kB (+19.6 kB) → ~27 kB under the 350 kB budget |
| GLBs | 403 kB over the wire | unchanged (everything new is procedural) |
| Draw calls, default view | 45 follow / 105 whole block | **82**, whole island (the default) |
| Triangles | 38.6k | 61.3k |

**Not possible here, and needed before calling it done on devices:**

- **Safari, iOS Safari, Android Chrome.** Only Chromium is available. Playwright's WebKit build
  (~70 MB) could be downloaded as a closer check, but it isn't real Safari either.
- **Things to try on real devices:**
  - pointer lock and touch look in Safari;
  - joystick feel and look sensitivity;
  - frame rate on a mid-range Android GPU;
  - the portrait phone's home view (the island is small);
  - VoiceOver through the list.

**For Steven to decide** (nothing below has been changed):

1. **Commit and deploy.** Nothing is committed. Commits are authored as stevensu04 only, with no AI
   co-author.
2. **The case study (`content/projects/world.md`) is out of date.** It's published copy, so it's left
   unedited. Proposed wording:
   - *summary:* "A small 3D world on this site — a floating island in Brisbane where each building is a
     stop in my career. See it whole from above or walk it in first person; built to stay fast, honest
     and accessible on a phone."
   - *Architecture:* "Next.js 16 · R3F · Kenney CC0 kit batched at load · baked shadows · one shared
     GLSL patch · DOM panels".
   - *solution, first line:* "One small island, seen whole from above or walked at eye level."
   - *"instancing so the whole block draws in 45 calls"* → "static batching so the whole island draws in
     about 80 calls".
   - *"the concept is a wireframe on a blueprint table"* is stale since BrisPulse became a building
     (26 Nov, before 2.0). Drop the clause.
   - Mention day and night, and the tour's journey line, only if wanted.
3. **The ESLint ignore line** above.
4. **Sound** (Phase 4; done on 23 Dec 2026 without licensed audio, §15): only if he wants to source licensed audio. If so, it gets a mute toggle, off
   by default.
5. **The sync-conflict copies.** The repo sits in an iCloud-synced Desktop, which keeps creating
   `… 2.ts` copies in `.next/types/` (they break `tsc`; deleted twice, safe to delete again) and the
   untracked `… 2.jpg` / `build-cv 2.py` files in git status. Moving the repo out of the synced folder
   would stop it.

### Release (26 Nov 2026)

- **Committed** as `1b93f7d` on `feat/world-2`, authored as stevensu04 with no AI co-author. Vercel's
  preview built (it sits behind Vercel's login).
- **Fast-forwarded to `main` on Steven's OK and deployed.**
- **Production smoke test** at stevensu-resume.vercel.app/world:
  - *Enter the world* loads the island with its labels.
  - The Shopfront panel opens; Explore and night work.
  - The link-preview image returns 200.
  - No console errors.
  - `/`, `/projects`, `/about`, the World case study and the CV return 200.
- **Follow-ups, the same day, with Steven's approval:**
  - the case study's wording updated to the Phase 5 proposal (without the optional day/night line);
  - `.claude/**` added to ESLint's ignores (`npm run lint` is clean);
  - these status lines.
- **Still open:** real-device checks (Safari, iOS, Android); the optional items in Phase 5's list
  (sound, night tuning, the iCloud-synced folder).


---

## 13. The Gallery you can walk into (proposal, 18 Dec 2026)

**Status:** proposal, nothing built yet. **Steven approved G1–G3 as recommended on 18 Dec 2026**:
the Gallery opens from the start, stays off the tour, and holds the seven photos and the three
project films. The spike (phase 1) waits for his go-ahead.

### Why one building, not eleven

On 18 Dec 2026 Steven asked whether the middle building should stay the photo-and-film gallery,
or whether every building should get an interior that Steven's avatar can walk into. The
recommendation was to make **one building walk-in first, the Gallery, and keep the click panels
everywhere**. Steven took it the same day.

- Most visitors (recruiters, many on phones) stay in Global view and click. An interior only
  serves Explore.
- Most stops are a paragraph and a link. A room around that text adds space, not information.
  Photos and films are the one thing worth walking among.
- Every interior costs modelling, walk-grid work, a door, lighting and a chase camera in a small
  room. Doing it eleven times is out of proportion. The Gallery proves each part once. One or two
  more interiors (Club Velvet, the control centre) can follow if it earns its place.

### What exists

- **The building:** `gallery()` in `Landmarks.tsx`. It is a closed white box, 12 × 7.6 × 6.2 m at
  (0, 23.5), with a plinth, an opaque dark glass front with mullions, a canopy, two banners and
  three sawtooth skylights. The sculpture stands at (−4.6, 29.1) and the lamp at (4.6, 29.4).
- **The walk grid:** one solid rect over the whole footprint (`placements.ts`).
- **The content:** `GALLERY_PHOTOS` in `src/lib/world.ts` has seven slots. Every `src` is null, and
  five have draft captions.
  - `GALLERY_READY` is false, so the building is only scenery: no card, no tap target, no tour stop.
  - The panel's gallery card already draws a photo grid.
- **Films already in the repo:** Club Velvet (4.7 MB), Formosa Bauhaus (4.4 MB) and Eco Router
  (11 MB), in `public/projects/*/film.mp4`. Each plays on its own case study.
- **The budget, measured on the dev server on 18 Dec 2026 (default view):** **99 draw calls** against
  §7's desktop budget of ≤ 100, and 82k triangles. The buildings added since release used up the
  headroom, so the interior has to be nearly free in draw calls.

### The proposal

**Where:** in place, inside the existing shell. D3 still holds: one world, one camera, nothing
remounts. There is no separate interior scene and no loading screen.

**The shell:**

- **The glass front** becomes real glazing, with a 2 m door opening in the middle bay. The walk grid
  grows blocked cells by 0.5 m for his body, so the gap must be wider than 1.5 m.
- **The walls:** the one solid rect becomes four wall rects with that gap.
- **The roof stays**, so Global view looks the same from above.
- **Through the glass:** the lit room shows from outside at eye level. At night it glows through the
  glass, using the world shader's self-lit path that the lamps use.

**The room** (about 11.5 × 7.1 m inside; revised in the spike, see below):

| Where | What |
| --- | --- |
| Back wall, facing the door | The headshot ("This is me. Hello.") in the middle, the first thing you see, between two photos |
| West wall | Two photos |
| Inside each front pier, either side of the glazing | One photo |
| East wall | The films' screen, about 3.2 × 1.8 m, with the bench facing it |

Each frame has a plaque under it with its caption. The plaques are part of the atlas texture, not
DOM text placed in 3D. The DOM panel stays the accessible copy.

**Interaction:**

- **Global view:** unchanged. Clicking the Gallery opens its panel, and its card becomes "photos and
  films".
- **Explore:** walk in through the door.
  - E facing a frame opens the panel at that photo.
  - E facing the screen opens the panel with that film in a real `<video controls>`, which starts
    muted.
  - The 3D screen only cycles each film's poster frame, never a video texture, so no film downloads
    until someone asks for one.
- **Third person:** the chase camera already pulls in rather than go through a wall (`explorePose`
  walks the line behind him on the walk grid). The spike checks this in a 7 m room. If the camera
  fights the walls, walking in switches to first person and walking out switches back.
- **Proximity:** each frame and the screen are objects in `objects.ts`, so the usual 4 m reach and
  55° cone apply.

**Media:**

- **Photos:** one atlas texture holds the seven photos, the seven plaques and one poster frame per
  film. It is 2048 × 2048 WebP (an estimated 300–500 kB), built by a script from originals Steven
  supplies. Every frame is then one draw call in all.
- **Loading:** the atlas loads only when Explore comes within about 25 m of the Gallery or its panel
  opens. It never loads for the poster or the first paint.
- **The panel's data:** `GALLERY_PHOTOS` becomes `GALLERY_MEDIA`, with `kind: "photo" | "film"`.
  Films point at the existing files and link to their case studies.

**The budget:**

| Part | Draw calls |
| --- | --- |
| Walls, frames, bench and plaque backs, merged into the Landmarks static mesh | +0 |
| The atlas plane | +1 |
| The night glow, on the same mesh | +0 |

- **To stay ≤ 100 in the default view**, a few draw calls have to be won back first. The bus
  shadows are already one instanced mesh (Phase 5), so that saving is spent. The spike counts draw
  calls per mesh and merges where it's cheap. A candidate: each bus car is still its own mesh
  (`Transit.tsx`).
- **Other costs:** about +2k triangles and +3–6 kB of JS.

### Phases

Each phase ends with a report and Steven's approval.

1. **Spike · 4–6 h.**
   - Count draw calls per mesh and win back a few, to leave room under the budget.
   - Build the shell: the door, the walls on the walk grid, grey placeholder frames.
   - Check:
     - walking in and out, in first and third person;
     - the room's light by day and night;
     - the view through the glass;
     - Global view from above, unchanged.
   - Report with screenshots and the draw-call count.
2. **Media · 6–8 h.**
   - The atlas script, the frames and plaques, and an object for each so E works.
   - The panel's `GALLERY_MEDIA`, with the film player.
   - Lazy loading.
   - It works locally with placeholder photos. It ships only once the real ones exist: "finished, or
     not shipped" still applies.
3. **Polish and release · 3–5 h.**
   - The night glow and the bench.
   - Reduced motion: poster frames stay still and don't cycle.
   - Measure, re-render the poster, update the docs and add a line to the case study.

### Decisions (approved as recommended, 18 Dec 2026)

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| **G1** | When does the Gallery open? | (a) from the start · (b) as today: the door opens once every stop is explored or the tour ends | **(a).** WORLD.md §0 says photos are the reward, never the gate. The 7-of-7 unlock was set when there were 7 stops. With 11, few recruiters would ever see the photos. The explorer counter still marks the visit complete. |
| **G2** | Is it a tour stop? | (a) no: it has a label and a click in Global view, and Explore walks in · (b) a stop between 11 and the exit | **(a).** As a stop it would bring back the long flight out of the corner that was just removed (11 → the middle → back to the exit). The exit card can point to the Gallery instead. |
| **G3** | What goes in? | (a) the 7 photos and the 3 project films · (b) photos only · (c) personal videos too | **(a).** The films are finished and already public. Personal videos can be added later as more `film` entries. |

### What Steven supplies

- **Photos:** originals for the seven slots (five named; two still open), at least 1600 px on the
  long side.
- **Captions:** the final wording for each.
- **Consent:** for the group photos (the track team, the committee), the OK of the people in them.
  The site is public and shown to recruiters.

### Spike (18 Dec 2026)

Built and checked on the dev server. Nothing is committed yet, and production is unchanged until the
photos exist.

**Changed:**

- **The queue at Club Velvet is one mesh** (`ClubVelvet.tsx`). The five queuers are merged, and each
  frame moves only the x of each one's own vertices, about 900 in all, and only while the queue
  moves. The motion is unchanged: each creeps at its own speed, freezes, and goes back to the start.
  This saves 4 draw calls.
- **`src/app/world/gallery.ts`** holds the Gallery as data: the shell, the 3 m door, the room, where
  the frames hang, the bench, and the walk grid's solids. `placements.ts` takes the solids from it.
- **`scene/Gallery.tsx`** builds the shell, shut or open, and the room:
  - **The shell** merges into Landmarks.tsx's static mesh as before. The shut shell is the old
    geometry, unchanged.
  - **The room** is one unlit mesh, its light baked into the vertex colours by which way each face
    looks.
  - **The glass** is one transparent mesh drawn in a single pass (`forceSinglePass`; a transparent
    double-sided material otherwise costs two draw calls).
- **`GALLERY_OPEN`** is `GALLERY_READY`, or `/world?gallery` in development only. Production keeps the
  shut shell until the photos exist.
- **The `?debug` hook** also exposes R3F's state as `window.__r3f`, in development only, for
  per-mesh draw-call counts.

**The layout changed from the proposal.** A free-standing headshot panel facing the door would show
its back to anyone walking in, or stand between them and the screen. So the headshot hangs in the
middle of the back wall instead: the first thing you see inside, and visible through the doorway
from the street. The screen moved to the east wall, with the bench facing it.

**Measured** (dev server, default view):

| | Before | Gallery shut (production) | Gallery open |
| --- | --- | --- | --- |
| Draw calls | 99 | **95** | **97** |
| Triangles | 82k | 82k | 82k |
| Frame rate (headless) | 60 | 60 | 60 |

Phase 2's atlas adds one draw call, which makes 98, within §7's desktop budget of 100.

**Checked** (headless Chrome, screenshots in the spike report):

- **Walking in:** tap-to-move walks him in through the doorway and out again. The pathfinder goes
  straight through the door.
- **The walk grid:** `canStandAt` is true in the doorway and in the room, and false in the back,
  west and east walls, the front piers, the glazing and the bench.
- **First person:** each wall reads as a gallery, with frames, plaques, the screen and the bench.
  Looking out, you see the street through the glass and the doorway.
- **Third person:** the chase camera stays inside the room and keeps him and the frames in view. No
  switch to first person is needed.
- **Night:** the room stays lit, and from the street and from Global view it glows through the
  glass.
- **Global view:** from above it looks as it did; the roof hides the room.
- **Page errors:** none.

**Open:**

1. **Steven is lit by the scene; the room isn't.** Inside, he stands in the roof's shadow, a little
   darker than the room by day and clearly darker at night. A fix for phase 3: brighten the avatar
   while he is inside, with no new light, so nothing recompiles.
2. **Not checked:** real devices and the low quality tier.
3. **Little draw-call headroom is left.** If more is needed later, the next win is an atlas for the
   textured signs (about 30 single-texture planes, one draw call each).

### Phase 2: media (18 Dec 2026)

Built and checked on the dev server, with seven stand-in photos (project screenshots) set for the
test and removed after. Nothing is committed yet, and production is unchanged until the real photos
exist.

**Changed:**

- **The data** (`src/lib/world.ts`):
  - `GALLERY_CARD` is the Gallery's card, with new copy for Steven's approval: "Photos from outside
    the CV, and the films of three projects."
  - `GALLERY_PHOTOS` keeps the seven slots, in the frames' order.
  - `galleryFilms()` resolves the three films (Club Velvet, Formosa Bauhaus, Eco Router) from each
    project's own `video:` front matter. The /world page calls it on the server and passes the
    films down, so a film's file and caption are written once.
- **G1, open from the start:**
  - The card no longer has a locked state.
  - The counter no longer says the Gallery opens.
  - The `galleryOpen` prop is gone.
- **G2, not a tour stop:** `TOUR` ends 11 → exit. In the panel, the Gallery comes after the exit
  ("← Exit noticeboard").
- **Posters:**
  - `public/world/gallery/club-velvet-poster.webp` is the film's opening frame, the CLUB VELVET /
    MEMBERS ONLY sign.
  - `public/world/gallery/formosa-bauhaus-poster.webp` is its closing title card.
  - Both are 960 × 540 and about 20 kB.
  - Eco Router keeps its own poster.
- **`GalleryMedia.tsx`:** the photos with their captions, then the films. Each film is a
  `<video controls preload="none">` with its caption and a link to its case study. The panel and the
  list both show it.
  - While the list is hidden (it stays in the DOM for screen readers), it leaves the posters off,
    because a browser fetches a `<video>`'s poster even when it is hidden.
- **The pictures in 3D** (`GalleryPictures` in `scene/Gallery.tsx`):
  - **One atlas**, drawn in the browser on a 2048² canvas. It holds:
    - the seven photos, cover-cropped to their frames;
    - the three posters;
    - a cream caption plaque under each photo.
  - **The same files as the panel**, so nothing downloads twice, and the captions are written once.
  - **One mesh**, unlit and not tone-mapped, so the photos keep their colours. That is one draw call.
  - **When it loads:** only when the Gallery's panel opens, or when Explore brings Steven within
    25 m of it.
  - **The screen** shows each poster for 6 s, by swapping the screen quad's UVs in place. Under
    reduced motion it shows the first one only.
- **E inside:**
  - Each frame and the screen is something Explore can face (`GALLERY_FRAME_OBJECTS`, ids
    `gallery/<frame>`), but only while Steven stands in the room. `Proximity` now takes a `within`
    rectangle, because it ignores walls.
  - The prompt reads "Open the photo" or "Play the film" (new copy, for approval).
  - E opens the Gallery's card at that photo, or at the film on the screen, which starts playing
    muted unless the visitor prefers reduced motion.
- **The label:** the Gallery's badge in Global view is a small picture icon, where the exit has an
  arrow.
- **`scripts/gallery-photos.mjs`:** Steven's originals (1.* to 7.*) become
  `public/world/gallery/photo-N.webp`:
  - turned upright from their EXIF orientation;
  - metadata (GPS included) stripped;
  - 1600 px on the long side.

**Checked** (headless Chrome, with the stand-in photos):

- **First load:** opening /world, and entering the scene, requests no Gallery or project images or
  films.
- **Global view:**
  - The Gallery's label shows.
  - Its panel lists 7 photos and 3 films, and offers "← Exit noticeboard".
  - Opening it loads the photos.
- **Inside, facing the back wall:**
  - The photos are on the walls, cropped to their frames, with their plaques.
  - The prompt reads "Open the photo".
  - E opens the card with the headshot marked.
- **Facing the screen:**
  - The prompt reads "Play the film".
  - E opens the card at the film the screen showed (Eco Router at that moment), playing and muted.
  - The screen moved on to the next poster.
- **From outside the west wall,** facing a photo that hangs just inside it, nothing is offered.
- **The list:** 7 photos and 3 films.
- **Production as it is** (no photos): the Gallery is shut and has no label.
- **`/world?gallery` (development):** the room shows "Photo to come" placeholders with their plaques.
- **Draw calls, default view:** 97 before the pictures load and 98 after, within §7's budget of 100.
  Compared with this morning, the queue is 1 mesh instead of 5, and the room, the glass and the
  pictures add one each.
- **Errors:** no page errors; tsc and lint are clean.

**Open, for phase 3:**

1. **Steven darker than the room** (from the spike): brighten him while he is inside.
2. **The copy:** the card's body and the two prompts await Steven's approval.
3. **Optional:** the exit card could point to the Gallery, since it is off the tour (G2).
4. **Release:** a production build, the poster re-render, the case study line and real devices.
   The Gallery ships only with the real photos.

### Phase 3: polish and release prep (18 Dec 2026)

**Changed:**

- **Steven indoors** (`Avatar.tsx`). He takes the scene's light, so in the unlit room he stood in
  the roof's shadow, darker than the walls, and clearly darker at night. His material now carries
  his own texture as an emissive map, set from the start at no strength. While he stands in an
  indoor room (`GALLERY_INDOORS` in `gallery.ts`) it eases up to 0.45, and at the door it eases
  back. Only a uniform changes, so nothing recompiles. He now reads like the room by day and keeps
  his colours at night.
- **The poster, the World project image and the link preview** were re-rendered. They still showed
  the exit board in its old corner, and the beach before it darkened at night.
- **`scripts/world-poster.mjs`** makes all three in one command. Since 2.0 the sky is a CSS gradient
  behind a transparent canvas, so it screenshots the canvas's area, with Next's dev badge hidden.
  It matches a manual render to 0.003% of pixels.

**Checked:**

- **Phone** (iPhone 13 size, touch):
  - the Gallery's picture badge shows among the numbered labels;
  - its panel is a bottom sheet with the photos and films;
  - in Explore, facing the screen offers a "Play the film" button.
- **Earlier fixes still hold:** the quick-turn checks (10/10) and the Shift checks (4/4).
- **Production build:** it passes, and /world is still static.
- **Measured on the production build** (headless Chrome, default view, gzip as served):

| | main (7ebb122) | This branch |
| --- | --- | --- |
| /world JS before a button is pressed | 193.6 kB | 195.2 kB (+1.6, the list's Gallery media) |
| /world JS with the scene | 533.9 kB | 538.8 kB (+4.9) |
| Draw calls (Gallery shut) | 99 | 95 |
| Draw calls (Gallery open, pictures loaded) | — | 98 |
| Triangles | 82k | 82k |
| Frame rate | 60 | 60 |

- **The case study is out of date.** "The whole island draws in about 80 calls" stopped being true
  as buildings were added after release: main draws 99. Its copy is Steven's, so it is left as it
  is; suggested fix: "in under 100 calls".

### When the photos arrive: the Gallery's release

1. **Photos:**
   - Export any HEIC as JPEG.
   - Name the seven 1.* to 7.* in `GALLERY_PHOTOS` order. 1 is the headshot, in the middle of the
     back wall.
   - Get the OK of the people in the group photos.
2. **Make the files:** `node scripts/gallery-photos.mjs <folder>`. Then set each `src` in
   `GALLERY_PHOTOS`, and finish each caption and `alt`. With all seven set, `GALLERY_READY` is true:
   the Gallery opens everywhere, and its card joins the page's and the list's.
3. **Copy for Steven's approval:**
   - the card's body: "Photos from outside the CV, and the films of three projects."
   - the prompts: "Open the photo" and "Play the film."
   - optionally, an exit card line pointing to the Gallery (it is off the tour).
4. **Look at it** in `npm run dev`:
   - walk in, open a photo, play a film, by day and at night;
   - Global view's label and panel;
   - the list.
5. **Re-render the poster** (`scripts/world-poster.mjs`): the open glass front shows from above.
6. **The case study:** suggested addition to `solution`, for Steven's approval: "One building you can
   walk into: a small gallery, its photos and three project films on the walls, drawn into a single
   texture in the browser, so the room adds three draw calls and loads nothing until you come near."
7. **Build, measure, ship:**
   - `npm run build`;
   - `scripts/world-measure.mjs` against `next start`;
   - commit, merge to main, push.
8. **On a real phone** (Safari, iOS):
   - enter;
   - walk in with the joystick;
   - tap "Play the film".

---

## 14. A second island, an airport, and Taipei on the west (proposal, 22 Dec 2026)

**Status: live since 22 Dec 2026** at stevensu-resume.vercel.app/world. All six decisions and phases 0–7 were approved
(Phase 5 was built early), and so were the words. Steven tried it, then gave the word: `feat/airport` was merged into `main`
as f020640. Checked on the live site in headless Chrome: the main pages, the 3D world on a desktop and a phone-sized
window, Explore, and the tour's first six stops, with no errors. The Gallery went out with it, still shut until its photos exist.
The first drawings are a massing model at true positions; the ones named *spike*, *land* and *built* are the real scene.

![Overview, default camera](docs/world-airport/overview.webp)
![Plan, to scale](docs/world-airport/plan.webp)

### What Steven asked for (22 Dec 2026)

- A new floating island at the **lower left** of the default view, past today's South Bank.
- The **Story Bridge** moved there to join the two islands, with the **river and the ferry under it**.
- **Buses** that cross the bridge on a closed loop.
- A **small airport** with flights to Taipei, and the ground work seen in his recording: bags off and
  on, passengers off and on, a tug pulling the plane to the runway.
- The **Wheel, South Bank and the BRISBANE letters** on the new island.
- **Taipei** moved from the upper right to the upper left, with **E.SUN and StarLens** (Star Trade) on it.
- **The Star** rebuilt to look like the real one: two towers and a lower half-ellipse between them.
- His question: does Taipei have to grow too, to hold a runway?

### Short answers

1. **Does Taipei have to grow? Yes, but deeper, not longer.** The islet is 98 m long, enough for a
   runway, but only 9.5 m deep, and the skyline fills that. It needs **41 m** for the runway, the
   skyline and the two buildings. No terminal or stand is needed.
2. **Can the bus loop close over one bridge? Yes, with little new code.** `makeRoute` in `Transit.tsx`
   already accepts any closed right-angled path. Run unedited on ten waypoints instead of four, it
   gives a smooth 425 m loop (290 m today).
3. **Can the ferry pass under the bridge? Yes, if the water drops.** At today's water level the ferry
   cuts through the deck. There is no room for ramps between the street and the shore, so the deck
   stays at road level and the water goes down 7 m.
4. **What else should move or be added?** Add a terminal, a control tower, a vehicle yard and two bus
   shelters. Stops 2–11 stay where they are.

### One rule this changes

`WORLD.md` §3 says **"Taipei is past tense only … Nothing anywhere suggests going back"** (the reason is
in `PLAN.md` §1), and calls Taipei a backdrop that nobody can walk on. This plan makes Taipei stop 1 and
puts a plane between the two cities.

**Decided (A1, 22 Dec 2026):** keep the past tense and drop only "backdrop". `WORLD.md` changes
in Phase 1. Taipei becomes the place the story starts:

- The flight visitors notice is the long one, **Taipei to Brisbane**. The other leg is a short hop.
- Signs read *Welcome to Brisbane* (until 22 Dec 2026, *Arrivals · Taipei*, which read like arriving in Taipei). There is no departures board.
- In Explore, the way there is labelled as a look back: *Taipei · 2022–2024*.

### The layout

Metres; +x is east, +z is south. From the default camera, west is the upper left of the screen and
south is the lower left.

| | Today | Proposed |
| --- | --- | --- |
| Brisbane | 101 × 106.5 m | **101 × 85.5 m**: the South Bank strip goes, back to its size before 27 Nov |
| New island | — | **101 × 64 m**, south of Brisbane, z 87…151 |
| Brisbane River | 20 m, along the north edge | **25.5 m, between the two islands**, z 61.5…87 |
| Taipei | 98 × 9.5 m, to the north | **41 × 98 m, to the west**, x −111…−70, floating on its own |
| Story Bridge | x 41, deck 6.5 m up, 3.2 m wide | **x −4, deck at road level**, two lanes, 25.5 m shore to shore |
| Water level | −0.35 m | **−7 m** |

- **Brisbane and the new island share one block of water.** The river has to run unbroken under the
  bridge, as it does between Brisbane and Taipei today. Taipei floats apart.
- **The bridge lands on the night street at x −4**, on today's pedestrian crossing, between Club Velvet
  and Seoul Garden. The crossing becomes part of the junction.
- **South Bank keeps its real position**, on the river facing the city. The beach is turned a quarter to
  fit. The letters stand between the beach and the runway, facing the camera.
- **The apron is the nearest thing to the default camera**, so the ground work is easy to see and nothing
  stands in front of it.
- **E.SUN and StarLens** stand side by side at Taipei's south end and still face south, so their models
  and signs don't change.
- **No runway numbers.** Runways are numbered by compass direction. Brisbane's real ones run north–south
  [8] and Songshan's east–west [7], the opposite of this layout.

### The river, the bridge and the ferry

![The bridge, the ferry and the terminal](docs/world-airport/bridge.webp)

- **Why 7 m:** the ferry's wheelhouse is 5.1 m above the water and its mast 6.7 m. With water at −7 m and
  the mast shortened by 0.8 m, it clears the deck by 0.3 m. The piers leave a 16.3 m gap for a 6 m boat.
- **Both shores become cliffs**, which suits the place. The real bridge's north end is anchored in a
  schist cliff [6].
- **The ferry terminal goes to the foot of Brisbane's cliff, beside the bridge.** The real Howard Smith
  Wharves terminal is in the same spot, under the Story Bridge and below the cliffs [15]. That bank also
  faces the camera; the opposite one is hidden by its own edge.
- **Bus and walking code stay flat**, because no road or path changes height.
- **What is lost:** the terminal's pontoon and the Riverwalk are places to stand in Explore today. The
  terminal becomes scenery, because the walk grid has one level, and the Riverwalk goes. The path over
  the bridge replaces them.
- **Paths run outside the trusses.** A bus brakes for anyone in its lane, so a path inside would hold every bus.

**The bridge's shape**, from Steven's photo (second request, 22 Dec 2026). Today's bridge and this plan's
first drawing both had straight-sided peaks.

![The bridge from the river, at the photo's angle](docs/world-airport/bridge-river.webp)

- **The top edge is one hanging curve** between the two peaks, thin and almost flat in the middle. Outside
  the peaks it runs down nearly straight to the road.
- **The lengths are in the real proportions**, at 1:15.6: 5.2 m, 18 m, 5.2 m. The real ones are 82.1 m,
  281.7 m and 82.1 m [18].
- **The height is not.** At true scale the peaks would be 3.0 m above the road, lower than the 3.2 m bus.
  They are 6.4 m, and the lowest cross-beam is 4.9 m up.
- **Silver-grey steel** in place of today's dark steel, with a grey-green girder under the road.
- **Pale concrete piers with a round arch** through them, in place of plain blocks.
- **The steel is denser**, with a post and a diagonal in each of 26 panels and cross-bracing between the
  peaks. It is one static mesh, so it adds triangles but no draw call.
- **The rainbow lamps at night stay**, and follow the new curve.
- Checked with the 18 m bus on its real path: its side stays 0.33 m from the steel at a truss's very end, and 0.5 m
  elsewhere. (*Corrected in Phase 2.* The 0.59 m given here before didn't count how far a long bus cuts inside its
  bends: it went up to 2 m through the steel. `scripts/world-bus-check.mjs` measures it now.)

### The Star

![The Star, rebuilt](docs/world-airport/star.webp)

*(Built in Phase 3, in more detail than this drawing: see* Phase 3 results*.)*

- **Three parts, as in Steven's photo:** a tall tower on the right (30 m), a shorter one on the left
  (20 m), and a 9 m half-ellipse in front, its curve facing the river. The towers keep the real ratio:
  253 m and 166 m [16]. The complex has other towers, which the photo doesn't show.
- **It goes on the lots E.SUN and StarLens leave**, about 33 × 13 m in the north-west corner. The old
  corner beside the Government tower is about half as wide.
- It is tall, but only sky is behind it from the default camera.

### The bus loop

- **Bus A** (outer lane, clockwise) turns left off the night street, crosses the bridge, goes round a loop
  past two new stops, *Airport* and *South Bank*, and turns left back into its lane.
- **Bus B** keeps today's ring. If it crossed as well, it would have to turn right across bus A, which
  needs signals or a give-way rule.
- Checked: the lanes of the two buses never come closer than 3.4 m between centrelines, the same as today.
  A lap goes from about 50 s to about 80 s, with four stops instead of two.
- `alightPoint` and the shelters assume a road running east–west. South Bank's stop is on a north–south
  leg, so both need a facing direction.

### The plane

- **A shortened 737-like jet, 22 m long with a 20 m span.** The real 737-800 is 39.5 m [9]. The world
  already shortens its buses this way. The doors stay tall enough for the people.
- **Hand-made**, like the CityCat and the Metro. The CC0 search found no airport vehicle set; the ones
  that exist are paid. No airline name or livery (`WORLD.md` §4 rule 4).
- **Parked nose to the south-east.** The default camera then sees what the recording shows: bags and fuel
  on the left, stairs and passengers on the right, the tug in front.
- **The tug pulls the plane forward, on to the runway**, as Steven described. The recording shows a
  pushback, because real stands usually face the terminal. Real tugs do also tow planes out to the
  runway [17]. Here pulling saves space: the plane ends up lined up, with no turn at the runway's end.

![The stand from the default direction](docs/world-airport/apron.webp)

**The circuit** is one-way, so the plane never has to turn round in Taipei:

| Leg | Path | Length | Time |
| --- | --- | --- | --- |
| Brisbane → Taipei | Off to the west, one full right-hand circle round the Wheel, right turn, land northward | 408 m, 26 m high | 19 s |
| Taipei → Brisbane | Off to the north, left round behind Taipei 101, land eastward | 335 m, 26 m high | 15 s (13 s before Phase 6) |

The first version flew straight across, 131 m in 6 s. Steven found that too short (22 Dec 2026), so it now
climbs once round South Bank's Wheel before it turns in to land. It stays in view from the default camera, on
a phone too.

Checked against everything in the drawings:

- Take-off roll 52 m, landing roll 36 m. The steepest climb is 20°.
- The nearest a wing comes to a solid thing is 2.0 m (StarLens, on Taipei's runway). At the airport it is
  1.8 m from the edge of the bus road and 7 m from the terminal.
- It passes 19 m from Taipei 101.

### The turnaround, timed from the recording

The recording is a LinkedIn clip titled *Ryanair 737 turnaround*, with a bar chart of each job. These
times are read off its yellow bars, which the clip scores as within 1 s of the hand-timed events
13 times out of 13. The clip is already sped up, so its pace suits a miniature.

| Job | In the clip | In the world, from parking | What moves |
| --- | --- | --- | --- |
| Fuel truck | 0:08–0:57 | 0–49 s | Truck drives in, hose out, drives off |
| Passengers off | 0:10–0:23 | 2–15 s | Front and rear stairs, walking to the terminal |
| Bags | 0:10–0:33 | 2–25 s | Belt loader: bags down to the carts, then new bags up |
| Passengers on | 0:35–0:57 | 27–49 s | Terminal to both stairs |
| Tug in place | 0:58–1:18 | 50–70 s | Stairs leave, tug and towbar connect |
| Tow | 1:19–1:21 (pushback) | 78–87 s | 24 m forward on to the runway, slower than the clip |

- A published study that times turnarounds from video uses the same list of jobs [1].
- **Then** the towbar comes off, the tug drives back to the yard and the plane takes off west.
- **The whole cycle is about 150 s.** The plane is away for about 43 s of it.

**As built (22 Dec 2026, brought forward from Phase 5 at Steven's request).** It starts as the plane stops:

| Job | Seconds | What you see |
| --- | --- | --- |
| Stairs | 0–5 in, 53–60 out | Front and rear stairs drive up, the doors open |
| Passengers off | 6–23 | 12 people, down both stairs, through the gap in the fence, into the terminal |
| Fuel truck | 5–52 | Goes round the tail to the right wing; the hose is out from 17 to 42 s |
| Bags off | 15–29 | 8 bags, one at a time: hold, belt, second cart |
| Bags on | 31–45 | 8 others, from the first cart up the belt |
| Passengers on | 31–50 | Another 12, out of the terminal and up both stairs |
| Tug | 60–83 | Backs on to the nose wheel (5 s), tows for 9 s, drives home |

The cycle is 155 s (151.6 s before Phase 6). The plane is out of Brisbane for about 52 s of it.

![The plane on its stand](docs/world-airport/turnaround.webp)
![Passengers boarding](docs/world-airport/turnaround-people.webp)

### Stops, the tour and Explore

- **Still 11 stops.** Stop 1 changes from *Ferry landing* to **Taipei**, with E.SUN and StarLens. Its id
  stays `ferry`, because the content files point at it.
- **"The crossing · Taipei → Brisbane" moves to the airport**, a facility without a number, like the
  Gallery.
- **The tour starts in Taipei:** E.SUN, then the crossing at the airport, then UQ and the rest as today.
  That is 13 steps instead of 12, about 78 s. The gold line follows the flight, then the bridge.
- **One leg is too long to walk.** From the airport to UQ is about 150 m, or 24 s at the tour's pace, and
  each step lasts 6 s. Steven is set down at the next stop while the camera moves.
- **Explore needs a way to Taipei,** or stop 1 can't be reached and the counter can't finish. First, a
  choice in the location panel that sets him down there. Later, a seat on the plane, reusing `ride.ts`.
- **In Taipei he can walk only in front of the two buildings**, away from the runway.

### How to build it

- **One clock drives the airport.** Every position is a pure function of the cycle time, so nothing
  drifts, any moment can be checked with a `?air=<seconds>` link in development, and pausing is free.
  The buses react to Steven; the apron doesn't need to, because a fence keeps him off it.
- **Static things** (runways, terminal, tower, bridge, The Star) use the shared vertex-coloured material,
  so `batch.ts` folds them into the existing mesh at no extra draw call.
- **Vehicles** go in one three.js `BatchedMesh`: different shapes, one material, one draw call [10].
  - It relies on a browser extension that isn't universal [12]. Without it, three.js draws the vehicles
    one by one (read in the installed 0.187 source).
  - `worldShader.ts` handles instancing but not batching, so it needs a small addition.
  - `world-measure.mjs` doesn't count multi-draw calls yet.
- **Passengers** join the pedestrians' instanced meshes; **bags** are one more instanced mesh.
- **Reduced motion:** the plane stands at the stand with the stairs up, and nothing moves.

| File | Change |
| --- | --- |
| `zones.ts`, `objects.ts`, `placements.ts`, `src/lib/world.ts` | New bounds and positions; stop 1 is Taipei; the crossing at the airport; the tour's order |
| `scene/walk.ts`, `scene/nav.ts` | New ground, the bridge paths, a small separate area for Taipei; pontoon and Riverwalk removed |
| `scene/Island.tsx` | Three landmasses, two blocks, lower water, cliffs, shoreline foam |
| `scene/Riverside.tsx` | The bridge moves to its own file, turned to run north–south; The Star rebuilt; night reflections follow the water |
| `scene/Transit.tsx`, `scene/Roads.tsx` | Bus A's waypoints, two stops, one junction, the loop |
| `scene/Props.tsx`, `scene/FerryTerminal.tsx` | Ferry lane, water level, shorter mast; terminal at the cliff with stairs |
| `scene/SouthBank.tsx`, `scene/Landmarks.tsx`, `scene/Taipei101.tsx`, `scene/Stage.tsx` | New positions |
| `scene/CameraRig.tsx`, `scene/Lighting.tsx` | Home view, aim limits, shadow area; Taipei now blocks the view from the west, not the north |
| `scene/JourneyLine.tsx`, `Scene.tsx` | The line's new start; setting Steven down on long legs |
| `scene/Vegetation.tsx`, `scene/NightLife.tsx` | Trees and lamps for the new ground |
| `poster.webp`, `opengraph-image.tsx`, `WorldShell.tsx` | New poster, link preview and picture description |
| New: `scene/Airport.tsx`, `scene/airport/` | Buildings; the plane, the clock, the vehicles |

### What it costs

| | Now | Expected | Guardrail |
| --- | --- | --- | --- |
| Draw calls | 95 by day, 105 at night (22 Dec) | +3 to 4, estimated | Limit 100. Instance the two identical buses to win back 3 |
| Scene JS | 343.6 kB on top of shared (22 Dec) | over the 350 kB target | Load the moving airport as a second chunk, after the island appears |
| Size of things in the home view | 100% | **82%** on a laptop or wide screen, 81–90% on an upright phone | Everything stays in frame. The islands together are taller on screen than today's one |
| Shadow detail | 8.6 cm per texel | 12.4 cm | A 4096 × 2048 map gives about 6.5 cm for twice the memory |
| Walk grid | 48,384 cells | 69,600, plus a small one for Taipei | Time the longest path in the spike |

The welcome card covers the upper left of the first screen. At 1280 × 800 Taipei starts 37% of the way
across, clear of the card, which ends at about 29%. Only part of the flight passes behind it.

### Phases

Each ends with a report and Steven's approval. "Work" is Claude's own working time, estimated; the
reviews set the real pace.

| Phase | What | Size | Work | Done when |
| --- | --- | --- | --- | --- |
| **0. Spike** | Plain blocks in the real scene behind a development flag: land, low water, bridge, ferry, bus A, the plane on its track | S | ~10 min | Steven likes the layout; draw calls, JS and phone view measured |
| **1. Land** | Three islands, river and cliffs, South Bank and Taipei moved, stop 1 and the tour, camera and shadows | L | ~25 min | Every stop, the tour and Explore work, including getting to Taipei |
| **2. Bridge, bus, ferry** | Bridge in its new shape, junction, loop, two stops, paths, terminal | M | ~15 min | A full ride works; Steven can walk across; the ferry passes under |
| **3. The Star** | The three parts, by day and at night | S | ~10 min | Steven agrees it looks like his photo |
| **4. Airport** | Runways, terminal, tower, yard, the plane parked | M | ~20 min | It looks right by day, at night and at eye level |
| **5. Turnaround** | *(Built early, with Phase 1's follow-up.)* The clock, vehicles, bags, passengers, tow | L | ~25 min | It matches the table above, twice in a row |
| **6. Flight** | Take-off, both legs, landing, a window seat to Taipei | M | ~20 min | A full cycle runs with no jump |
| **7. Release** | Night lights, reduced motion, phone, poster, link preview, measurements | M | ~20 min | Budgets hold; Steven approves the deploy |

Phases 1–3 can ship without the airport. The crossing card then waits at the top of the ferry terminal's stairs.

**Branch:** `feat/airport`, started from `feat/gallery`, which is 3 commits ahead of `main` and touches the
same files.

### Phase 0 results (22 Dec 2026)

![The spike, default camera, with the plane on its way back](docs/world-airport/spike-overview.webp)
![Bus A on the bridge, the ferry at its terminal](docs/world-airport/spike-bridge.webp)
![The tug pulling the plane on to the runway](docs/world-airport/spike-tow.webp)

*(Phase 1 removed the flag described here and renamed the files: `layout2.ts` is now `land.ts` and `airport.ts`,
`Layout2.tsx` is `StandIns.tsx`.)*

**To see it:** run the dev server and open `/world?layout=2`. Add `&air=<seconds>` to freeze the airport's
clock (its cycle is 89 s here), or `&shadow` for a 4096 shadow map. Without the parameter, and in every
production build, `/world` is today's layout: the `?poster` frame is identical pixel for pixel before
and after.

**What is real and what is a block.** The Wheel, the beach, the letters, E.SUN, StarLens, the skyline, the
ferry and both buses are the real models in their new places. The bridge, The Star, the roads, the ferry
terminal, the airport, the plane and the tug are plain blocks in `scene/Layout2.tsx`. The numbers and
routes are in `layout2.ts`, which has no three.js in it, so `scripts/world-air-check.mjs` can check it.

| Measured | Today | Spike | Limit |
| --- | --- | --- | --- |
| Draw calls, day, default view | 95 | 94 | 100 |
| Draw calls, night | 105 | 101 | 100 (already over) |
| Triangles | 82,017 | 103,564 | none set |
| Scene JS, production, on top of shared | 343.6 kB | 355.2 kB | 350 kB |
| Walk grid | 48,384 cells | 67,584 cells | none set |
| Slowest path found, on this Mac | not measured | 16 ms (a 188 m walk took 5.5 ms) | none set |

- **Bus A** ran its loop in the real scene: bridge, airport stop, South Bank stop, bridge. It came no closer
  than 3.4 m to bus B.
- **The ferry** passes under the bridge at −7 m. **The plane** runs a whole cycle with no jump. Its tightest
  gaps are 1.1 m to StarLens and to the bus loop.
- **The pathfinder** finds a way for Steven from Brisbane, over the bridge's footpath, to the beach.
- **Not tested:** a real phone (only a phone-sized window), the tour, and riding the bus in the new layout.

**What later phases must handle:**

- **Draw calls (phases 2 and 5).** The Star's textured facade adds 2, the turnaround 3 to 4, and the
  bridge's lamps 3 at night. That is about 100 by day and 110 at night, so the two buses need instancing.
- **JS (phase 5).** The spike carries both layouts. Deleting the old bridge, terminal and The Star wins
  some back, but the turnaround still needs its own chunk, loaded after the island appears.
- **Labels (phase 1).** Brisbane is drawn at 82% of today's size, so its labels stack higher. On a phone,
  6, 7 and 8 end up over Taipei.
- **Camera (phase 1).** A tall screen needs its own aim, (−4, 66) instead of (−23, 86). The welcome card
  clears the island at 1280 px wide, but covers part of Taipei at 1024 px.
- **The start (phase 1).** Steven's old starting spot is inside The Star's podium.
- **No trees within 11 m of either runway's centreline:** the wings reach 10 m.
- **Taipei may not need to hide any more.** By arithmetic, seen from the west at the default tilt, Taipei 101
  hides ground only as far as x −62, and Brisbane starts at −50. Check it by turning the view.

### Working across sessions (decided 22 Dec 2026)

- **One session per phase.** Each one ends by writing its results and a handoff for the next here, so
  nothing depends on a conversation that gets compressed.
- **One branch, `feat/airport`, with a commit at the end of each phase.** The phases run in order and edit the
  same files, so a branch each would only add merges.
- **Steven still approves each phase** before the next one starts. Nothing is pushed without his word.

### Handoff: Phase 1, Land

**Goal:** the new layout is the only layout. Every stop, the tour and Explore work, including getting to
Taipei. The spike's blocks for the bridge, The Star, the roads, the ferry terminal, the airport and the plane
stay as stand-ins until phases 2–6.

**1. Take the flag out**

- `grep -rn LAYOUT2 src/app/world` finds every switch. Keep the new value each time and delete the old one.
- `placements.ts` drops old obstacles with a filter on their coordinates. Make it a plain list instead.
- `Island.tsx` already draws any number of landmasses and water blocks. Only the old outlines go.
- `Layout2.tsx` is loaded with `lazy()` in development only. It becomes a normal import, and `layout2.ts` and
  `Layout2.tsx` need better names.
- `Riverside.tsx` and `FerryTerminal.tsx` are no longer drawn. Keep `Riverside.tsx` until phases 2 and 3 have
  taken the night lamps, the reflection and the facade textures from it. `FerryTerminal.tsx` waits for Phase 2.

**2. Stop 1 and the crossing**

- Stop 1's name becomes *Taipei* in `zones.ts`. Its id stays `ferry`: `WORLD_ZONES` and `starlens.md` use it.
- Change the name outright, not behind a check on `window`. The list view renders it on the server, and a
  conditional name caused a hydration error in the spike.
- *The crossing* leaves stop 1 for a new facility at the airport, with `number: null`, like the Gallery. That
  needs an entry in `ZONES`, `"airport"` added to `WorldCard["zone"]` in `src/lib/world.ts`, and the card's
  `zone` changed. Its hit area is the terminal, for now.
- Put the airport right after `ferry` in `ZONES`: the list view follows that order.
- The counter counts numbered zones only, so it stays at 11.

**3. The tour**

- `TOUR` becomes `esun`, `crossing`, `degree`, then the rest as today: 13 steps, about 78 s.
- Set Steven down at the next stop when he can't walk there in time, or at all (E.SUN to the airport, the
  airport to UQ). `goToStop` → `openLocation` → `walkTo` is the path to change.
- `JourneyLine.tsx` isn't mounted in the new layout. Its `build()` still starts at the old pontoon, z −44.6, and
  uses `z < -23.2` to mean water. It should follow the flight (`TRACKS.BACK`), then the bridge.

**4. Taipei in Explore**

- A choice in the location panel, *Taipei · 2022–2024*, sets him down there, and there is a way back.
- He can stand only in front of the two buildings: about x −109…−92, z 52…56.5. Their fronts are at z 51.1, the
  shore is at z 58, and the plane's wing reaches x −90.
- `nav.ts` has one grid, over `SLAB` (x ±48). Taipei needs a second one. `Player`, the third-person camera and
  `Transit` all read `navRef`.
- In Global view, a click on E.SUN sends Steven walking to it. He can't get there, so set him down.

**5. Camera, labels, light**

- Home aim (−23, −1, 86), or (−4, −1, 66) when the screen is taller than it is wide. `homeDistance` has a
  half-width for each. The camera's `far` is 2400.
- Labels stack too high over Brisbane, now drawn at 82%. On a phone, 6, 7 and 8 end up over Taipei.
- Turn the view all the way round, then decide whether Taipei still has to hide from any side. If not,
  `onSkyline` and the `skyline` state can go.
- The sun aims at (−28, 0, 58) and its shadow area is ±128 m. `&shadow` tries a 4096 map: a little crisper up
  close, no visible gain in the default view.

**6. Ground**

- `scatterVegetation` covers Brisbane only. Extend it to the new island and Taipei, and delete `TREES2`.
- No tree within 11 m of a runway's centreline, on a road, on the apron or on the lead-in line.
- The north-east corner, where the old bridge and The Star stood, is open ground now.
- `NightLife.tsx` lights any lamp in `PLACEMENTS`. The new ground has none yet.

**7. Words**

- `WORLD.md` §3: the map, the zone table and the "past tense only" rule, as decided in A1.
- `WorldShell.tsx`: the picture's description still says "an islet across the water" and "a ferry pier".
- The poster and link preview still show the old layout. They are Phase 7's job, so the first screen won't
  match the scene until then.

**Not decided:** where Steven starts. The old spot, (−26, −10.8), is inside The Star. The spike puts him at
(−4, −9), by UQ. Outside the terminal would suit someone who has just landed.

**Checks**

| What | How |
| --- | --- |
| Nothing hits the plane, nothing jumps | `node --experimental-strip-types scripts/world-air-check.mjs` |
| Pictures: home, phone, each island, night, first person | `scripts/world-snap.mjs`; its header explains the options |
| Draw calls, triangles, JS | `scripts/world-measure.mjs` against `next start`. Compare with the table above |
| Every stop can be reached | `/world?debug` puts `findPath`, the grid and the objects on `window.__world` |
| Buses | `window.__buses()` gives position, speed and next stop. A lap of bus A takes about 80 s |
| Still builds | Type-check, lint, `next build`, and no page errors in the pictures |

`tsc` reports errors in `.next/types/* 2.ts`. Those are copies iCloud makes of generated files, not ours.

### Phase 1 results (22 Dec 2026)

![The default view](docs/world-airport/land-overview.webp)
![The southern island](docs/world-airport/land-south.webp)
![Where Steven arrives in Taipei](docs/world-airport/land-taipei.webp)
![Where Explore starts](docs/world-airport/land-start.webp)
![The tour's gold line](docs/world-airport/land-line.webp)
![On a phone](docs/world-airport/land-phone.webp)

**To see it:** open `/world`. It is the only layout now, in every build; `?layout=2` is gone. `?air=<seconds>`
still freezes the airport's clock in development. The first picture on the page is the old layout until Phase 7.

**What works**

- **Stop 1 is Taipei**, and *The crossing* stands at the airport, a facility without a number. Still 11 stops.
- **The tour has 13 steps** and starts at E.SUN. When a leg is too long to walk, or can't be walked, Steven is
  set down on its route at most 5.5 s of running from the next stop, so he still arrives on foot.
- **Explore starts outside the airport terminal**, looking at the Wheel, the bridge and the city. That was the
  open question; it is one line, `ARRIVALS` in `land.ts`.
- **Taipei and back:** the airport's panel offers *Look back · Taipei · 2022–2024* in Explore, and the camera
  flies there in 2.4 s. Taipei's panel and a button at the bottom left bring him back.
- **The gold line** runs from E.SUN down Taipei's runway, through the air to the southern one, and on foot from
  the terminal over the bridge.
- **Labels** move apart instead of stacking, with a thin line to their building when they had to move far.
- **Taipei no longer hides** from any side. Turned by quarters, the overview keeps all three islands in view.
- **Trees, bushes and rocks** grow on all three lands, clear of the runways. Nine new lamps light the new ground.
- **Bus A's lap** takes 78 s, with four stops, and Steven can ride it over the bridge.

**What is still a plain block**, all of it in `scene/StandIns.tsx`: the Story Bridge, the roads past it, the
ferry terminal, The Star and the airport's buildings. (The plane, the tug and three crates were too, until the
follow-up below.)

| Measured (production build) | Before §14 | Phase 0 | Phase 1 | Limit |
| --- | --- | --- | --- | --- |
| Draw calls, day, default view | 95 | 94 | **93** | 100 |
| Draw calls, night | 105 | 101 | **100** | 100 |
| Triangles | 82,017 | 103,564 | **108,372** | none set |
| Scene JS, on top of shared | 343.6 kB | 355.2 kB | **346.0 kB** | 350 kB |
| Walk grid | 48,384 cells | 67,584 | **67,584 + 1,920** for Taipei | none set |
| Slowest path found, on this Mac | not measured | 16 ms | **13 ms** on its own, 24 ms with other tests running | none set |

**Tested by running it** in headless Chrome: a path to every object, the 13-step tour from start to finish, the
trip to Taipei and back in first and third person, a ride over the bridge, the tour and the trip started from
inside a bus, a walk across the bridge, label clicks between the islands, reduced motion, a phone-sized window,
night, all four sides. No page errors. **Not tested:** a real phone, and Safari.

**Found by running it, and fixed**

- The plane's wing swept over the new fence and came within 0.1 m of the footpath. The loop moved 1 m north, the
  stand 0.5 m south and the fence with them. The closest things are now the fence at 1.05 m and StarLens at 1.1 m.
- Steven's first starting spot was within 2 m of the bus's lane, so bus A waited for ever. (Since Phase 2 a bus
  waits only for someone it would touch: 1.55 m from its line, which is the kerb.)
- `layout.ts` can't be a file name inside `app/`: Next.js takes it for a page layout. Hence `land.ts`.
- The shadow bias had to double (−0.0012), because the shadow camera covers more depth. Below that, walls stripe.

**Left for later phases**

- The skyline towers are 70% opaque. That was right for a backdrop, but up close you see trees through them.
- On a phone the airport step of the tour shows mostly the terminal's plain wall, and the tour's bar covers its label.
- `content/projects/world.md` still says "one small island" and "about 80 calls" (Phase 7, with the poster).
- The welcome card covers part of Taipei at 1024 px (Phase 7).

### Phase 1 follow-up: the plane and its stand (22 Dec 2026)

Steven's notes after seeing Phase 1, and what was done:

| Note | Answer |
| --- | --- |
| The plane goes through three small blocks when it comes in | They were stand-ins for the turnaround's vehicles, and overlapped the wing's path by up to 1.8 m. Gone: the real vehicles wait in the north-east corner, 2.4 m or more from the moving plane |
| The flight to Taipei is too short | One full circle round the Wheel first: 19 s instead of 6 |
| Bags and passengers are missing | Phase 5's turnaround is built (table above) |
| Bus A's two stops on the island are too close | South Bank's is beside the beach now, just before the bridge: 39 m from the airport's instead of 19 |

- **Files.** `airport.ts` has the clock, the plane, the tug and `road()` (a smooth drive through marks).
  `turnaround.ts` has the stand's timetable, as pure functions of the same clock. `scene/Airfield.tsx` draws it all.
- **Two draw calls for everything that moves**: one skinned mesh with a rigid bone per part, and the same mesh laid
  flat along the sun's direction for the shadows. A new moving part is one more `rig(...)`, at no extra draw call.
- **Its own chunk** (5.9 kB), fetched when the island is built. The visit starts with the plane coming in to land.
- **Reduced motion** holds the clock at `STILL_AT`: stairs up, bags on the carts, nobody mid-step.
- The plane has a new body: one smooth hull with windows, a windscreen, and doors that open.
- **`world-air-check.mjs` missed the crates because they weren't on its list.** It now runs every vehicle and
  passenger against the plane, the fences, the terminal and each other, and across the join between two cycles.
  Put a vehicle back where a crate was, and it fails.

| Measured (production build) | Phase 1 | Now | Limit |
| --- | --- | --- | --- |
| Draw calls, day / night | 93 / 100 | **93 / 100** | 100 |
| Triangles | 108,372 | **129,810** | 150,000 (`WORLD.md` §9) |
| Scene JS, on top of shared | 346.0 kB | **357.0 kB** | about 350 kB |

JS is 7 kB over the target. Phase 2 deletes the old bridge code, which should win some of it back.

**The bus stops.** *Airport* and *South Bank* were 19 m apart along the road, about the length of the bus: 5 s
of driving. Steven chose to move South Bank's (22 Dec 2026):

| Option | Gap | Driving | Lap |
| --- | --- | --- | --- |
| Before, on the loop's south side | 19 m | 5 s | 80 s |
| **Beside the beach, just before the bridge** (x −9.3, z 93), chosen | 39 m | 8 s | 80 s |
| One shared stop at the airport | none | none | 73 s |

*Phase 2 moved the airport's stop too, to the loop's north side: the stops are 51 m apart now.*

- Its shelter faces east (`turn: Math.PI / 2`), and `alightPoint` sets him down on whichever side the road is.
- Tested: a ride from the airport to the new stop, then on foot to the sand, over the bridge and back to the
  terminal; a full lap (78.7 s, four stops); every object still reachable. A bus waits up to 10 s for someone
  standing at its door, as at every stop, then leaves.

**He walked by himself in Explore (22 Dec 2026).** Steven saw him move with no key held. Six ways to cause it
were reproduced, all older than this phase, and fixed:

| What the visitor did | Why he moved | Now |
| --- | --- | --- |
| Pressed ← or → in Global view | The press counted as a sidestep, but by the time the key was let go it meant "turn", so the sidestep never ended | ← and → only ever turn (`TURN_KEYS`), and a key let go is always forgotten |
| Opened a building or took the tour, then Explore | He was still on his way there | He is there already; `Player` drops its route whenever he is set down |
| Let go of a key while ⌘ was down | macOS sends no keyup then | ⌘ lets go of every key |
| Let go of a key with the focus in a text field | That keyup was ignored | Every keyup counts |
| Looked round by dragging, and let go near where it began | The browser sends a click, and a click on the ground walks | A press that has gone further than `DRAG_PX` is never a click |
| Dragged, and let go over the header | The view went on following the mouse | It stops as soon as no button is down |

A plain click on the ground still walks him there, on purpose.

### Handoff: Phase 2, bridge, bus and ferry

**Goal:** the Story Bridge in its final shape, a proper junction and loop, and the ferry terminal under the
cliff. **Done when** a full ride works, Steven can walk across, and the ferry passes under. All three already
work with the blocks, so this phase is mostly modelling: don't break them.

**Read first:** *The river, the bridge and the ferry* and *The bus loop* above.

**Where things are now**

| File | What it holds |
| --- | --- |
| `land.ts` | Every number: `BRIDGE` and `chordAt` (the top edge's curve), `LOOP`, `ROAD_HALF`, `busAWay`, `STOPS`, `FERRY`, `WALK`. No imports, so scripts can read it |
| `airport.ts`, `turnaround.ts` | The runways, the stand, the fences and the airport's clock. Not needed here, except that the loop must stay clear of the wing |
| `scene/StandIns.tsx` | `roads()`, `bridge()`, `ferryTerminal()`: the blocks to replace. Take each one out of here as its model lands |
| `scene/Riverside.tsx` | Not mounted. The old bridge's lamps, halos and reflection, and The Star's textures |
| `scene/FerryTerminal.tsx` | Not mounted. The UQ St Lucia terminal, still at its old coordinates on a north bank |
| `scene/Transit.tsx` | Both buses, the six shelters (`turn` for a road that runs north to south), `alightPoint` |
| `scene/Roads.tsx` | The ring road only |

**1. The bridge → `scene/StoryBridge.tsx`**

- `bridge()` already has the right curve, 26 panels, the cross-beams, the pale piers with their arch and the two
  footpaths. Compare it with Steven's photo and `docs/world-airport/bridge-river.webp`, then add what is missing:
  the cross-bracing between the peaks, the bearings, the ends where the footpaths meet the ground.
- Keep the lowest cross-beam at 4.9 m, and keep the steel out of the bus's way (0.59 m at the closest).
- Keep it one static mesh in the shared vertex-coloured material, so `batch.ts` folds it in.
- `WALK.brisbane.areas` has the two footpaths as rectangles. The trusses need no solids of their own: between
  the paths and the road the grid is simply closed.

**2. The bridge at night**

- Take `lampPoints`, `reflectionTexture`, `haloTexture` and the frame loop from `Riverside.tsx`. The old bridge ran
  along z too, so they mostly need `BRIDGE.x`, `chordAt` and `WATER_LEVEL` in place of the old constants.
- They cost **3 draw calls at night, and night is at 100 already**. Win them back first: see 5.
- Reduced motion: the lamps stay lit and the colours stop.

**3. The junction and the loop**

- `roads()` draws flat rectangles with square corners. The ring has kerbs, gutters and round corners
  (`Roads.tsx`): match them. The bus rounds its corners, so check that its wheels stay on the asphalt.
- The junction replaces the kit's crossing tile at x −4 (`placements.ts`). The zebra and its signals moved to x −12.
- The grass inside the loop is walkable, and so are the roads.

**4. The ferry terminal**

- Rebuild `FerryTerminal.tsx` at `FERRY.pontoon`, on the water at `WATER_LEVEL` (−7), with stairs up Brisbane's
  cliff (z 61.5). The land is **north** of it now; it was to the south.
- It is scenery: the walk grid has one level. Nothing opens there any more.
- The ferry docks on the pontoon's river side at `FERRY.dockX`. Rocks and trees keep clear of the pontoon already
  (`Vegetation.tsx`).
- The name on its fin says UQ ST LUCIA. **Steven: not that** (22 Dec 2026; the library is far away). The real pier
  under the Story Bridge is Howard Smith Wharves; "Ferry" or no name would do too. Ask when the model is ready.

**5. Draw calls**

- 93 by day and 100 at night now. Instancing the two identical buses should win back about 3. Measure before and
  after; the lamps at night then bring it back to about 100.

**6. Then delete** what Phase 3 doesn't need from `Riverside.tsx`: the bridge, the Riverwalk and the lamps. Keep
`finTexture`, `podiumTexture` and the crown for The Star.

**Checks**

| What | How |
| --- | --- |
| The plane still misses everything | `node --experimental-strip-types scripts/world-air-check.mjs` (needed if the loop, a stop or a fence moves) |
| Bus A's lap | `/world?debug`, then `window.__buses()`. About 78 s; it must not stop anywhere but its four stops |
| A ride | Start at the airport stop with `/world?debug&at=22.9,100`, Explore, E when the doors open |
| Walking across | `/world?debug&at=2,91`, then walk north to z 58 |
| Every stop still reachable | `window.__world.findPath(window.__world.navRef.current, x0, z0, x1, z1)` |
| Pictures | `scripts/world-snap.mjs`. For a phone pass `"size":"390x844"` |
| Draw calls and JS | `scripts/world-measure.mjs` against `next start`, by day and at night. Compare with the table above |
| Still builds | Type-check, lint, `next build`, no page errors |

### Phase 2 results (22 Dec 2026)

![The bridge, with the ferry passing under it](docs/world-airport/built-bridge.webp)
![The bridge at night](docs/world-airport/built-bridge-night.webp)
![The ferry terminal under the cliff](docs/world-airport/built-terminal.webp)
![A bus at the airport's stop](docs/world-airport/built-stop.webp)
![The loop](docs/world-airport/built-loop.webp)

**Built**

| Part | File | What it is |
| --- | --- | --- |
| The bridge | `scene/StoryBridge.tsx` | The curve and the 26 panels as planned, plus crossed bracing between the peaks, ties in the tall panels, plates, bearings, footings, abutments and handrails that turn out at the ends |
| Its lamps | `scene/BridgeLights.tsx` | Its own file, fetched the first time night falls. The light on the water has the same colours as the lamps above it |
| Junction and loop | `roads.ts`, `scene/Roads.tsx` | Kerbs, gutters and round corners in the kit's measurements. `roads.ts` has the outlines as plain numbers |
| The bus's route | `busRoute.ts` | Taken out of `Transit.tsx`, with no three.js, so that a script can drive the real bus |
| Ferry terminal | `scene/FerryTerminal.tsx` | Pontoon, gangway, wing roof and fin after Steven's photo of 26 Nov; new: two flights of stairs down the cliff from a gate by the street. Scenery: the gate is shut |

**Found by running it, and fixed**

- **The bus drove through the bridge.** An 18 m bus cuts inside its bends, and turning left off the bridge its side
  went up to 2 m through the end of the truss. The loop's north side moved 3 m south, the bends at both ends of the bridge went from
  6.5 to 4.5 m, and the kerbs were drawn round the path it really takes.
- **The airport's stop moved** from the loop's east side to its north side (x 13.4, z 91.8). With the tighter
  bends the bus would have stood there 36° askew. It now stands along the kerb, 51 m of road before South Bank's
  stop (39 m before), and in sight from Steven's starting place.
- **The bus stopped too far from the kerb** (Steven, from the shelter). The kerb was 1.9 m
  from its side. It is now 0.3 m from it, as on the ring, and both shelters are 3.2 m from its line.
- **The bus got stuck** (Steven, 12:57). It looked for people straight ahead of its nose, so on a bend it stopped for
  someone standing well off the road, such as Steven at his starting place, and never left while he stood
  there. Someone waiting right at the kerb stopped it short of its own stop. It now looks along the road it is about to
  drive (`roomBefore`), and only for someone it would touch.
- **Extruded shapes past z 50 glowed.** Their texture coordinates are metres, and below −50 that is the mark for a lamp.
  `paint()` in `shading.ts` clears it.
- The stop at the library still said "UQ corner"; it says **UQ Library**. The blue panel on the bus overlapped a
  door and flickered.

| Measured (production build) | Phase 1 follow-up | Phase 2 | Limit |
| --- | --- | --- | --- |
| Draw calls, day / night | 93 / 100 | **87 / 95** (96 at most) | 100 |
| Triangles, day / night | 129,810 / not noted | **135,478 / 138,842** | 150,000 (`WORLD.md` §9) |
| Scene JS, on top of shared | 357.0 kB | **361.2 kB** | about 350 kB |

- **Draw calls went down** although the lamps cost 3 at night: the two buses share one instanced mesh per car, one
  for the bellows, one for each of the headlights' parts, and the shelters joined the batched mesh.
- **JS is 11 kB over the target.** The old bridge code was no help, as the bundle had already dropped it. Decide in
  Phase 7: accept about 370 kB, or move more into chunks that load after the island.

**Tested by running it** in headless Chrome: a full lap with Steven standing still at the start (four stops, 78 s); rides from
the airport to South Bank, from South Bank to the library, and from the library to the night street; both footpaths of
the bridge; a path to every object (*journeymate* is reached to within 0.35 m, as before); the 13-step tour; the trip to Taipei, also
from inside a bus; reduced motion; a phone-sized window; day and night; the ferry under the bridge. He still doesn't walk by himself.
`world-bus-check.mjs`: of 167 places to stand beside the road, a bus stops for none. **Not tested:** a real phone, and Safari.

**Settled** (Steven, 22 Dec 2026): the name on the fin is HOWARD SMITH WHARVES, the real pier under the Story Bridge
(`NAME` in `FerryTerminal.tsx`).

### Handoff: Phase 3, The Star

**Goal:** The Star after Steven's photo: two towers of different heights and a lower half-ellipse in front, by day and at
night. **Done when** Steven agrees it looks like the photo.

**Read first:** *The Star* above, with its picture (`docs/world-airport/star.webp`) and the heights.

| File | What it holds |
| --- | --- |
| `land.ts` | `STAR`: the lot's middle (x −31, z −18), in Brisbane's north-west corner |
| `scene/StandIns.tsx` | `theStar()`: the blocks to replace, already at the right sizes. Take it out when the model lands |
| `scene/Riverside.tsx` | Not mounted. The old Star: `finTexture`, `podiumTexture` (each has a night version), the crown. Take what is useful, then **delete the file** |
| `placements.ts` | Its solid: 24 × 13 m |
| `scripts/world-air-check.mjs` | Its boxes, 9 m and 31 m high. The plane passes near on its way back: run it if the towers grow or move |

- **Draw calls:** 87 by day and 95 at night, so 5 to spare at night. Every textured or night-lit surface that needs a
  material of its own costs one. Fins as painted geometry are free by day: `batch.ts` folds them in.
- **Triangles:** about 11,000 left at night before the 150,000 limit. A field of real fins on two towers can use that up, so
  a texture may be the better deal there.
- **JS** is over its target already: prefer code that replaces code.
- **Lamp colours** in `shading.ts` glow by day too. For windows that light up only at night, use an emissive map, as
  `Riverside.tsx` does.
- It stands at the back of the default view, with only sky behind it. Check it from the bridge too: the towers
  show between the trusses.

**Checks:** the air check and the bus check (`node --experimental-strip-types scripts/world-bus-check.mjs`),
`world-measure.mjs` by day and at night, pictures from the default camera, from the street and at night, type-check, lint, build.

### Phase 3 results (22 Dec 2026)

![The Star](docs/world-airport/built-star.webp)
![The Star at night](docs/world-airport/built-star-night.webp)
![From the footpath across the street](docs/world-airport/built-star-street.webp)

Modelled on both of Steven's photos (27 Nov and 22 Dec 2026; not in the repo), which show much more than the
drawing above did. It is all in `scene/TheStar.tsx`.

| Part | What it is |
| --- | --- |
| Tall tower, 30 m | Blue glass, 28 floors, with a gold crown open to the sky |
| Shorter tower, 20 m | Nearly black glass, two pale lines round it, a pale seam up the front, and a blade at its west end, 0.7 m taller than the roof |
| Half-ellipse, 9 m | From the ground up: a lobby behind white columns, a white ramp, a podium of three ribbon windows, an open garden deck, a drum of staggered gold fins, two white-lit floors, and the white sky deck with a glass rail |
| The slot | 2 m wide, 3 m deep, left of the middle, from the garden deck up to the two top floors, which bridge it |
| Night | Windows are lit mostly on the lower floors. The fins go from gold to lilac towards the east, and a slow wave of light runs along them |

- **No name or logo**, though the photo shows one on the shorter tower (`WORLD.md` §4 rule 4).
- **One draw call.** All the glass and the fins are one mesh with one texture, and a second texture for what shines at
  night. The slabs, crowns and planting are painted, so `batch.ts` folds them in.
- **From the old Star** came the idea of a day and a night texture. `Riverside.tsx` is deleted.

**Found by running it, and fixed**

- **Lit windows came out pink** on the blue tower: the moonlit glass was added to the lamp. A lit pane now hides the
  glass behind it.
- **The walk grid didn't match.** Its block was 24 m wide and the towers reach 28 m, so Steven could walk into their ends, while
  the lawn beside the curve was closed. It now follows the building in four steps (`placements.ts`). One tree beside the
  tall tower went; no other plant moved.
- **The flight check didn't know the shorter tower.** It does now, and the plane still clears everything.

| Measured (production build) | Phase 2 | Phase 3 | Limit |
| --- | --- | --- | --- |
| Draw calls, day / night | 87 / 95 | **88 / 96** | 100 |
| Triangles, day / night | 135,478 / 138,842 | **135,921 / 139,285** | 150,000 (`WORLD.md` §9) |
| Scene JS, on top of shared | 361.2 kB | **364.1 kB** | about 350 kB |

JS is measured by day. After dark the bridge's lamps add 2 kB.

**Tested by running it** in headless Chrome: day and night from the default camera, the street, the doors, the bridge's
footpath and behind (by day); a phone-sized window; no glow by day; under reduced motion the lights come on at once and
two pictures of the fins 1.5 s apart don't differ; a path from Steven's starting place to the doors. The air check, the bus check,
type-check, lint and `next build` pass. **Not tested:** a real phone, and Safari.

**Worth knowing:** in the default view the *Open-source shed* label covers part of the half-ellipse. It did with the blocks too.

### Handoff: Phase 4, the airport's buildings

**Goal:** the terminal, the control tower and the vehicles' yard as proper models, by day and at night. **Done when** it
looks right by day, at night and at eye level. The plane, its vehicles and the passengers work already: don't break them.

**Read first:** *The plane* and *The turnaround* above, and `docs/world-airport/turnaround.webp`.

| File | What it holds |
| --- | --- |
| `airport.ts` | Every number: `TERMINAL` (x 35, z 101.5, 18 × 7 m, 5.5 m high), `TOWER` (x −42, z 121, 14 m high), `GATE` (the gap in the fence), `APRON`, `FENCES`, the runways |
| `scene/StandIns.tsx` | `airport()`: the last blocks, with the runways, apron, paving, fences and yellow line, which are nearly final. When the buildings have their own file, rename or empty this one |
| `turnaround.ts` | `HOME_AT`: where each vehicle waits, side by side in the apron's north-east corner (x 38–44, z 108–120), the only ground the wings never cross. Mark the yard's bays there; don't move them |
| `scene/Airfield.tsx` | All that moves. Not part of this phase |
| `placements.ts` | The solids: `TERMINAL` and `TOWER` as they are. Change them if a model grows |
| `zones.ts`, `objects.ts` | The *Airport* label and the tappable terminal, both sized from `TERMINAL` |
| `scripts/world-air-check.mjs` | Boxes for both buildings. The plane climbs once round the Wheel, near the tower: run it if either grows |

- **Passengers** walk through the gap in the fence (x 28, z 106.6) to the door in the terminal's **south** wall. Keep a door there.
- **Steven starts at (24.7, 105.2)**, just outside the terminal's south-west corner, and the bus stop is at (13.4, 91.8). The west and north
  sides are seen from close by; the default camera sees the roof, the south and the east.
- **Signs** say *Arrivals · Taipei* (*Welcome to Brisbane* since the phone test). No departures board, no airline name or logo, no runway numbers.
- **Draw calls:** 88 by day and 96 at night, so 4 to spare at night. `scene/TheStar.tsx` shows how to get any number of
  lit windows for one: one texture for all the glass, and a second one that only shines after dark.
- **Triangles:** about 10,700 left at night. **JS** is 14 kB over its target: prefer code that replaces code.
- **Lamp colours** in `shading.ts` glow by day too. Runway lights would be a use for them only if they may be lit all day.

**Checks:** the air check and the bus check, `world-measure.mjs` by day and at night (`NIGHT=1`), pictures from the default
camera, the starting place, the bus stop and the apron, by day and at night, type-check, lint, build.

### Phase 4 results (22 Dec 2026)

![The airport](docs/world-airport/built-airport.webp)
![The airport at night](docs/world-airport/built-airport-night.webp)
![From the bus stop](docs/world-airport/built-airport-stop.webp)
![Passengers at the lit door](docs/world-airport/built-airport-door.webp)
![The control tower](docs/world-airport/built-tower.webp)
![The yard, with the vehicles in their bays](docs/world-airport/built-yard.webp)

| Part | What it is |
| --- | --- |
| The hall | Glass on the south and west, under three white roof shells with blue edges. Each shell rises to the east over a strip of high windows. Doors in the south wall, at the gap in the fence, and in the west wall. Seats and people show as shapes behind the glass |
| The bags' wing | The terminal's east end, 4 m high: a half-open shutter, yellow posts, a lamp, and machinery on the roof |
| Signs | *Welcome to Brisbane* (first *Arrivals · Taipei*) with a landing plane, over both doors. The plane is the airport's badge (`PLANE_PATH` in `ui.tsx`) |
| Control tower, 15.5 m | A small base, a flared shaft with two strips of stair windows, a gallery with a rail, a glass cab that leans out, a radar bar, aerials and a red beacon |
| The yard | A white bay with its job's name for each vehicle, painted from `HOME_AT`; a stepped red line along the front; a long bay for the tug; a floodlight; a store with chargers, chocks and cones |
| Night | The hall, the doors, the signs and the stair windows light up, and the floodlight makes a pool on the ground. The cab stays dim, with desk lamps and screens |

**Files**

| File | Change |
| --- | --- |
| `scene/Airport.tsx` | New: all of the above |
| `scene/facade.ts` | New: one picture drawn twice, for the day and for what shines at night. Taken out of `TheStar.tsx`, which uses it too |
| `scene/Runways.tsx` | `StandIns.tsx`, renamed: only the runways, apron, paving, fences and yellow line. **No stand-in blocks are left** |
| `airport.ts` | `HOME_AT` moved here from `turnaround.ts` and the tug's `YARD` is now `TUG_AT`, both with the same values; new `FLOODLIGHT` and `YARD_STORE`; `TOWER.h` is 15.5 m, to the aerial's tip |
| `placements.ts` | One new solid: the trolleys at the terminal's north-west corner |
| `scripts/world-air-check.mjs` | Knows the floodlight and the store, and tests them against the vehicles too |

**One draw call.** All the glass, signs and ground paint are one mesh with one 1024 × 1280 picture. The rest is
painted, so `batch.ts` folds it in.

**Found by running it, and fixed**

- **The west canopy hid the city** from Steven's starting place. It is 0.7 m deep instead of 1.25.
- **The people behind the glass** came out white in the west wall at night, and stood below the sill in the north windows.
- **The high windows** stuck out of the roof at one joint, and two walls flickered where they met at the south-east corner of the hall.
- **The floodlight's pool** was cut off in a straight line at the edge of the paint. It is smaller now, and the paint reaches further.

| Measured (production build) | Phase 3 | Phase 4 | Limit |
| --- | --- | --- | --- |
| Draw calls, day / night | 88 / 96 | **89 / 97** | 100 |
| Triangles, day / night | 135,921 / 139,285 | **138,561 / 141,925** | 150,000 (`WORLD.md` §9) |
| Scene JS, on top of shared | 364.1 kB | **370.1 kB** | about 350 kB |

**JS is 20 kB over its target**, 6 kB of it from this phase. JS is measured by day.

**Tested by running it** in headless Chrome: by day and at night from the default camera, the starting place, the bus
stop, the apron, the tower, the yard and a phone-sized window; the tour's airport step on a desktop and a phone;
passengers going through the door; the vehicles in their bays; paths from the starting place to the west door, the bus stop,
the tower and the city; a click on the terminal opens its panel; under reduced motion the lights change at once. The Star
looks the same as before the shared code was taken out of it (compared picture against picture). The air check, the bus check,
type-check, lint and `next build` pass. **Not tested:** a real phone, and Safari.

**Worth knowing**

- The plane's nearest point to the new tower is 7.3 m, on landing.
- Steven can't walk along the terminal's south wall: the strip between it and the fence is too narrow for the walk grid.
  The ground and the terminal's solid haven't changed in this phase.

### Handoff: Phase 6, the flight

**Goal:** a window seat to Taipei and back. **Done when** a full cycle runs with no jump, seen from the seat and from outside.

**Already there:** take-off, both legs and both landings run on the airport's clock, with the turnaround. In Explore, the
panels of the airport and of Taipei have a button that takes Steven across in one leap (`travel()` in `Scene.tsx`). So what is
left is the seat: boarding, the view, and getting off.

| File | What it holds |
| --- | --- |
| `airport.ts` | `airAt(t)`: the plane's place, heading, pitch and bank at any second. `AIR_PHASES`: the timetable |
| `scene/ride.ts` | The bus ride: an offer, boarding, `heading` for the camera, getting off, `eject`. Its state holds a bus's number, so a plane needs a wider type |
| `scene/Transit.tsx` | The model to follow: how the bus makes the offer, carries Steven, and sets him down |
| `scene/CameraRig.tsx` | `Riding`: the camera flies into the seat, then turns with the vehicle. It follows the heading only, not pitch or bank |
| `scene/Player.tsx` | Aboard, he neither walks nor is drawn |
| `scene/Airfield.tsx` | Draws the plane and owns the clock (a ref inside it, so nothing else can read it yet). It is a separate chunk |
| `land.ts` | `ARRIVALS`: where he is set down in each city |

| Seconds | What the plane does |
| --- | --- |
| 0–60 | On its stand. Passengers board from 31 to 50 |
| 60–83 | The tug hooks on, tows it to the runway and lets go |
| 83–110 | Take-off, the circle round the Wheel, landing in Taipei |
| 110–120 | Stands on Taipei's runway |
| 120–152 | Take-off, the way back behind Taipei 101, landing, on to the stand |

**To settle first**

- **The wait.** Boarding at 31 s means 52 s until take-off. Steven could be offered a seat only near the end, or the clock could jump
  forward behind a short fade.
- **Taipei's end.** The plane stops on the runway for 10 s, and Steven can't walk there. The simplest is to set him down at
  `ARRIVALS.taipei` with the leap the button uses.
- **Where he boards.** The fence keeps him off the apron. The west door is the one he can walk to.
- **Reduced motion** stops the airport's clock (`STILL_AT`), so there the button must stay.
- **The words** stay in the past tense (decision A1): an arrival looked back on, never a trip on offer.
- **The cabin:** check whether the hull, seen from inside, needs its own window frame.

**Budgets:** 3 draw calls left at night, 8,000 triangles, and no JS: put the seat's code in the `Airfield` chunk if it can go there.

**Checks:** as for Phase 4, plus a full cycle from the seat, leaving for Global view or the tour in mid-air, the bus ride (it
shares the code), and the button.

**Left for Phase 7:** the poster and the link preview; JS over its target; runway lights, which `facade.ts` can light at night only;
on a phone the tour's bar covers the airport's label.

### Phase 6 results (22 Dec 2026)

![Over the Wheel, from the window seat](docs/world-airport/built-flight-seat.webp)
![The same after dark](docs/world-airport/built-flight-night.webp)
![On the way back, Brisbane from the left window](docs/world-airport/built-flight-home.webp)
![From outside, on V](docs/world-airport/built-flight-outside.webp)
![On a phone-sized screen](docs/world-airport/built-flight-phone.webp)

In Explore, the button in the airport's panel and in Taipei's now puts Steven in a window seat instead of leaping across.

| Question | Decision |
| --- | --- |
| The wait before take-off | The picture fades for a third of a second, and the airport's clock moves to 3 s before take-off (2.5 s on the way back). Nobody waits 52 s, and nobody sees the clock move |
| Which side | The one that looks into the big turn: the right on the way out, over the Wheel; the left on the way back, over Taipei 101 and then Brisbane |
| Getting off | When the plane has stopped, or at any moment with *Skip the flight* (E). He is set down where the leap set him down |
| Global view or the tour in mid-air | He is in the city he was flying to, at once |
| Reduced motion, or the plane not loaded yet | The leap, as before |
| Length | 31 s out, 38 s back, with the taxi to the stand |

| File | Change |
| --- | --- |
| `scene/cabin.ts` | New: the inside of the plane. The hull is only skinned on the outside, so from within it isn't there |
| `scene/Airfield.tsx` | Carries him (`AirApi`: `board`, `leave`), before the camera and Steven move, like the bus. The cabin is the last part of the one mesh and is left out of the draw unless he is aboard |
| `airport.ts` | `FLIGHTS`: when each flight starts, how long it lasts and which side. The nose eases into its turns (`headingAt`) |
| `scene/ride.ts` | `seat`, `pitch` and `bank`; `carrier()` says what he is aboard. The bus keeps its own part |
| `scene/CameraRig.tsx` | The view tilts with the plane, so the cabin stays level and the horizon doesn't. On a tall screen it is wider, or the window wouldn't show |
| `Scene.tsx`, `ui.tsx` | The fade, the button, the bar at the bottom |
| `scripts/world-air-check.mjs` | Two new limits: how much the plane's speed and its turn may change in one frame |

**New words, approved by Steven on 22 Dec 2026:** *Look back · window seat, half a minute* and *Window seat, half a minute* (the buttons);
*Looking back / Taipei · 2022–2024* and *The crossing / Taipei → Brisbane* (the bar); *Skip the flight*.

**Found by running it, and fixed**

- **Each turn began with a jerk.** The path goes from straight to round at once, which nobody noticed from outside. The nose now
  takes 14 m over it, also where the plane leaves the runway.
- **The turn round Taipei 101 was too hard** from the seat: 72° a second, leaning 43°. The way back flies at 21.8 m/s now, as the
  way out does, and the plane leans less in every turn: 61° a second and 33° there, 23° at most on the way out. The return flight takes
  15 s instead of 13, and the whole cycle 155 s instead of 151.6.
- **The plane's shadow hung in the air** past the island's edge. It fades out before it.
- **The cabin outshone the view after dark.** Its paint is dimmed at night.

| Measured (production build) | Phase 4 | Phase 6 | Limit |
| --- | --- | --- | --- |
| Draw calls, day / night | 89 / 97 | **89 / 97** (from the seat, 88 and 96 at most) | 100 |
| Triangles, day / night | 138,561 / 141,925 | **138,561 / 141,925** (from the seat, 137,135 at most) | 150,000 (`WORLD.md` §9) |
| Scene JS, on top of shared | 370.1 kB | **372.7 kB** | about 350 kB |

It ran at 60 frames a second on this Mac, in the air too, with 1.2 ms of script a frame.

**Tested by running it** in headless Chrome: both flights from start to finish, by day and at night, on the development and the
production build; skipping; V; Global view and the tour in mid-air; Global view just after the button; night falling in the air; there and back twice;
the button from inside a bus; reduced motion; a phone-sized window. The air check, the bus check, type-check, lint and
`next build` pass. **Not tested:** a real phone, and Safari.

**Worth knowing**

- In development, saving a change to the plane's code while he is in the air drops him from the seat, and the bar at the bottom
  stays. Reload the page. The production build has no hot reload.
- Taipei's towers are haze, as from everywhere else. From the runway they are close enough to see through.

### Handoff: Phase 7, release

**Goal:** the three islands go live. **Done when** the budgets hold, Steven has tried it on a real phone and approves the deploy.

**To decide with Steven**

- **JS:** 372.7 kB against a target of about 350. Accept it, or move more into chunks that load after the island.
- **The Gallery** is on this branch too (`feat/airport` started from `feat/gallery`). It stays hidden until its photos exist, so it can go out as it is.
- **The words** above, and the name on the ferry terminal's fin (Phase 2).

**To do**

| What | Where |
| --- | --- |
| The poster and the link preview show the old layout | `scripts/world-poster.mjs`, against the dev server; then the picture's description in `WorldShell.tsx` |
| "One small island" and "about 80 calls" are out of date | `content/projects/world.md`. The copy needs approval |
| On a phone the tour's bar covers the airport's label; at 1024 px the welcome card covers part of Taipei | `CameraRig.tsx`, `WorldShell.tsx` |
| Runway lights after dark (optional) | `scene/facade.ts` shows how to light something at night only. 3 draw calls are left at night |
| A real phone, and Safari | Walk, ride the bus, fly both ways, the tour, day and night |

**Then:** build, `world-measure.mjs` by day and with `NIGHT=1`, merge to `main` and push. Only with Steven's word: a push to `main` deploys.

### Phase 7 results (22 Dec 2026)

![Night, with the runway lights](docs/world-airport/built-release-night.webp)
![Beside the runway](docs/world-airport/built-release-runway.webp)
![The tour on a phone-sized screen](docs/world-airport/built-release-tour-phone.webp)
![The link preview](docs/world-airport/built-release-preview.webp)

Everything in the handoff is done except what needs Steven.

| What | Change |
| --- | --- |
| **Script size** | `scene/WorldCanvas.tsx` replaces React Three Fiber's `<Canvas>`, which registers all of three.js, so none of it could be left out. The new one registers the 18 kinds of element the scene uses. **32 kB less**, and under the target again |
| **The tour on small screens** | A stop's name always comes up below the controls, and a phone stands further back, so more of the building shows (`focusPose` in `CameraRig.tsx`) |
| **The first screen** | The welcome card is narrower from 1024 to 1279 px and sits at the bottom below that, so Taipei shows. On a phone the poster is cropped a little further right |
| **Runway lights** | White along the edges, green across the ends, none where the plane crosses (`RUNWAY_LIGHTS` in `airport.ts`). They share the street lamps' draw call |
| **The poster and the link preview** | Rendered from the three islands. The preview's islands are moved right, clear of its text; `world-poster.mjs` does that now |
| **The case study** | New wording in `content/projects/world.md`, approved by Steven on 22 Dec 2026 |

| Measured (production build) | Phase 6 | Phase 7 | Limit |
| --- | --- | --- | --- |
| Scene JS, on top of shared | 372.7 kB | **341.1 kB** | about 350 kB |
| Draw calls, day / night | 89 / 97 | **89 / 97** | 100 |
| Triangles, day / night | 138,561 / 141,925 | **140,145 / 143,641** | 150,000 (`WORLD.md` §9) |
| Frames a second, this Mac | 60 | **60**, in the air too | |

**Tested by running it** in headless Chrome: every name on the tour's 13 stops against the controls and the panel, at 360 × 640,
390 × 844, 1024 × 768 and 1280 × 800; the first screen at five sizes; the new canvas (hovering, clicking, resizing, pausing off screen,
leaving the page and coming back); every way in and out of the plane, the bus and reduced motion; both flights on the production build.
The air check, the bus check, type-check, lint and `next build` pass.

**Not tested: a real phone, and Safari.** Xcode isn't installed on this Mac, so there was no iPhone simulator to use. Steven has since
begun on their iPhone, below.

**After Steven's first look on an iPhone** (22 Dec 2026)

![South Bank, the letters and the ferry terminal at night](docs/world-airport/built-release-southbank.webp)

The runway lights and the tour were right. The rest was too dark, against Steven's two night photographs (not in the repo):

| What | Change, after dark only |
| --- | --- |
| **The Wheel** | White from rim to hub with a red middle, a ring of light round it and a white plaza under it |
| **Streets Beach** | Four tall lamps on the sand, warm light under them, and a glowing lagoon |
| **The BRISBANE letters** | Lit in their own colours, over a strip of light |
| **The government tower** | Most of its floors lit in long rows, as in the photograph behind the beach |
| **The ferry terminal** | Two lamps on the pontoon, and lights under the roof, down the stairs and at the gate |
| **The airport's sign** | *Welcome to Brisbane*, by day too. Approved by Steven on 23 Dec 2026 |

By day only the sign, the new lamp posts and the unlit light strips are different (compared pixel by pixel from the default camera).
The poster and the link preview are rendered again. Measured: **342.2 kB**, **89 / 97** draw calls, **141,125 / 144,651** triangles, 60
frames a second. The air check, the bus check, type-check, lint, build and a night flight pass.

**Worth knowing**

- **A new kind of element has to be added to `extend` in `WorldCanvas.tsx`**, or it fails with "… is not part of the THREE namespace".
  Anything made with `new` needs nothing.
- **To light something at night for no draw call,** wrap it in `atNight(geometry, share)` (`shading.ts`): it keeps that share of its own
  colour after dark. Halos and light on the ground go in the `more` list in `NightLife.tsx`.
- **Anything with a file of its own goes in `<Optional>`** (`scene/Optional.tsx`), if the world can do without it. Until 23 Dec 2026 a
  failed download of the bridge's lamps, the airfield or a sign's picture took the whole page down. Now that part is left out, and with
  no plane the way to Taipei is one leap. Tested by blocking each file, and all of them at once. `kit.glb` and the scene itself still
  end in Next's "This page couldn't load": there is no world without them.
- The frame rate falls when something else keeps the graphics chip busy. Measure again before believing a low number.

### Going live

1. **On a phone**, on the same Wi-Fi as the Mac: `npm run build`, then `npm run start -- -p 3001`, and open
   `http://<the Mac's address>:3001/world`. Walk, ride the bus, fly both ways, take the tour, by day and at night. Safari on the Mac too.
2. **The words are all approved** (22 and 23 Dec 2026): the case study's, Phase 6's buttons and bar, the name on the ferry terminal's
   fin, and the airport's sign, *Welcome to Brisbane*.
3. **The Gallery** goes out with it, still hidden until its photos exist.
4. **Merge `feat/airport` into `main` and push.** A push to `main` deploys, so only with Steven's word. The `main` on GitHub has one
   commit this branch doesn't (`14b8bbe`, JourneyMate's case study, 19 Dec 2026), and the local `main` is behind it: update that
   first. The two merge without conflicts.
5. **Look at the live page**, and share the link once to see the new preview. Some sites keep the old picture for a while.

### Decisions

| # | Question | Recommendation, or decision |
| --- | --- | --- |
| **A1** | Taipei becomes a place, with flights. Change the "past tense only" rule? | **Decided: keep the past tense, drop "backdrop".** The words say arrival and look back, never a trip home |
| **A2** | How does the ferry get under the bridge? | **Decided: lower all the water to −7 m.** The alternative, a raised deck, needs ramps that don't fit |
| **A3** | Where does the tour start? | **Decided: at E.SUN in Taipei**, 13 steps |
| **A4** | How does the plane leave the stand? | **Decided: the tug pulls it forward.** A pushback like the clip needs it to face the terminal, so the camera would see its tail |
| **A5** | Where does The Star go? | **Decided: the north-west corner**, on E.SUN's and StarLens's old lots |
| **A6** | Is losing the pontoon and the Riverwalk in Explore all right? | **Decided: yes**, for the walk across the bridge |

### References

**Read for this plan:**

1. Suvittawat and Soh, *Computer Vision-Based Airport Turnaround Monitoring…*, Sensors 2026, 26(13), 4231: https://www.mdpi.com/1424-8220/26/13/4231
2. Pushback, order of events: https://en.wikipedia.org/wiki/Pushback_(aviation)
3. Steven's recording, 19 Dec 2026 (the LinkedIn clip; not in the repo)
4. Steven's photos of Queen's Wharf and the Story Bridge, and his marked-up screenshot, 22 Dec 2026 (not in the repo)
5. Airports 3D, a live three.js model of San Francisco airport with pushback and taxiing; the closest existing work: https://discourse.threejs.org/t/airports-3d-a-live-3d-model-of-sfo-with-the-real-planes/99290
6. Story Bridge: https://en.wikipedia.org/wiki/Story_Bridge
7. Songshan Airport, runway 10/28: https://en.wikipedia.org/wiki/Songshan_Airport
8. Brisbane Airport, runways 01/19: https://en.wikipedia.org/wiki/Brisbane_Airport
9. 737-800 dimensions: https://en.wikipedia.org/wiki/Boeing_737_Next_Generation
10. three.js `BatchedMesh`: https://threejs.org/docs/pages/BatchedMesh.html
11. React Three Fiber, scaling and pitfalls: https://r3f.docs.pmnd.rs/advanced/scaling-performance · https://r3f.docs.pmnd.rs/advanced/pitfalls
12. `WEBGL_multi_draw`: https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_multi_draw
13. *The Making of "The Aviator"*, a low-poly plane from primitives (old three.js API): https://tympanus.net/codrops/2016/04/26/the-aviator-animating-basic-3d-scene-threejs/

**From search summaries; the pages themselves weren't opened:**

14. Queen's Wharf, the complex and its Sky Deck: https://en.wikipedia.org/wiki/Queen%27s_Wharf,_Brisbane
15. Howard Smith Wharves, under the Story Bridge, and its ferry terminal: https://howardsmithwharves.com/location · https://www.adrianschrinner.com.au/media-announcements/new-citycat-service-makes-waves-at-howard-smith-wharves/
16. Tower heights, Queen's Wharf Tower 253 m and The Star Grand 166 m: https://www.skyscrapercenter.com/building/the-star-grand-hotel-brisbane/27178
17. TaxiBot, a tug that takes planes to the runway: https://en.wikipedia.org/wiki/TaxiBot · https://www.theregister.com/2025/07/07/airbus_taxibot/
18. Story Bridge spans and truss height, Queensland Heritage Register: https://apps.des.qld.gov.au/heritage-register/detail/?id=600240

**Found but not read** (the pages blocked or exceeded the fetch tool; nothing above rests on them):

- Boeing's 737NG airport planning manual, with the official servicing layout and turnaround chart: https://www.boeing.com/content/dam/boeing/v2/airports/acaps/737NG_REV_C.pdf
- SKYbrary on pushback: https://skybrary.aero/articles/pushback
- Schiphol's Deep Turnaround, a real apron timeline: https://www.schiphol.nl/en/aviation-solutions/deep-turnaround-how-does-it-work

---

## 15. Background music (23 Dec 2026)

Steven asked for background music in the style of a board game, free to turn on and off, then listened to a demo page and
approved the tune. Live since the same day (77ce5b0); the volume slider followed, also at Steven's request.

**What it is:** one original tune, 32 bars (AABA), in two arrangements that follow day and night:

| | Tempo | Once through | Instruments |
| --- | --- | --- | --- |
| **Day** | 132 bpm | 58 s | Marimba, whistle, plucks, woodblock, a run of coins on the glockenspiel |
| **Night** | 88 bpm | 87 s | Vibraphone, electric piano, walking bass, a low whistle for the bridge |

It is synthesised live with Web Audio, as the crossings' sound is. Nothing to license, no audio file.

**How it behaves:**

- **Off on every visit**, until the button beside day and night is pressed (WORLD.md §10). The choice isn't remembered.
- **The volume slider** is there while the music is on: beside the button, or under it on a phone, where the row is full. It starts at
  75 (`START_VOLUME`) and is kept while the page is open. A drag gives the keyboard back, so the arrows walk again.
- **It pauses** while the tab is behind another or the scene is scrolled out of view, and while a film plays with its sound on. A
  muted film leaves it playing.
- **Day or night** swaps the arrangement at the bar it had reached.
- **If its file doesn't arrive,** the button goes back to off.

**Where things are:**

| File | What |
| --- | --- |
| `music.ts` | The score, the instruments, the two arrangements and the player. `LOUDEST` is the gain at full volume. 2.9 kB gzipped, loaded on the first press |
| `useMusic.ts` | The switch: when it should be playing, and the films |
| `Scene.tsx`, `ui.tsx` | The button, and `VolumeSlider`. On a phone the row's gaps are 4 px so that it fits at 375 px; narrower, the links go above the buttons |

**Two traps:**

- **An envelope's gain starts at 0** (`gain.value = 0`), as well as at its first event. Without it, a note that lands exactly on a sample
  lets one sample through at full level, which is heard as a click.
- **The `AudioContext` is made inside the press,** before `music.ts` is loaded. Safari refuses one made after a wait.

**Measured on the dev server, headless Chrome on Steven's Mac:** scheduling a bar takes at most 0.9 ms; 60 fps with the CPU slowed 4×, with
the music on or off; no clipping (peak 0.78, so 0.94 at full volume), no clicks. Rendering it takes about 8% of one core. The first press holds the page for about 0.15 s
while the browser opens the sound device; later presses take under 1 ms.

**Not tested:** a real iPhone or Android phone, or Safari. An iPhone on silent plays nothing, which is what the switch is for.
