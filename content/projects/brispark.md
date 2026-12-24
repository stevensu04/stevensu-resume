---
title: BrisPark
category: Product & Research
order: 6
# Began as ParkEase, a Figma prototype by a team of three (UQ DECO7250, 2025); rebuilt from scratch and
# deployed as a live site in December 2026. /projects/parkease redirects here (next.config.ts).
# Every image is a real capture of the deployed site, taken 24 Dec 2026. Figures come from the BrisPark
# repo's data files, tests and README. The prototype's survey figures are not carried over.
img: /projects/brispark/compare.webp
summary: Compares parking near your destination, park & ride and public transport for one trip in South East Queensland, and shows how long each takes and what it costs.

tech:
  - React
  - TypeScript
  - Vite
  - MapLibre GL
  - Transitous API
  - Vitest
  - GitHub Actions

status:
  label: Live · Deployed
  tone: green

# Live URL and public source. Both work today.
demo: https://brispark.vercel.app
repo: https://github.com/stevensu04/brispark

meta:
  - label: My Role
    value: Designer and developer. The first prototype was a team project; the build is my own, with AI coding assistants used for implementation and review.
    wide: true
  - label: Origin
    value: ParkEase, a Figma prototype · UQ DECO7250 · team of 3 · 2025
  - label: Build
    value: Live site in December 2026
  - label: Built
    value: Trip comparison, street parking search with prices and limits, park & ride steps, hand-checked prices for UQ St Lucia and Toowong Village, and links to live services on BrisPulse
    wide: true
  - label: Not built
    value: Live counts of free spaces, booking, payment and driving directions
    wide: true
  - label: Hosting
    value: A static site with no server of its own to wake or pay for. A daily job checks the parking data and publishes it only if the tests pass.
    wide: true

problem: |
  Before driving into Brisbane, most of the decision is a guess: which street has space, what the stay
  will cost, whether the time limit covers it, and whether the train would have been easier. The answers
  exist, but in separate places: the council's meter data, a car park's own price page, Translink's
  timetable. Putting them side by side for one trip takes work, and once you are driving it is too late
  to look.

solution: |
  Enter where you are going, when, and for how long. BrisPark puts the three options side by side, each
  with the same five facts: total time, cost, walking, how hard it is to park, and what kind of data that
  rests on. It names the cheapest and the fastest but does not choose for you. Street parking covers 616
  paid zones in inner Brisbane; park & ride covers 150 sites across the region. If you choose to ride,
  it links to the same route on BrisPulse, my live transport map.

callouts:
  - section: problem
    tone: blue
    title: "One street, two prices"
    body: |
      On Hope St in South Brisbane, one stretch charges $4.50 an hour and another $6.85. For a Wednesday
      morning in January, the council's forecast gives both the same rating: its easiest.
  - section: problem
    tone: blue
    title: "Concept dropped: live space counts"
    body: |
      The ParkEase prototype assumed sensors and AI cameras that track free spaces. I found no public source
      of live spaces that covers the region, so BrisPark uses the council's hourly forecast, and says so.
  - section: solution
    tone: blue
    title: "A stay is not a parking time"
    body: |
      Three hours at a place 11 minutes' walk away means 3 h 22 min in the space. Checking only the three
      hours would send someone to a 3-hour zone and a fine, so every price and limit includes the walk
      there and back.
  - section: solution
    tone: blue
    title: "The council's dates were swapped"
    body: |
      In the current forecast file, days 1 to 12 of each month have the day and month exchanged. The build
      repairs them only if the result is exactly one calendar quarter. Otherwise it stops and keeps the last
      good data.
  - section: solution
    tone: blue
    title: "Signs before forecasts"
    body: |
      The forecast still looks normal in the hour a tow-away clearway begins. So limits, bans and meter
      hours are checked first, for the whole time the car is parked. A zone whose sign text is not fully
      understood is never suggested.
  - section: solution
    tone: amber
    title: "A forecast, not a promise"
    body: |
      "Usually easy" is the council's model of a typical hour, not a count of empty spaces. Drive times
      leave out traffic, and fuel and tolls are not included. The site says all of this next to the results.
  - section: result
    tone: amber
    title: "Not yet"
    body: |
      BrisPark has not been tested with drivers, and I have not compared its forecasts with real streets.
      Testing it with people is the next step.

result: |
  One example, checked on 24 December 2026: Kallangur to South Bank for three hours on a Wednesday morning.
  Parking nearby takes 43 minutes and costs about $11.62. Park & ride takes 1 h 4 min and costs $1.00 in
  fares, so it saves about $10.62 for 21 more minutes. The code has 202 automated tests, which run on every
  push and again on each day's new data before it goes live.

gallery:
  - src: /projects/brispark/street-parking.webp
    alt: BrisPark's street parking page for South Bank Parklands. It says 11 streets fit this trip, then lists Sexton St in Highgate Hill at about $11.62, usually easy, an 11 minute walk with a 4-hour limit, and Russell St at about $14.85, beside a map with numbered markers.
    caption: Street parking for the same trip. Only streets that allow the whole stay are listed, and you can sort them by easiest, cheapest or closest.
  - src: /projects/brispark/park-and-ride.webp
    alt: BrisPark's park and ride page. A timeline starts with leaving at 8:25 am, a 12 minute drive to Carseldine park 'n' ride, 5 minutes to park, a walk to the station, then two trains and a walk to South Bank Parklands, beside a map of the northern suburbs.
    caption: Park & ride, step by step. It only considers car parks in the first half of the drive.
  - src: /projects/brispark/uq-prices.webp
    alt: BrisPark's prices for eight hours at UQ St Lucia. Blue zone is $6.15 for students and $11.00 for visitors, grey zone $8.65 and $15.45, red zone $25.83 and $34.58. A label reads Checked 24 Dec 2026.
    caption: The council's data has no paid zones near UQ St Lucia, so I copied the prices from the official page by hand. Each shows the date it was checked.
  - src: /projects/brispark/phone-compare.webp
    alt: The BrisPark comparison on a phone. Under the sentence Park and ride saves about $10.62 and takes about 21 minutes longer than parking nearby, the first card shows parking on Sexton St with its time, cost, walk, difficulty and data type.
    caption: The comparison on a phone. One sentence sums up the trade-off, then the options stack.

mediaCredit: >-
  Parking data from Brisbane City Council (CC BY 4.0). Trip times from Transitous, using Translink's published timetable.
  Maps from OpenFreeMap and OpenMapTiles, with data from OpenStreetMap contributors. BrisPark is open-source and
  non-commercial. It is independent, and not affiliated with or endorsed by Translink, Brisbane City Council or
  The University of Queensland.

# The project's card in /world (WORLD.md §7, §8). Title, status and URLs come from the fields above.
world:
  zone: parkride
  link: demo
  linkLabel: Compare a trip
  card: |
    Is it worth driving into Brisbane, or is the train the better deal? I took a Figma prototype three of
    us designed and rebuilt it as a live site that prices parking, park & ride and public transport for
    the same trip. It works from the council's forecast, so it can't tell you which bays are empty.
---
