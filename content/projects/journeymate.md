---
title: JourneyMate
category: Full-Stack
order: 7
img: /projects/JourneyMate.jpg
summary: A travel planner in two forms. First a web app prototype with an AI token system, then a Claude Code skill that reuses its planning rules to build a real itinerary page.

tech:
  - JavaScript
  - HTML/CSS
  - Token Logic
  - UI Design
  - Claude Code Skill
  - Python

status:
  label: Interactive Prototype
  tone: blue

demo: https://stevensu04.github.io/journeymate/
repo: https://github.com/stevensu04/journeymate

meta:
  - label: My Role
    value: Full Stack Engineer
  - label: Context
    value: UQ Ventures Program
  - label: Architecture Feature
    value: Vanilla JS Logic, Token-Gate Economy
    mono: true
    wide: true
  - label: Second Form
    value: Claude Code skill · SKILL.md + Python renderer, no network
    mono: true
    wide: true
  - label: Design
    value: One editorial style for both forms · system fonts, light and dark
    mono: true
    wide: true

problem: |
  Travel planning is fragmented across 5+ platforms, leading to an estimated 80% increase in
  app-switching fatigue.

solution: |
  A one-stop platform featuring a gamified AI token system that provides real-time adaptive
  guidance during disruptions. That first form is a front-end prototype: sign-in is mocked and the
  data is demo data in the browser. I later turned its planning rules into a Claude Code skill, so
  an AI agent can plan a real trip. Both are described below.

callouts:
  - section: problem
    tone: purple
    quote: true
    body: |
      JourneyMate eliminates app-switching fatigue by integrating fragmented travel data into a
      single adaptive interface.
  - section: solution
    tone: green
    icon: "🪙"
    title: "Technical Highlight: Token Economy"
    body: |
      Developed a gamified logic where users earn tokens via daily check-ins to handle AI query
      costs efficiently.
  - section: solution
    tone: blue
    icon: "🧭"
    title: "From app to skill"
    body: |
      The app's suggestion cards (weather backups, rush-hour timing, budget, local picks) were the
      useful part, but a prototype with demo data cannot plan a trip you would really take. So the
      skill takes those rules, lets an AI agent apply them to your dates and budget, and turns the
      result into a phone page in the same style as the app. It does not include the token economy.
      Instructions for the skill are further down the page.
  - section: solution
    tone: amber
    icon: "✒️"
    title: "Redesign: one look for both forms"
    body: |
      The first version used the usual rounded cards, gradients and emoji, so it looked like many
      other AI-built apps. I redesigned the app and the trip page together in an editorial style:
      serif headings, thin rules instead of cards, one terracotta accent and a dark mode. It uses
      the phone's own fonts, so the trip page still needs no network. The trip page also gained a
      strip of days and an "Up next" card that shows the next stop on the day you are travelling.

# Step-by-step instructions, shown on the case study page under "Use the JourneyMate skill".
guide:
  eyebrow: Part 2 · The Claude Code skill
  heading: Use the JourneyMate skill
  intro: |
    Tell Claude where you are going, on which dates, and what you can spend. It plans every day and
    gives you one web page for your phone: stops to tick off, a rain plan, a budget tracker, local
    tips and a packing list. During the trip it opens on today and shows your next stop first. The
    page works offline.
  compare:
    heading: How this differs from the app above
    intro: |
      The skill is the app's second form, not the same product. Both come from the same planning
      rules, but you use them very differently.
    left:
      title: Part 1 · The app (prototype)
      points:
        - You plan the trip yourself in the browser.
        - Demo data stored in your browser, and a mocked sign-in.
        - Suggestion cards and a token economy that meters the AI.
        - Best for seeing the product idea and its screens.
    right:
      title: Part 2 · The skill
      points:
        - Claude plans the trip from your dates and budget.
        - Your trip becomes a plan file and one offline web page.
        - The same rules, applied for real, with no tokens or sign-in.
        - Best for planning a trip you will actually take.
  requires: Claude Code and Python 3. JourneyMate needs no account, API key or extra packages.
  example:
    label: See a finished trip first
    url: https://stevensu04.github.io/journeymate/examples/brisbane-weekend.html
  steps:
    - title: Install the skill (once)
      body: |
        Download the repository, then copy its skill folder into Claude Code's skills folder. If
        Claude Code is already running, start a new session so it picks the skill up.
      command: |
        git clone https://github.com/stevensu04/journeymate.git
        mkdir -p ~/.claude/skills
        cp -r journeymate/skill/journeymate ~/.claude/skills/
    - title: Ask for a trip
      body: |
        Open Claude Code in any folder and describe the trip. Give it three things: where, which
        dates, and your budget per person. If one is missing, Claude asks once. You can also add
        arrival and departure times, interests and where you are staying. To call the skill by
        name, start with /journeymate.
      prompt: |
        Plan a 3-day Brisbane trip for two, 18 to 20 December 2026, about $170 a day each. We land
        around noon on Friday and fly out at 5pm on Sunday. We like galleries and good food.
    - title: Read Claude's reply
      body: |
        Claude saves two files in the folder you are in: a .json file with the plan and a .html file
        with the page. Its reply summarises each day, shows the planned cost against your budget,
        says which prices it checked and which are estimates, and lists the assumptions it made.
        Correct anything that is wrong.
    - title: Open the page on your phone
      body: |
        Double-click the .html file to preview it on your computer. To use it on the trip, send the
        file to your phone (AirDrop, or email it to yourself) and open it. It works offline once
        opened. On iPhone, Safari's Share menu has Add to Home Screen, which makes it feel like an
        app. Ticks and expenses are saved on that device.
    - title: Change the plan by chatting
      body: |
        Ask for changes in plain words. Claude edits the same trip file rather than starting over,
        so open the new page in the same browser and the ticks and expenses you saved are kept.
      prompt: |
        Swap day 2 for something indoors, and find a cheaper dinner on Saturday.
  result:
    heading: What you get
    intro: |
      One page with four tabs: Plan, Budget, Tips and Pack. These are screenshots of the Brisbane
      example at phone size, taken on the morning of its first day with two expenses logged.
    screens:
      - src: /projects/journeymate/skill-plan.webp
        alt: The Plan tab of the Brisbane long weekend on its first day. A dark header reads Arrive and the South Bank galleries, a strip of days has Friday 18 selected, an Up next card shows Arrive at Brisbane Airport in 40 minutes with a Mark done button, and the day's stops follow with tick boxes.
        title: Plan
        caption: Pick a day from the strip. During the trip it opens on today, with an Up next card for the next stop. Each stop has a time, duration, estimated price and a tick box, most have a map link, and each day has a rain plan.
      - src: /projects/journeymate/skill-budget.webp
        alt: The Budget tab showing a $510 budget, $443.50 planned and $466 left, spending bars for food and transport, the expense form, and two logged expenses, Lunch at South Bank $24 and Airtrain $20.
        title: Budget
        caption: Planned cost against your budget. Log what you actually spend, and it is totalled by category.
      - src: /projects/journeymate/skill-tips.webp
        alt: The Tips tab showing short local tips for the trip.
        title: Tips
        caption: A few short local tips for the trip. The Pack tab holds a packing checklist.
  notes:
    - Prices marked "est." are estimates. Claude only treats a price as checked if it looked it up in that session, so check opening days and prices before you book.
    - Your budget is per person and covers accommodation, meals, tickets and local transport. If you give a daily budget, the trip from home and back is not included. If you give a total, it is.
    - Claude keeps the planned total under 90% of your budget, so there is room for snacks and small fares it did not list.
    - Every day has a rain plan that names a specific indoor place nearby.
    - Brisbane, the Gold Coast, the Sunshine Coast (including Noosa) and Cairns come with 38 hand-picked places. Other destinations work too, from Claude's own knowledge, and from web search if your Claude Code has it.
    - Do not put passport numbers or booking references in your request. The page is a plain file that is easy to share.
    - If the page is not produced, run the renderer yourself to see what is wrong with the plan file, replacing brisbane-weekend.json with your own file name. The command is python3 ~/.claude/skills/journeymate/render.py brisbane-weekend.json.

gallery:
  - src: /projects/journeymate/app-screens.jpg
    alt: Three phone screens from the JourneyMate app. Trips lists four upcoming trips with a countdown for each. The Brisbane trip page shows $120 per day, a $360 budget and $260 spent, then its stops. The Ask sheet shows a local suggestion with 22 tokens and an Apply for 1 token button.
    caption: Part 1, the app, with demo data. Trips, a trip's page, and Ask, where a suggestion costs a token to apply.

# The project's card in /world (WORLD.md §7, §8). Title, status and URLs come from the fields above.
world:
  zone: park
  link: demo
  linkLabel: Open the demo
  card: |
    Travel planning is spread across five or more apps. JourneyMate puts it in one, with a token
    economy — you earn tokens by checking in daily, and they meter what the AI costs to run. Vanilla
    JavaScript, built in the UQ Ventures program.
---
