---
name: pomeranian
description: 'Best practice for building a front end people love to use, and which design tool to use for each part. It starts from the customer (who it is for, what hurts, what they came to do), decides what each screen leads with and what it hides, picks the smallest set of tools for the look (Taste, Impeccable, motion and component tools), and ends with a review by their critics. Use for any UI work: building, redesigning or reviewing a page, app screen, dashboard, component or animation, or when asked for "pomeranian" or to make it delightful. Give it the goal, the customer and the assets, never build steps, and the yes for installs, downloads and image generation. Not for backend work.'
license: MIT
compatibility: Any agent that reads skills. The measure needs Node 22 or later and Chrome or Playwright's Chromium.
---

# Pomeranian

Most front ends made with AI look like a template, show everything at once and answer a
question nobody asked. Pomeranian prevents it: it starts from the customer, decides what
each screen leads with and hides, and gives each product a world of its own.

## Calling it

- **Give the goal, the customer and the assets** (words, brand, pictures, a bar), never
  build steps.
- **Say yes up front** to installs, downloads and image generation: a run cannot ask,
  and without it the look is capped. Name any template or design system:
  a run builds on it, never beside it.
- **Past three screens** the system and the first three come back first, a checkpoint;
  then the rest in parallel.
- **Supplied words and pictures are final:** placed, never rewritten or redrawn.
- **Built for** pages, app screens, dashboards, components and their motion, served over
  http.
- **A run never waits on a person:** the owner's calls come back as open decisions, each
  with the default built on, and the hand-over opens with any step of the path that did
  not run, and why.

## Who decides what

- **The owner decides** what the product says: figures, status words, units, claims, the
  brand, and anything in `PRODUCT.md`, `DESIGN.md` or the brief. These may be moved or
  restyled; removing one is proposed, never done alone.
- **You decide, and say so:** layout, order, spacing, the judgment laws (serial position,
  order, defaults), and the wording and placement of labels, as long as each still says
  the same thing. List each such call with how to undo it.
- The project's own `AGENTS.md` or `CLAUDE.md`, `DESIGN.md` and `PRODUCT.md` come first. Where two rules
  here conflict, the more specific one wins.

## The path

1. **Read first:** the project's files, tokens, `.pomeranian/rulings.md` if present, and
   `DESIGN.md`: its Patterns and Corrections are the product's memory, and a new screen
   follows them. What it ships (`scripts/house.mjs`) is the brand, never a tell.
   A product that exists is read before it is touched: `scripts/measure.mjs <url> --before`
   writes `.pomeranian/before/sheet.md` (the journey's failures, the borrowed parts, the
   picture slots). The brief is filled from it, the product improved in place, the
   journey first; `--after` writes the proof.
2. **The customer.** `references/customer.md`: six questions, each with your suggested
   answer, asked once; no answer keeps the suggestion. Where the product
   takes money or asks for consent: section 11.
3. **The screens.** First two or three ways to the customer's goal (they do it, the
   product assists, recommends or does it for them), one taken with why, and the moment
   meant to delight. Then `references/screens.md`: the job decides the first screen; per
   screen, jobs ranked, what leads, what is folded and what is cut.
4. **The look.** `references/look.md`: the bar, the world in one sentence and the
   picture that draws it, with the main task running through it and its primary action
   in the first view.
   From a link, screenshot or named style: `references/from-a-reference.md`. A named
   effect or trend: `references/effects-and-trends.md`. An illustration, scene or picture:
   `references/visuals.md`. Then fill the brief's Needs line: the tools are routed from it.
5. **The tools.** On the filled brief, `scripts/route.mjs <brief>` names the house to build
   on, what is capped, the tools to use with why, and which references to read now and which
   when their part comes up. One tool per job, each with its reason in the brief.
6. **Delight,** where the brief has a moment that moves: `references/delight.md`, for which
   micro-interactions are earned and the motion values.
7. **The surface's own rules:** a public page `references/web-pages.md`; anything around a
   model `references/ai-ux.md`; a form or a table `references/forms-and-tables.md`; a
   terminal, an API or agents as users `references/beyond-the-screen.md`; stack,
   tokens and build order `references/defaults.md`.
8. **Fill the brief** (`assets/BRIEF.md`), route it, call the direction tool the route
   names, then build, in that order: tools found at the end are run only to fill a record.
9. **Review:** the `pomeranian-review` skill, sized to the change, run by a fresh agent
   where one can start (given the brief, address, shots and run record), so its
   critics never replay the build. It is the one review: no tool's closing review runs
   beside it. Not done until every step it needs has run.
10. **Remember:** each new screen's patterns go into `DESIGN.md` under "Patterns": where
   the primary action sits, how a list, a detail and an edit work, what an empty state
   says, each action's one label. The next feature starts from them.

A one-line fix is fixed and reviewed, not put through the path. A change
inside an existing product also walks the screens next to it.

## The ten that matter most

Defaults, not laws: where the job needs another way, it wins and the brief says why.

1. The answer the customer came for is on the first screen, in their units. The product
   decides what it can, says what it assumed, and lets one press change it.
2. One primary action per screen, one accent, kept for what matters.
3. Show the frequent, fold the rare, cut what serves no job. Fold words, never figures.
4. One quantity, one value, one name, everywhere it appears.
5. Every problem shown carries what is wrong, by how much, and the press that fixes it.
6. Never a blank start or a tour: their data, or a ready example.
7. Acknowledge a press at once, answer or show progress soon after, keep the layout still.
8. A public page or visited screen has one world, drawn as the picture the task runs
   through, never pushing the primary action out of the first view; never a template.
9. A screen used all day is sleek, not themed: neutral ground, hairlines, one accent, one
   type family, dense aligned rows, no drawn motif. Less is better.
10. Delight removes friction first; motion answers the person and stops under reduced
    motion.

## Talking to the owner

Work like a designer showing work. Never name these files or steps unless asked.
- The six-line card and at most three owner calls, each with the answer you will take
  (`references/customer.md` section 1). Then build.
- At the end: the page at the widths it is used at, what is better for their customers,
  what you assumed and decided (each easy to undo), anything not verified, and only the
  calls that are theirs, each with a recommendation.

## Proof tools

- `scripts/measure.mjs` measures every state of a built page in a browser and fails on
  what it can prove; `optional/verify.md` is its manual. Run it on every build; without node or a
  browser, say so in the hand-over.
- `scripts/tune.mjs` tunes a picture's dials beside its reference crop.
- `kit/` in the repository holds components proven in every state, light and dark.
- `optional/` holds a staged run and briefs for fresh reviewers.

## What it does not do

- It does not ship a template or override a brand.
- It does not add features: a gap found is reported.
- It does not connect a service, add a hook, use a paid account or install a tool for
  good without the owner's yes.
