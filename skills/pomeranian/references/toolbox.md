# Toolbox: which skill for which job, and where assets come from

Every skill named here is a separate, optional skill by its own author. Use it if it is
installed; this skill's rules stand without it. Read anything new before installing it,
and never run a third-party installer or hook silently. Load one specialist skill for
the job in hand, not several at once. Not sure which of the motion and polish skills
fits: `ask-emil` routes among them.

## Brand before screens

With no design system given, make a small identity before any screen, from the customer's
kind and feeling (`customer.md` sections 1 and 2):
- a name and a wordmark, drawn, not typed in the system font;
- a pair of typefaces with character, served from the project;
- a palette drawn from the feeling, with one colour that is this product's own;
- one signature element only this product has (a shape, a mark, a way its numbers or
  maps are drawn), used where the trust moments happen.

The identity adds character on top of what the best current apps of that category do
(how they show the subject, their cards, icons and type); it never takes away what
people expect there. A consumer app pictures what is bought (the food, the place, the
person): the product's own images, or drawings when there are none, never a text-only
list.

Write it in the project's `DESIGN.md`, hand it to the look skill as the brand, and offer
it as an open decision: "built on this identity; swap in yours". When the look skill
offers only dashboard styles and the product is for consumers, the identity leads.
The test: could this be mistaken for a template? If yes, it is not done.

## Who makes it beautiful

The look goes to the best skill installed for the job. This skill keeps what the page
does and that it works (SKILL.md, "Order of authority").

| The job | Best skill | Without it |
|---|---|---|
| The look of a public page: landing, product site, portfolio, hero | `design-taste-frontend`, its page run: the subject's inventory, the argument, three dealt directions, the sheet, build, its inspector, look and fix | Baseline (`defaults.md` section 7) |
| The look of a new app screen or tool | `design-taste-frontend` app run (`draw.mjs --app`: works offline), or `impeccable` new work in its Operate mode | Baseline |
| Making an existing product more beautiful without changing who it is | `impeccable`: `typeset`, `layout`, `colorize`, `bolder` or `quieter`, then `polish` | The craft brief, then the detail skills below |
| Trying versions of one element with the owner, in the browser | `impeccable live` (needs a dev server or a static file open) | Variants on one address with a switch (`run.md` stage 1) |
| The critique | `impeccable critique`; the juror rubric of `design-taste-frontend` for a public page | The craft brief in `assets/reviewer-briefs.md` |
| The last 10%: spacing, type, borders, shadows, hit areas | `make-interfaces-feel-better`, then `emil-design-eng` for interaction feel | `defaults.md` sections 5 and 6 |
| Pictures of the subject's world | `design-taste-frontend` `assets.mjs` (open archives, credited; needs the network); the product's own interface with `stageshow` | Draw it, or show the real interface; never a stock stand-in |
| A design system for a new product, or review rules to check against | The Better Design MCP when it is connected (`find-design-system`, `get-review-rules`); it is a hosted service, so send it no private code | Baseline and the craft brief |
| One component that should feel special | React Bits or the better-design registry (below), tuned to the tokens | Build it from `motion.md` |
| A chart | `dataviz` | `outcome-first-rules.md` section 7 |

How to hand it the work:
- **Give it the facts, so it does not interview.** Taste takes them as its `--brief`
  line. For Impeccable, if the project has no `PRODUCT.md`, write one from the brief first: who the user is, the job, the
  outcome and its words, what must be true, and what is assumed (marked as an open
  decision). Never a visual choice there; that is the skill's. Both skills read it.
- **Give it the shape.** Say what leads the first screen and what follows. It styles
  that page; it does not reorder it, drop a state or soften a figure.
- **Let it record its world.** The skill writes the look into `DESIGN.md` and the
  tokens; from then on that file is the brand, and every later screen follows it.
- **One round of its own checks, then ours.** Run its inspector or detector once and fix
  what it finds, then measure with `scripts/measure.mjs`. A finding on the look is its
  call; a finding on function, access or speed is ours. Labels on a drawing (a plot, a
  timeline, a map) that cross its lines are a miss, not a style: move the label.
- **It is handed the customer's kind and feeling** with the brief; they choose the
  colour, the face and the density.
- **A real typeface, always**: put the font files in the project and serve them from
  there (download them, or take them from an installed package); when the page must be
  one file, embed the font. Name the face in the hand-over. Never the system fallback
  by accident.
- **Legibility beats boldness.** Its look never puts text over text or over a busy
  picture, keeps a display face to the headline, and leaves the page type's essentials
  (`defaults.md` section 2) where the customer expects them. A bold page that is harder
  to read or to act on is sent back.
- **When it cannot run** (its launcher is refused, no network, no Node 22), follow its
  own fallback if it has one, else take the baseline, and say which in the hand-over.

## Who knows the customer
When a product-strategy skill or service is installed (discovery, positioning, a landing
page copy skill, product-led onboarding, analytics), read what it already holds about the
customer, their words and the activation moment before inferring the card, and use its
copy and onboarding plan for the words and the first mile. Without one, infer and mark
it assumed (`customer.md`).

## Other skills by job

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
| Named text animations with exact specs | `animate-text` (in the better-design repository) |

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
| Icons | Iconify, browsable at icones.js.org | Pick one set for a project and keep to it. Icons take the current text colour |
| Typefaces | Google Fonts | One family for prose; a mono for data only if the project allows it. Self-host or load with a display swap |
| Components | shadcn/ui through the shadcn MCP and `ui-styling` | The default for React projects, on whichever primitives the project's setup uses |
| Motion-ready controls (switch, segmented control, slider, hold to confirm, number ticker, command palette, 86 in all) | better-design registry: `npx shadcn@latest add https://better-design.com/registry/motion/<name>.json` | MIT; read the component's source first. Depends on `motion` |
| Interaction patterns and blocks for model interfaces (streaming text, thinking states, tool approval, agent steps, charts, data grid, gantt, filter builder) | better-design registry, same command with `/registry/<system>/<component>.json` | Read the component's source before adding it |
| Whole design systems as shadcn themes (99) | better-design registry: `/registry/<system>/all.json` | A starting point for a product with no brand. The ones named after companies are for study: never ship a look that imitates another company's brand |
| Blocks and templates | shadcndesign.com | A website, no skill: use on request |
| Animated React components | React Bits (reactbits.dev) | Copy-in per project through the shadcn registry. Decide each with the five questions in `effects-and-trends.md` |
| Experiments to study | dqnamo.com/kitchen | Now a lab of experiments with no install route: inspiration only |
| Design generation | Limora (limora.ai) | Paid, credit-based: only when the owner asks |
| Website templates as rebuild prompts | uberdesigner.ai | Paid library; its prompts are licensed per account and are never copied into a repo or a skill. Only when the owner asks |
| A site's design system, or one component of it | `designlang <url> -o <dir>` | Tokens, component pictures, states and real motion timings; the flow is `from-a-reference.md` |
| A Figma file | the Figma MCP and its skills | Design to code, code to design, Code Connect |
| Reference reading on X, Reddit, YouTube and the like | `agent-reach read <url>` | Read-only; never log in for the user |

Rules for any asset: check its licence before it goes in a repo; nothing that imitates
another company's brand; a copy-in library is installed per project, when asked; read a
component's source before adding it.

## Testing the result

| Job | Tool |
|---|---|
| The measurable laws on a built page, at every state | `scripts/measure.mjs` in this skill, with `--steps` |
| Drive the built page, journeys, screenshots | the playwright MCP; patterns in `e2e-testing` |
| A ship or do-not-ship pass after deploy | `browser-qa` |
| Performance, Lighthouse, accessibility tree | the chrome-devtools MCP |
| What reads as generated | the inspector in `design-taste-frontend` and the detector in `impeccable`, if installed |
