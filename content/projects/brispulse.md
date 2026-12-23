---
title: BrisPulse
category: Product & Research
order: 5
# Concept first (2026 capstone, team of 5); rebuilt and deployed as a live product in November 2026;
# Ride Mode added in December 2026. Every image is a real capture of the deployed app or its replay
# page, taken 23 Dec 2026. Figures come from the BrisPulse repo's README, roadmap and CI.
img: /projects/brispulse/ride-story-bridge.webp
summary: Live public transport for South East Queensland, with a 3D Ride Mode that follows one real ferry or bus. It shows what is running, how late it is predicted to be and how fresh the data is, using TransLink's open real-time feeds.

tech:
  - Python
  - FastAPI
  - React
  - TypeScript
  - MapLibre GL
  - Three.js
  - Blender
  - GTFS-Realtime (Protobuf)
  - PostgreSQL
  - Docker
  - GitHub Actions

status:
  label: Live · Deployed
  tone: green

# Live URL and public source. Both work today.
demo: https://brispulse.onrender.com
repo: https://github.com/stevensu04/brispulse

meta:
  - label: My Role
    value: Designer and developer. The concept was a team project; the build is my own, with AI coding assistants used for implementation and review.
    wide: true
  - label: Origin
    value: UQ DECO7380 capstone concept · team of 5 · Semester 1, 2026
  - label: Build
    value: Dashboard in November 2026 · Ride Mode in December 2026
  - label: Built
    value: Live overview, vehicle map, routes, trips and alerts, with data freshness on every view. Ride Mode in 3D, with a replay page of two recorded CityCat trips.
    wide: true
  - label: Built, switched off
    value: Stored history in PostgreSQL. It is written and tested, but the free host runs without a database.
    wide: true
  - label: Not built
    value: Trends and route statistics, which need that history, and the crowd-aware routing from the concept
    wide: true
  - label: Hosting
    value: Free tier, US$0 a month. The live app sleeps when idle and takes about half a minute to wake. The replay page has no server to wake.
    wide: true

problem: |
  Timetables say when a service should run, not whether it is running now or how late it is likely
  to be. Existing mapping tools mostly optimise travel time. The capstone started from a related
  question: how crowded and uncertain a station exit or a narrow pedestrian corridor feels. On board,
  the questions change again: where am I, when do I get off, and can I trust this dot when the signal
  drops?

solution: |
  BrisPulse collects TransLink's three real-time feeds (vehicle positions, trip updates and service
  alerts), checks each record against the published timetable, and shows the result as a live
  dashboard and map. From the map, Ride Mode follows one vehicle in 3D. It shows the next stop, the
  stops left, the arrival time with a range, and which side to look for a landmark. Every figure
  carries how fresh its data is. A value that cannot be given is shown as unavailable, never as zero.

callouts:
  - section: problem
    tone: blue
    title: "Concept dropped: crowd and routing features"
    body: |
      The capstone's crowding score and calmer-route guardrails needed data that TransLink's public
      feeds do not contain: no occupancy, and no gate or Wi-Fi counts. They are not in the built product.
  - section: solution
    tone: blue
    title: "Placing a vehicle between reports"
    body: |
      A position report is typically 26 seconds old when it arrives, and it carries no speed or
      direction. So the app snaps each report to the route, then moves the vehicle along it using
      TransLink's predicted arrival times until the next report comes in.
  - section: solution
    tone: blue
    title: "Saying so when it is guessing"
    body: |
      After 90 seconds without a report, the label changes from LIVE to ESTIMATED, the vehicle turns
      see-through and the arrival range widens. After 10 minutes with no report or prediction it
      becomes STALE, and the vehicle stops.
  - section: solution
    tone: blue
    title: "A replay that needs no server"
    body: |
      A sleeping free server makes a poor first impression. Two recorded CityCat trips play from
      static files instead, through the same code as a live ride, and are labelled REPLAY throughout.
  - section: solution
    tone: blue
    title: "A bug only the phone showed"
    body: |
      On an iPhone 13 Pro, the camera swung in among the city towers at Riverside and lost the ferry,
      because the published route line bends in to each wharf. The ferry camera now follows a 500-metre
      stretch of the route, which cut its swing near stops from 136 degrees to 15 (median).
  - section: solution
    tone: amber
    title: "Predictions, not measurements"
    body: |
      Delays are TransLink's predictions for each trip's next stop, not measured arrival times. The
      dashboard says so, and it makes no on-time performance claim.
  - section: result
    tone: amber
    title: "Not yet"
    body: |
      The live app stores no history, so it shows no trends. The delay figures have not been checked
      against measured arrivals. Ride Mode has been tested on recorded trips and on a phone, but not
      yet on board a moving ferry.

result: |
  Across six recorded CityCat trips, the estimated position was a median of 28.5 m away from where the
  ferry next reported itself, and within 90.4 m nine times out of ten. My targets were 40 m and 120 m. Buses are
  less exact: 56.5 m and 168 m over seven trips. On an iPhone 13 Pro, the 3D view read 60 fps at every
  check in a 31-minute replay. In a Monday-morning snapshot, 99.8% of the 85,008 stop predictions
  checked agreed with the published timetable. The code has 463 backend and 251 frontend tests, which
  run on every push, and a daily check of the live site.

# Ride Mode, shown on the case study page as its own section with the replay link.
guide:
  eyebrow: Part 2 · Ride Mode
  heading: Ride a CityCat in 3D
  intro: |
    Ride Mode is for someone on board, or anyone curious from somewhere else. The camera follows one
    vehicle along its real route through a 3D Brisbane. The quickest way to see it is a recorded trip:
    no app, no sign-up and nothing to wake.
  example:
    label: Play a recorded ride
    url: https://stevensu04.github.io/brispulse/replay.html?trip=citycat-1
  steps:
    - title: Start with Ride 1
      body: |
        This is a real F1 CityCat trip, recorded on 29 November 2026. It starts as the ferry crosses to
        South Bank. A card says the Wheel of Brisbane is on your right, the camera turns to it, and the
        card goes once the Wheel is in view. Story Bridge comes about 18 minutes later, or under 5
        minutes at 4× speed.
    - title: Switch to Ride 2 and watch the signal drop
      body: |
        Soon after the start, TransLink's feed really did go quiet for 265 seconds. About two and a half
        minutes in, the label changes from LIVE to ESTIMATED. The ferry keeps moving, and the arrival
        range widens until reports come back.
    - title: Then ride one that is running now
      body: |
        Open the live app, go to the map, tap a vehicle and choose Ride. If you pick your stop from the
        list, it tells you when there are two stops to go and when yours is next.
  result:
    heading: What you see
    intro: |
      Three moments from the two replays at phone size, captured on 23 December 2026.
    screens:
      - src: /projects/brispulse/phone-wheel.webp
        alt: Ride Mode on a phone. A CityCat crosses the river towards the South Bank stop with the Wheel of Brisbane ahead on the right. A green label reads LIVE, and the panel below shows next stop South Bank in 200 metres, 12 stops left, arriving 16:52 plus or minus 30 seconds, 2 minutes early.
        title: Live
        caption: The camera has turned so the Wheel of Brisbane is in view. The panel gives the next stop, the stops left and the arrival time with its range.
      - src: /projects/brispulse/phone-story-bridge.webp
        alt: Ride Mode on a phone. The CityCat heads for Story Bridge, a dark steel truss across the river, under a card that reads Story Bridge, ahead. The next stop is Howard Smith Wharves in 350 metres.
        title: Landmark ahead
        caption: The card says ahead, then overhead as the ferry passes under Story Bridge.
      - src: /projects/brispulse/phone-estimated.webp
        alt: Ride Mode on a phone during a signal gap. An amber label reads ESTIMATED, no report for 2 minutes, position estimated. The ferry is see-through, and the arrival at Teneriffe reads 17:30 plus or minus 1 minute, 3 minutes late.
        title: Signal lost
        caption: No report for two minutes. The ferry turns see-through, and the range has grown from ±30 seconds to ±1 minute.
  notes:
    - Arrival times are TransLink's predictions. The range beside them is my own estimate, and it widens as the last report gets older.
    - Stop alerts show only while the page is open.
    - If a device is too slow for 3D, the view changes to a flat map and keeps following the vehicle.
    - Vehicles are drawn larger than life so they are easy to find on a phone.
    - Just after some city wharves, tall buildings can hide the ferry for a few seconds.
    - The live app can take about half a minute to wake if nobody has used it for a while.

gallery:
  - src: /projects/brispulse/live-map.webp
    alt: The BrisPulse live map of Brisbane and its surrounds with 314 vehicles as dots. Blue dots are early, dark dots are within the normal band, red dots are late, and hollow dots have no prediction. Filters across the top choose bus, train, ferry or tram.
    caption: The live map on a Wednesday night, with 314 vehicles reporting. Colour shows how early or late each trip is predicted to be.
  - src: /projects/brispulse/live-overview.webp
    alt: The BrisPulse overview page. It shows 314 vehicles reporting, 240 trips running, a median predicted delay of 1 minute late and 15 active alerts, then a bar of early, within band and late trips, and a table by mode.
    caption: The overview at the same moment. The line under the heading says how old the vehicle data is.

mediaCredit: >-
  Transport data from Translink, State of Queensland (CC BY 4.0). Maps from OpenFreeMap and OpenMapTiles, with data from
  OpenStreetMap contributors. I modelled the Wheel of Brisbane by hand in Blender; Story Bridge was built by a Blender script
  written with an AI assistant. BrisPulse is independent and not affiliated with or endorsed by Translink.

# The project's card in /world (WORLD.md §7, §8). Title, status and URLs come from the fields above.
world:
  zone: transit
  link: projects
  linkLabel: Read the case study
  card: |
    Transit apps show the timetable, not whether the bus is actually late. I built a live dashboard on
    TransLink's real-time feeds: where vehicles are, how late they are predicted to be, and how old the
    data is. It keeps no history yet, and the crowd-aware routing from my capstone is not built.
---
