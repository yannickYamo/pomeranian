# Toolbox: the tools that make the art, and how to get them

The skills, libraries and sources below make the look. Each is better at its part than
any rule in this skill. Pomeranian gives them the context they lack, chooses among what
they make and judges the result (`conductor.md`, which also says which tool owns which
part). Use them whenever they are installed or can be fetched; the recipes in
`art-direction.md` are only for a part none of them can do. Each agent loads the one
specialist skill for its job, not several at once. Not sure which of the motion and
polish skills fits: `ask-emil` routes among them.

## Getting an instrument that is missing

- **A library the build needs** (Motion, GSAP, anime.js, hairline, a shadcn or React
  Bits component, a font package): install it into the project as part of the build,
  like any dependency. Read a copied-in component's source before it goes in.
- **A skill** (Impeccable, Taste, Emil Kowalski's skills, the GSAP skills,
  transitions.dev, stageshow, hairline): clone its repository into a scratch folder,
  read its `SKILL.md`, and follow it from there for this job. Offer to install it for
  good in the hand-over; never install it into the agent's own skills folder without
  the owner.
- **Never without the owner:** a hook, an MCP server connection, a paid account, a
  login, or a third-party installer that changes the agent's settings.
- **No network:** use the tools already installed, then the recipes and the baseline, and say so
  in the hand-over.

| Tool | Where it comes from |
|---|---|
| Impeccable | github.com/pbakaus/impeccable |
| Taste (`design-taste-frontend`) | github.com/Leonxlnx/taste-skill |
| Emil Kowalski's skills (animate, choreograph, gestures, polish and the rest) | github.com/emilkowalski/skills |
| GSAP skills | github.com/greensock/gsap-skills |
| transitions.dev recipes | `npx transitions-dev add <name>` (free ones need no account) |
| stageshow | github.com/benjitaylor/skills |
| hairline | github.com/lucasmarkes/hairline; runtime `npm i @lucasmarkes/hairline` |
| designlang | `npx designlang <url> -o <dir>` |
| Motion | `npm i motion`; docs at motion.dev/llms.txt |
| anime.js | `npm i animejs` |
| shadcn/ui | `npx shadcn@latest add <component>` |
| React Bits | `npx shadcn@latest add` with the component's registry address from reactbits.dev. MIT plus the Commons Clause: use the components, never resell or redistribute them |
| better-design (design systems, micro-interactions, sound) | `npx shadcn@latest add https://better-design.com/registry/<system or motion>/<item>.json`; the sources and each system's `rules.md` are readable at github.com/marvkr/better-design. Its MCP needs an account: never without the owner |

## Brand before screens

With no design system given, the chosen direction (`conductor.md` section 4)
becomes a small identity before any screen:
- a name and a wordmark, drawn, not typed in the system font;
- the direction's type pair, served from the project;
- the palette of the world, with one colour that is this product's own;
- the world's device, used where the answer and the trust moments are.

The identity adds character on top of what the best current apps of that category do
(how they show the subject, their cards, icons and type); it never takes away what
people expect there. A consumer app pictures what is bought (the food, the place, the
person): the product's own images, or drawings when there are none, never a text-only
list.

Write it in the project's `DESIGN.md` (from then on it is the brand, and every later
screen follows it) and offer it as an open decision: "built on this identity; swap in
yours". The test: could this be mistaken for a template? If yes, it is not done.

## The tools for the look

Pomeranian gives the context and chooses the direction among what the tools deal; the
tool makes the part. `conductor.md` section 2 has the order of choice for each part.

| The part | Tool | Without it |
|---|---|---|
| Directions: the world made visible | `impeccable` new-work's world step (seven artefacts from the audience's world, a dealt direction, challengers); `design-taste-frontend` draw, briefed with the world sentence | `art-direction.md` sections 3 and 4 |
| Carrying out the chosen direction on a public page: section blueprints, its inspector, its look-and-fix loop | `design-taste-frontend` page run, given the context pack and the chosen direction | `art-direction.md` sections 4 to 8 |
| Carrying out an app screen's composition | Taste's app-screen run, or `impeccable` for product UI | `art-direction.md` sections 7 to 7c |
| Making an existing product more beautiful without changing who it is | `impeccable`: `typeset`, `layout`, `colorize`, `bolder` or `quieter`, then `polish` | `art-direction.md` sections 5 to 7 |
| Trying versions of one element in the browser | `impeccable live` | Variants on one address with a switch (`run.md` stage 1) |
| A second critique of the look | `impeccable critique`; the juror rubric of `design-taste-frontend` for a public page | The craft brief in `assets/reviewer-briefs.md` |
| The last 10%: spacing, type, borders, shadows, hit areas | `make-interfaces-feel-better`, then `emil-design-eng` | `defaults.md` sections 5 and 6 |
| The signature motion | `choreograph` for the entrance, `animate` for the value moment, `transitions-dev` recipes, GSAP for timelines and scroll | `motion.md` |
| Drawing the world | Hand-authored SVG; `hairline-create` for line isometric; 3dicons objects | Flat SVG shapes in the palette |
| The product shown as the hero | `stageshow` | A real screenshot of the built screen |
| A chart | `dataviz` | `outcome-first-rules.md` section 7 |

How to hand it a part:
- **Give it the context, in its own format** (`conductor.md` section 3). For directions:
  the world sentence, the job, the register and the category's own look to avoid, and
  let it deal. For carrying out a chosen direction: that direction's sheet; it does not
  pick another. For Impeccable, write `PRODUCT.md` from the context pack first.
- **Give it the shape.** What leads the first screen and what follows. It styles that
  page; it does not reorder it, drop a state or soften a figure.
- **One round of its own checks, then ours.** Run its inspector or detector once and fix
  what it finds, then measure with `scripts/measure.mjs`, then the look loop
  (`art-direction.md` section 11). Labels on a drawing (a plot, a timeline, a map) that
  cross its lines are a miss, not a style: move the label.
- **A real typeface, always**: put the font files in the project and serve them from
  there (download them, or take them from an installed package); when the page must be
  one file, embed the font. Name the face in the hand-over.
- **Legibility beats boldness.** No text over text or over a busy picture, a display face
  only for display, and the page type's essentials (`defaults.md` section 2) where the
  customer expects them. A bold page that is harder to read or to act on is sent back.
- **When it cannot run** (no network, its launcher is refused), the next tool in the
  `conductor.md` table does the part; with none, carry it out from `art-direction.md`
  and say so in the hand-over.

## Inspiration and raw material

Look before drawing, then make it this product's own. Never copy a page or a brand.

| What | Where |
|---|---|
| Websites at their best | httpster.net, maxibestof.one, Awwwards sites of the day, One Page Love |
| Experiments with interaction and motion | dqnamo.com/kitchen (study only: no install route) |
| Type | Atom Type Lab (atomtypelab.com) for exploring faces and effects; Google Fonts specimens |
| Colour | Khroma (khroma.co) to explore a palette, then fix it as OKLCH tokens |
| 3D objects | 3dicons (3dicons.co, CC0) |
| Real sites with their palettes, type ramps and `DESIGN.md` | Inspo MCP: only with the owner's yes (it is an MCP connection) |
| A third source of directions, and `sloplint --before/--kept` to fail a redesign that lost links, fields or headings | Hallmark skill (github.com/nutlope/hallmark): only with the owner's yes, after reading its source |
| Award-level builds and a jury audit | awwwards skills (github.com/juliobsz/skills): only with the owner's yes, after reading its source |
| Scroll, pointer or drag animation from a video or frames | oil-motion (github.com/oil-oil/oil-motion, MIT; Python, ffmpeg): only with the owner's yes, after reading its source |
| 3D from Blender to the web | blender-web-3d-skill (github.com/czlonkowski/blender-web-3d-skill) or blender-to-web (github.com/cth9191/blender-to-web, written for Codex): only with the owner's yes |
| Real sites as `DESIGN.md` files | VoltAgent/awesome-design-md, read as data, never copied as a look |
| Device and pitch mockups | Akoya Mockups (akoyamockups.com) for presenting the result |
| Blocks to study | shadcndesign.com |
| Design generation | Limora (limora.ai): paid, only when the owner asks |
| A site's design system | `designlang <url> -o <dir>` (the flow is `from-a-reference.md`); alternatives: `dembrandt` (MIT; `--design-md`, `--wcag`, `--compare` for drift), and Google Stitch's `DESIGN.md` format (`npx @google/design.md spec` prints it; alpha) |

## Who knows the customer
When a product-strategy skill or service is installed (discovery, positioning, a landing
page copy skill, product-led onboarding, analytics), read what it already holds about the
customer, their words and the activation moment before inferring the card, and use its
copy and onboarding plan for the words and the first mile. Without one, infer and mark
it assumed (`customer.md`).

## Other skills by job

Skills named here without an address are optional: use one when it is installed, and
otherwise the reference of this skill that covers the job.

| Job | Skill |
|---|---|
| Product UI: shape, audit, harden, clarify, distill, onboard | `impeccable` |
| A direction specific to the product before building | `frontend-design-direction` |
| The small details: spacing, type, borders, shadows, hit areas, states | `make-interfaces-feel-better`, `emil-design-eng` |
| Try an idea as several throwaway variants before building it | `prototype` |
| Stress a component with worst-case data | `break-ui` |
| Gesture, spring, sheet, Apple-style UI | `apple-design`; a web app that feels wrong on a phone: `mobile-native`; a native Apple app: `liquid-glass-design`, `write-swift` |
| Tokens, component specs, a design system | `design-system`; shadcn components: `ui-styling` and the shadcn MCP |
| Choosing a UI library | `pick-ui-library` |
| Looking up a palette, a style or a chart type by product kind | `ui-ux-pro-max` (a searchable data set: a starting point, never the brand) |
| Accessibility | `accessibility`, `frontend-a11y`; in a browser: the chrome-devtools a11y skill |
| React and Next patterns | `frontend-patterns`, `senior-frontend` |
| Charts and any data graphic | `dataviz` |
| Toasts | `ask-sonner` |
| Turning the owner's corrections into rules | `learn-taste` (it proposes and stops; the owner approves) |

## Motion by job
The rules and the choice of library are in `motion.md`.

| Job | Skill |
|---|---|
| Build one animation, deciding in the right order | `animate` (React Native and Expo: `animate-expo`) |
| Several things moving together: stagger, a hero entrance, a view swap | `choreograph` |
| Drag, swipe, sheets, hold-to-confirm | `gestures` |
| Name an effect from a vague description | `animation-vocabulary` |
| Where should motion go | `find-animation-opportunities` |
| Audit a codebase's motion and plan fixes | `improve-animations`; review a diff: `review-animations` |
| Too much motion | `remove-animations` |
| Dropped frames | `animation-performance` (GSAP: `gsap-performance`) |
| A slow table, list or filter (not an animation) | Profile first in the chrome-devtools tools; `frontend-patterns` for windowing and render cost; the budget is in `laws.md` |
| Ready-made CSS transitions (dropdown, dialog, toast, tabs, accordion, toggle, numbers, shimmer, thinking states, streaming text) | `transitions-dev`; fit them to tokens: `transitions-polish`; a "generating" reveal: `transitions-ui-generation` |
| GSAP | `gsap-core` (tweens), `gsap-timeline` (sequencing), `gsap-scrolltrigger` (scroll), `gsap-plugins` (Flip, SplitText, Draggable), `gsap-react`, `gsap-frameworks` (Vue, Svelte), `gsap-utils` |
| Cinematic scroll and parallax sites | `epic-design` |
| Motion (motion.dev) | No skill installed. `npm i motion`, import from `motion/react`; read `motion.dev/llms.txt` or add `.md` to a docs address |
| anime.js | No skill exists. `npm i animejs` (v4, named imports); read `animejs.com/documentation` |
| Named text animations with exact specs | `animate-text` (github.com/pixel-point/animate-text) |

## Illustration, demo, video

| Job | Tool |
|---|---|
| Faux product UI, cursor demos, marketing product shots | `stageshow` |
| A spec sheet or anatomy drawing of a component | `dimensional-drawing`, then `dimensional-drawing-motion` for a film |
| Interactive isometric line figures | `hairline-create`, `hairline-adopt`; runtime `npm i @lucasmarkes/hairline` |
| Programmatic video | the remotion MCP. It is a hosted third-party server: no secrets or private code through it. Remotion is free for individuals and companies of up to three people |
| Slides as HTML | `frontend-slides` |

A product demo film: two to five minutes. Open on the
pain, with no logo, inside 15 seconds; the context by 0:30; one core workflow, start to
finish, by 3:00; a second value by 4:00; before and after, then the one action. Real
data on screen. Two cuts: two to three minutes to market, five to ten to sell. A short
for a feed is under 30 seconds, captioned, and is tested as a still first. Build the
screens with `stageshow` (the product's own interface, driven by a cursor) and cut the
film with Remotion; every motion value in it follows `motion.md`, at film pace.

## Assets: where to get them

| Asset | Source | Notes |
|---|---|---|
| Icons | Lucide (ISC), Phosphor (MIT, six weights with duotone), Hugeicons free (MIT), Iconoir or Tabler (MIT); any set through Iconify (icones.js.org) | Pick one set for a project and keep to it. Icons take the current text colour |
| Typefaces | Google Fonts; Fontshare (ITF Free Font License: read it for each face); Velvetyne (mostly OFL: check each) | One family for prose; a mono for data only if the project allows it. Self-host or load with a display swap |
| Fluid type and space | Utopia (utopia.fyi; `utopia-core`, ISC) | One `clamp()` scale between two widths, written as tokens |
| A palette fixed as tokens | Harmonizer (OKLCH with even chroma, checked by APCA or WCAG; built on `apcach`); Leonardo (`@adobe/leonardo-contrast-colors`, Apache-2.0) for colours from a target contrast; Radix Colors (12 steps a hue, with roles) | The levels rule is `art-direction.md` section 6 |
| Charts | Recharts 3 (under shadcn charts), visx (React building blocks), Observable Plot (plain JS) | The rules are `outcome-first-rules.md` section 7 and `dataviz` |
| Components | shadcn/ui through the shadcn MCP and `ui-styling` | The default for React projects, on whichever primitives the project's setup uses |
| Drawer with swipe, toast, combobox, one-time-code field | Base UI: `npm i @base-ui/react` | MIT. Its Drawer replaces Vaul, which is unmaintained |
| Animated Radix, Base UI and React Aria primitives | Animate UI: `npx @animate-ui/cli@latest` | Built on Motion. MIT plus the Commons Clause: use, never resell or redistribute |
| Animated marketing pieces | Magic UI: `npx shadcn@latest add @magicui/<name>` | MIT. Its MCP is a connection: never without the owner |
| A figure that changes in place | NumberFlow: `@number-flow/react`, or `number-flow` without React | Counts to the new value; `motion.md` section 4 |
| A shader ground: dithering, halftone, grain, mesh gradient, paper | Paper Shaders: `npm i -E @paper-design/shaders-react@0.0.82` (or `@paper-design/shaders` without React) | Apache-2.0, no dependencies. Still 0.0.x with breaking changes: always an exact version, read the changelog before moving it |
| A hand-written shader canvas | OGL: `npm i ogl` | Unlicense, about 29 kB |
| Real 3D | React Three Fiber with drei | Its heavy-piece rules are in `effects-and-trends.md` |
| A 3D scene made visually | Spline (has an MCP, 20 calls a day free) | Free exports carry its logo; removing it is a paid plan, the owner's call |
| Blender exports for the web | glTF-Transform (MIT) | Compress before it ships |
| Haptics and sound | `web-haptics` (MIT; its iOS behaviour is unverified); zzfx, snd-lib or use-sound | Only on the value and trust moments (`art-direction.md` section 9) |
| Motion-ready controls (switch, segmented control, slider, hold to confirm, number ticker, command palette, 86 in all) | better-design registry: `npx shadcn@latest add https://better-design.com/registry/motion/<name>.json` | MIT; read the component's source first. Depends on `motion` |
| Interaction patterns and blocks for model interfaces (streaming text, thinking states, tool approval, agent steps, charts, data grid, gantt, filter builder) | better-design registry, same command with `/registry/<system>/<component>.json` | Read the component's source before adding it |
| Whole design systems as shadcn themes (99) | better-design registry: `/registry/<system>/all.json` | A starting point for a product with no brand. The ones named after companies are for study: never ship a look that imitates another company's brand |
| Animated React components | React Bits (reactbits.dev) | Copy-in per project through the shadcn registry, when it serves the direction. Decide each with the five questions in `effects-and-trends.md` |
| Paid template and prompt libraries | uberdesigner.ai and the like | Only when the owner asks; their content is never copied into a repo or a skill |
| A Figma file | the Figma MCP and its skills | Design to code, code to design, Code Connect |
| Reference reading on X, Reddit, YouTube and the like | `agent-reach read <url>` | Read-only; never log in for the user |

Rules for any asset: check its licence before it goes in a repo; nothing that imitates
another company's brand; a library is installed into the project when the direction
needs it; read a component's source before adding it. Stale, so never chosen: Vaul,
Typetura (now a studio), Huetone, Theatre.js, `@tremor/react`, gltfjsx.

## Testing the result

| Job | Tool |
|---|---|
| The measurable laws on a built page, at every state | `scripts/measure.mjs` in this skill, with `--steps` |
| Drive the built page, journeys, screenshots | the playwright MCP; patterns in `e2e-testing` |
| A ship or do-not-ship pass after deploy | `browser-qa` |
| Performance, Lighthouse, accessibility tree | the chrome-devtools MCP |
| What reads as generated | `scripts/measure.mjs --page` for the measurable tells, the look loop in `art-direction.md` section 11, and the inspector in `design-taste-frontend` or the detector in `impeccable` |
| How real people might react, before a launch | MiroFish (github.com/666ghj/MiroFish), a simulation app that needs Docker and model keys: only when the owner asks |
