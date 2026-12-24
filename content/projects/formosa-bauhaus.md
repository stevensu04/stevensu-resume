---
title: Formosa Bauhaus
category: Full-Stack
order: 0
# Flagship since 16 Nov 2026: the largest, most complete build here. Only one project should carry
# `featured: true` at a time (Eco Router held it before).
featured: true
# A frame from 0:02 of the team's showcase film: the avatar walking into the FORMOSA shopfront.
# Also the film's poster. Recognisable at card size, which a console screenshot is not.
img: /projects/FormosaBauhaus.jpg
summary: A walkable 3D store built from single product photos, which tells shoppers how much of each model was actually photographed and how much the AI invented.

# Team stack (src/frontend, src/backend, src/Cloud). Steven's own work is spelled out in
# `solution` and the callouts — keep that split honest; six people built this. Checked against
# `git log` and the team README's ownership table on 16 Nov 2026.
tech:
  - React
  - TypeScript
  - Three.js
  - FastAPI
  - PostgreSQL
  - AWS
  - Meshy API

# Supervisor-nominated, selected 16 Nov 2026, and won the Smart Tech Award on 27 Nov 2026
# (certificate signed by the Executive Dean of EAIT; the on-stage slide read "Electrical
# Engineering & Computer Science · Smart Tech Award · Partnered by Optiver"). Optiver partnered
# the award; it isn't named on the certificate, so never write "Optiver Award" or imply a job link.
status:
  # Short on purpose: the badge is 10px uppercase type over the card image, and the full award
  # name wrapped it onto two lines, 303px wide inside a 319px card. The whole name, the school and
  # the partner live in the `Recognition` meta below.
  label: Winner · UQ Illuminate 2026
  # Amber is reserved for a judged prize — the only amber badge on the site, so it does not read
  # as just another deploy status in the same green as "Live" and "Shipped in Production".
  tone: amber
  icon: award

# Repo is private to the course org (Studio3Build-2026s2) and has six authors — no public link.
# `demo` is the team's lightweight public deployment (live 30 Nov 2026, HTTPS, own domain; it
# replaced the old plain-HTTP EC2 address). It keeps as many features as the team could, but it is
# the team's, so it can go away: re-check with `npm run check:links`. The film is the fallback.
demo: https://3dstore.tech/storefront

meta:
  - label: My Role
    value: Full-Stack Developer
  - label: Context
    value: UQ DECO7381 Capstone (Part 2) · team of 6
  # Few readers will know the event, so the value says what it is.
  - label: Recognition
    value: Winner of the Smart Tech Award (Electrical Engineering & Computer Science, partnered by Optiver) at UQ Illuminate 2026, the industry-judged end-of-year showcase of UQ's School of EECS and School of Architecture, Design and Planning. Nominated to exhibit by our supervisor.
    wide: true
  - label: Timeline
    value: Semester 2, 2026 · submitted 23 Oct · showcased 26 Oct · award 27 Nov
    badge: green
    wide: true
  - label: Architecture
    value: React · Three.js · FastAPI · PostgreSQL · AWS (EC2, RDS, S3) · Meshy
    mono: true
    wide: true
  - label: Live Demo
    value: Walk through the store at 3dstore.tech/storefront, a lightweight deployment that keeps as many features as the team could
    wide: true
  - label: Source
    value: Private course repository · code walkthrough on request
    wide: true

problem: |
  Single-image 3D generators turn one product photo into a full mesh, so most of what a shopper
  rotates was never photographed — it was inferred. Storefronts render that inference with the
  same authority as evidence, and neither the merchant nor the shopper can tell the difference.

solution: |
  Every generated model carries a grounding classification: which surfaces the merchant's
  photographs actually covered, and which the generator invented. A merchant uploads a photo, a
  seven-stage pipeline (cutout, Meshy generation, pose, grounding bake, texturing, optimisation,
  storage) turns it into a model, and the merchant reviews that grounding before publishing it to
  a walkable 3D store, where shoppers can switch to a view that keeps colour only where a
  photograph saw the product. In the fitting room, an AR mirror lays the garments from the bag
  over the shopper's live camera image or an uploaded photo; body tracking runs in the browser, so
  no image leaves the device, and the mirror says plainly that it shows drape on a reference body,
  not the shopper's size. My part: I joined the merchant console (Upload, Review, Inventory)
  to the live API and ran the first photo through it end to end; built the shopper's side of the
  store — sign-in with role-gated routes, picking a product up to turn it and read its
  photographed share, the bag and the footstep sound; fixed how accurately the AR mirror's
  garments follow the body; wrote the tool that moves finished products
  between deployments without paying for generation again; and wrote ADRs 008, 014 and 015, the
  Sprint 3 plan, and assembled the final team report.

result: |
  Submitted on 23 Oct and shown at the UQ showcase on 26 Oct, with 15 products published on the
  team's AWS deployment. Our supervisor then nominated it for UQ Illuminate 2026, where on 27 Nov
  it won the Smart Tech Award, partnered by Optiver. Three evaluators finished every storefront task; the bag and fitting-room
  counters that confused them were fixed before the code freeze. The shop assistant answered 16 of
  20 test questions correctly and invented no products. Not met: on the reference Android phone
  the store's 95th-percentile frame time stayed near 50 ms against a 22 ms target.

callouts:
  - section: solution
    tone: amber
    icon: "🪙"
    title: "Guarding a Shared, Paid AI Budget"
    body: |
      Each Meshy generation spends real credits from one shared account. I added a backend
      guard that checks the live provider balance and refuses to start a run below a reserve,
      replacing a per-machine placeholder budget that couldn't see what teammates had spent.

  - section: solution
    tone: blue
    icon: "🔍"
    title: "The First Run Through the Real Pipeline"
    body: |
      On 5 Sep I sent the first photo from the console through Meshy and back. That one run found
      that the optimise stage called the wrong npm package, proved that a retry resumes without
      paying for generation again, and showed a generation costs 15 credits, not the 30 the plan
      assumed.

  - section: result
    tone: green
    icon: "🧪"
    title: "What Testing Changed"
    body: |
      Paper-prototype participants couldn't read unlabelled tier icons, so the console I built
      gave every tier a permanent text label. In the retest, 4 of 5 participants read all three
      tiers, and all 5 rated the walkable store above flat product photos.

video:
  src: /projects/formosa/film.mp4
  caption: The team's 60-second showcase film — the walkable store, the photographed share of a product, the truth switch, fitting on 11 body types and the shop assistant.

gallery:
  - src: /projects/formosa/review-tiers.jpg
    alt: Merchant console Review screen. A cargo-pants model is coloured only where the photo saw it, beside a panel reading 23% grounded in your photo.
    caption: Review, in the merchant console I built. Before publishing, the merchant sees that 23% of this model was photographed, 59% was invented by the AI and 18% was never visible. The tier calculation is Kaike's.
  - src: /projects/formosa/storefront-truth-toggle.jpg
    alt: The same storefront shelf twice. On the left, products in full colour. On the right, colour remains only on the photographed surfaces.
    caption: The storefront's truth switch. The same shelf as sold (left), and with colour kept only where a photograph saw the product (right).
  - src: /projects/formosa/bag.jpg
    alt: The shopping bag panel open over the 3D garden, listing three garments with a total of $197.00 and a Try on everything button.
    caption: The bag (built with Kaike). Collect garments, then try everything on at once. Checkout is out of scope, and the panel says so.
  - src: /projects/formosa/ar-mirror.jpg
    alt: The fitting room's AR mirror. A webcam image of a person wearing a green polo shirt, cap and orange backpack overlaid from the bag, beside a panel reading Wearing 4 of 4.
    caption: The fitting room's AR mirror. Everything ticked in the bag is laid over the live camera image and follows the body, arms and legs. Tracking runs in the browser and nothing is uploaded.
  - src: /projects/formosa/architecture.jpg
    alt: C4 container diagram. A React app served by Nginx on one EC2 host, a FastAPI application, a generation worker, RDS PostgreSQL, private S3 and the Meshy API.
    caption: The deployed architecture. One EC2 host behind Nginx, with RDS PostgreSQL and private S3. The generation worker is off on the public deployment. Cloud work by Bob.
  - src: /projects/formosa/illuminate-award.jpg
    alt: Our exhibition desk at UQ Illuminate 2026. A monitor shows the walkable store, a laptop shows its garden, and an Illuminate Winner Smart Tech Award sign stands beside the award certificate.
    caption: Our stand at UQ Illuminate 2026 on 27 Nov, after the project won the Smart Tech Award (Electrical Engineering & Computer Science, partnered by Optiver).

mediaCredit: Film and screens from Team 41's build (DECO7381, The University of Queensland, 2026). Product photos from Vecteezy under its Free License. 3D product models generated with Meshy. Architecture diagram from the team's final report. People in the background of the AR mirror screenshot are blurred.

# The project's card in /world (WORLD.md §7, §8). Title, status and URLs come from the fields above.
world:
  zone: site
  link: projects
  linkLabel: Read the case study
  card: |
    Single-image 3D generators turn one product photo into a whole mesh, so most of what a shopper
    rotates was never photographed — it was inferred. Our storefront labels which surfaces came from
    evidence and which the AI invented. Team of six; I built the merchant console and the store's
    shopping flow, and joined them to the live backend.
---
