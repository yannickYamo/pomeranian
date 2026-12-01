---
name: pomeranian
description: Design standards and a working method for any front end, so an agent builds websites and app screens people enjoy using. It picks the first screen from the user's job, builds in the project's brand or from a reference (a link, screenshot, mockup or feeling), and measures every state in a browser. Use for any UI work: building, redesigning, reviewing or auditing a page, app, dashboard, component or animation, or when asked to apply our design rules, "pomeranian", or make it delightful. Not for backend work.
---

# Pomeranian

Rules learned the expensive way across real products and from the designers worth
studying, so a new front end starts building from what is already decided, and is
checked by measurement and by people who did not build it. They apply to every front
end unless the project says otherwise.

**The owner** is the person the work is for: the user of this skill, or whoever decides
for the product. The owner rules on brand, meaning and taste; this skill decides the
rest and says what it assumed.

Who decides what, so nothing comes back as a question that was this skill's to answer,
and nothing the owner cares about disappears:
- **This skill decides, and says so:** layout, order, spacing, and the wording and
  placement of labels (a chart annotation, a column heading, a hint), as long as each
  still says the same thing. When a label reads wrong, fix it; do not leave it as a
  question. Each such call is listed in the hand-over as decided, with how to undo it.
- **The owner decides; never removed or changed alone:** what the product says, which
  is figures, status words, units, claims, the outcome's words, and anything in
  `PRODUCT.md` or the brief. These may be moved, merged or restyled. Removing one, or
  dropping a label so a figure no longer says what it is, is proposed with a
  recommendation, and it stays on the page until the owner agrees.

## Order of authority

1. The project's own `CLAUDE.md`, `DESIGN.md` and `PRODUCT.md`. Brand (palette, typeface,
   icon set, reference site) is always the project's.
2. **The split.** The best design skill installed owns how it looks: the visual world,
   type, colour when there is no brand, composition, imagery, ornament. This skill owns
   what the page does and that it works: what the first screen is, the journey, the
   states, the words for the outcome, the laws, motion limits, speed, and the truth of
   every figure. Where they disagree, each wins on its own side. `references/toolbox.md`
   ("Who makes it beautiful") says which skill, and how to hand it the work.
3. Their process gives way to the run here: no interview round, no confirmation step, no
   setup that needs the network. Ask only what `defaults.md` section 1 allows, take
   their first choice when the owner is not there, mark it assumed, and go on. None of
   them is required: without one, the baseline in `defaults.md` section 7 does the look.

Where two rules at the same level conflict, the more specific and the more measured one
wins.

## How to work

1. **Read first.** The project's CLAUDE.md, DESIGN.md (with any corrections it records),
   PRODUCT.md and tokens if they exist.
2. **Start from the customer, then name the job.** `references/customer.md`: who it is
   for and what their power user wants, what the product decides for them so they press
   once, who arrives from where wanting what progress, and what could stop them,
   inferred and written as the customer card. Then `references/defaults.md`
   section 2: what they came to do decides what the first screen is. The answer they came for is on the
   first screen whenever the data allows. Fill `assets/BRIEF.md`: user, job, outcome in
   one sentence, one vocabulary for it, a budget in presses and seconds, the
   assumptions. Infer what the files do not say and state it; ask only the few things
   that are the owner's (`defaults.md` section 1), once, each with a suggested answer.
3. **Sketch two or three shapes before building** a new screen or page: a few lines
   each, what leads the first screen, what follows, and the presses and seconds to the
   outcome. Take the one that reaches the outcome fastest for this job and say why in
   the brief. Minutes, not a design round (`references/run.md` stage 1).
4. **A reference was given** (a link, a screenshot, a mockup, a named style, a feeling,
   "that component here"): `references/from-a-reference.md`. Capture it, show what was
   detected beside its evidence, and build with the reference in front of the builder.
5. **Brand first, then make it beautiful.** Build in the design system the owner or the
   caller gave (theirs, or one made with a design tool); never improvise over it. With
   none, make a small identity before any screen (`references/toolbox.md`, "Brand before
   screens") and offer it as an open decision. Then hand the look to the best design
   skill installed (`references/toolbox.md`, "Who makes it beautiful"), with the facts
   and the chosen shape, so it styles the right page instead of guessing at one. The
   defaults (`references/defaults.md`) carry everything else: stack, scales, states, the
   order of the build, and a baseline look when no design skill is installed. With no
   network or no installs, take the plain route in `defaults.md` section 3.
6. **Apply the rules for the surface.** Read the one that fits before building or
   reviewing:
   - a tool or an app: `references/outcome-first-rules.md`;
   - a public page, pricing, first run, empty states: `references/web-pages.md`;
   - anything around a model: `references/ai-ux.md`, on top of one of the above;
   - anything that moves: `references/motion.md`;
   - an effect or a trend someone named: `references/effects-and-trends.md`.
7. **Hold the laws.** `references/laws.md`: the measurable ones are asserted in tests and
   measured in a browser; the judgment ones are raised with the owner with a measurement
   and a recommendation, unless the project says to decide them yourself.
8. **Measure, then be reviewed.** `references/verify.md`: the script walks the journey
   to the outcome, measures every state on the way and counts the presses and seconds
   against the brief's budget, until nothing fails. Every state is judged as the
   customer would see it, settled: a picture taken mid-load or never taken is retaken,
   or reported as not verified. A redesign proves it lost nothing: the same figures,
   words and test hooks before and after. Then a reviewer who did not build it
   (`run.md` stage 4); when none can be started, review your own screenshots with the
   craft brief and say it was a self-review.
9. **Ship only what you would ship.** A last fresh look answers "ship, or not yet" with
   at most three blockers; fix them, then hand over and learn (`run.md` stages 5b to 7).

`references/run.md` has the stages and how much of this a small change needs: a
one-line fix is fixed and measured, not put through all nine steps.

## Talking to the owner, or to the agent that called you

The owner should feel they are working with a designer, not running a process. All of
the method above stays behind the conversation. When another agent called you (a
software factory, an orchestrator), never wait on a person: return the decisions only
an owner can make as open decisions, each with the default you already built on, and
let that agent decide whether to ask.
- Talk about their customers and their page. Never name the stages, this skill's files,
  the laws or the measuring script, unless they ask how it works.
- Questions: at most three, in their words, each with the answer you will take if they
  do not reply. Then build.
- While working: one line on what you are making, not on how.
- At the end: show the page (a link, or pictures at the widths it is used at), say in
  a few sentences what is better for their customers, list what you assumed and what you
  decided for them (each easy to undo), say plainly anything not verified, and ask only
  for the calls that are theirs, each with your recommendation. Findings, figures and
  review notes go in a file in the project, or come out when they ask.
- The cost is theirs too. When what they asked for would take long (many captures, a
  slow scenario per screen), say the cost in one line, do the smaller set that answers
  the same question, and offer the rest.

## The ten that matter most

If nothing else is read, these hold, for the customer in the card:

1. The answer the customer came for is on the first screen, in their units, for every
   job: on typical assumptions when it needs their input, refined live as they change
   it. The product decides everything it can so the customer presses once. Assume what
   was not given, and say so.
2. One headline for the outcome, said once, in one vocabulary, never before it is final.
3. Every finding carries the number, the limit and the fix, and its button goes to the
   exact place that fixes it.
4. One quantity has one value on the page; where two can differ, each says which it is.
5. One primary action per screen; one accent, kept for what matters.
6. Fewer words, never fewer numbers: fold, do not delete. Expert register.
7. A picture of the system stays on screen and carries the result on itself.
8. Graphs get room, units, fixed ink meanings and an answer under the pointer.
9. Respond in 400 ms or show progress; hold the layout; mark stale figures stale.
10. Motion answers the user, ends inside 450 ms in a tool, happens once, and nothing
    moves under reduced motion.

And for a public page, the three that matter most: the first screen says what it is,
who it is for and to what end, with the product itself in view; nothing is there by
reflex (if it was the first idea, look at the fourth); every claim is true and can be
shown.

## What is in this skill

| File | Holds |
|---|---|
| `references/customer.md` | The customer card, the three measures, the first mile and the second visit, friction by consequence, true words, proof the customer succeeds |
| `references/laws.md` | The measurable laws with thresholds, the judgment laws, the process laws |
| `references/defaults.md` | What is already decided: surface, stack, tokens, scales, states, build order |
| `references/outcome-first-rules.md` | The rules for a tool or an app: outcome, flow, figures, graphs, waiting, menus, opinion, delight |
| `references/web-pages.md` | Landing and marketing pages, pricing, first run, empty states, what reads as generated |
| `references/ai-ux.md` | Chat, agents, generation: shape, waiting, trust |
| `references/motion.md` | Whether to animate, the values, nine rules of feel, reduced motion, which library |
| `references/from-a-reference.md` | Rebuilding from a link, mockup, named style or feeling: capture, show what was detected, build, compare |
| `references/effects-and-trends.md` | Named effects (dithering, infinite canvas, glass, bento and the rest): what the words mean, and five questions to decide |
| `references/toolbox.md` | Who makes it beautiful and how to hand it the work; the other skills, registries and asset sources by job |
| `references/run.md` | The stages, the reviewers, how to scale the run, how the skill learns |
| `references/verify.md` | The verification pass on the built page |
| `assets/BRIEF.md` | The brief filled at intake |
| `assets/tokens.css` | Starter tokens: space, type, shape, motion, layers, colour slots |
| `assets/reviewer-briefs.md` | Ready briefs for the independent reviewers |
| `scripts/measure.mjs` | Measures a built page against the laws, at every state a steps file reaches; `scripts/selftest.sh` proves it |

## What this skill does not do

- It does not reinvent the look. It hands the look to the best design skill installed
  and makes sure what that skill makes works. With none installed, its own baseline
  (`defaults.md` section 7) keeps a page without a brand from looking generic.
- It does not override a brand.
- It does not replace the owner on judgment laws or on meaning. It brings them the
  measurement and a recommendation.
- It does not add features. A design pass that finds a gap reports it; it does not build
  a new capability unasked.
- It does not connect a service, run an installer or add a hook.
