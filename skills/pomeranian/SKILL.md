---
name: pomeranian
description: 'Best practice for building a front end people love to use, and which design tool to use for each part. It starts from the customer (who it is for, what hurts, what they came to do), decides what each screen leads with and what it hides, picks the smallest set of tools for the look (Taste, Impeccable, motion and component tools), and ends with a review by their critics. Use for any UI work: building, redesigning or reviewing a page, app screen, dashboard, component or animation, or when asked for "pomeranian" or to make it delightful. Give it the goal, the customer and the assets, never build steps, and the yes for installs, downloads and image generation. Not for backend work.'
license: MIT
compatibility: Any agent that reads skills. The measure needs Node 22 or later and Chrome or Playwright's Chromium.
---

# Pomeranian

Most front ends made with AI look like a template, show everything at once and answer a
question nobody asked. Pomeranian prevents it: it starts from the customer, decides what
each screen leads with and hides, and gives each product a world of its own. The best
tools make the art, picked by context.

## Calling it

- **Give the goal, the customer and the assets** (words, brand, pictures, a bar), never
  build steps. Steps handed in say what to build; the path below still runs.
- **Say yes up front** to installs, downloads and image generation: a run cannot ask,
  and without it the look is capped.
- **Supplied words and pictures are final:** placed, never rewritten or redrawn.
- **Built for** pages, app screens, dashboards, components and their motion, served over
  http. Elsewhere the method holds and the measure may not.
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
   follows them.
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
5. **The tools.** `references/tools.md`: the floor and the default stack first, then one
   tool per job, each with its reason in the brief. Once the brief is filled (its Asked
   line holds the user's words), `scripts/route.mjs <brief>` names every tool the context
   or those words call, and why; the result's `tools` ledger says what ran.
6. **Delight.** `references/delight.md`: micro-interactions only where they are earned,
   and the motion values.
7. **The surface's own rules:** a public page `references/web-pages.md`; anything around a
   model `references/ai-ux.md`; a form or a table `references/forms-and-tables.md`; a
   terminal, an API or agents as users `references/beyond-the-screen.md`; stack,
   tokens and build order `references/defaults.md`.
8. **Fill the brief** (`assets/BRIEF.md`) and build.
9. **Review:** the `pomeranian-review` skill, sized to the change. Not done until every step
   the change needs has run.
10. **Remember:** each new screen's patterns go into `DESIGN.md` under "Patterns": where
   the primary action sits, how a list, a detail and an edit work, what an empty state
   says, each action's one label. The next feature starts from them.

A one-line fix is fixed and reviewed; it is not put through the whole path. A change
inside an existing product also walks the screens next to it, so the measure sees an
action that now looks two ways.

## The ten that matter most

Defaults, not laws: where the job (`references/screens.md` section 1) needs another way,
the job wins and the brief says why.

1. The answer the customer came for is on the first screen, in their units. The product
   decides what it can, says what it assumed, and lets one press change it.
2. One primary action per screen, one accent, kept for what matters.
3. Show the frequent, fold the rare, cut what serves no job. Fold words, never figures.
4. One quantity, one value, one name, everywhere it appears.
5. Every problem shown carries what is wrong, by how much, and the press that fixes it.
6. Never a blank start or a tour: their data, or a ready example.
7. Acknowledge a press at once, answer or show progress soon after, keep the layout still.
8. One world per product, drawn as the picture the task runs through, never pushing the
   primary action out of the first view; never the category's own look, never a template.
9. Quiet is not plain: a screen used all day drops decoration, never its world, which
   lives in the main working element; a public page is louder.
10. Delight removes friction first; motion answers the person and stops under reduced
    motion.

## Talking to the owner

Work like a designer showing work, not a process being run. Never name these files or
steps unless asked.
- The six-line card and at most three owner calls, each with the answer you will take
  (`references/customer.md` section 1). Then build.
- At the end: the page at the widths it is used at, what is better for their customers,
  what you assumed and decided (each easy to undo), anything not verified, and only the
  calls that are theirs, each with a recommendation.

## Proof tools

- `scripts/measure.mjs` measures every state of a built page in a browser and fails on
  what it can prove; `optional/verify.md` is its manual. Run it on every build; a repair
  round adds `--recheck`. Without node or a browser, say so in the hand-over.
- `scripts/tune.mjs` tunes a picture's dials beside its reference crop.
- `kit/` in the repository holds components proven in every state, light and dark.
- `optional/` holds a heavier process: a staged run (`optional/run.md`) and briefs for
  fresh reviewers (`optional/reviewer-briefs.md`).

## What it does not do

- It does not ship a template or override a brand.
- It does not add features: a gap found is reported.
- It does not connect a service, add a hook, use a paid account or install a tool for
  good without the owner's yes.
