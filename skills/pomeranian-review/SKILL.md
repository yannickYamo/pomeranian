---
name: pomeranian-review
description: The end-of-build review of a front end. The best design tools' critics read the built screens, polish what they find, and a fresh reader gives the verdict, so misplaced lines, ragged edges, mixed type sizes and unfinished details are caught before a person sees them. Use when a page, app screen or component is built and about to be shown or shipped, or when asked to review, polish, finish or "check the details" of built UI. Not for choosing a direction or building from nothing (use pomeranian), and not for backend work.
license: MIT
compatibility: Any agent that reads skills. Used with the pomeranian skill, which holds the scripts.
metadata:
  version: "3.8.6"
---

# The end-of-build review

**Its size follows the change.**

- **One component or a small fix:** three steps, **scan**, **finish** and **verdict**.
  Add layout or type only where the change touched them, motion only where motion changed.
- **A new or redesigned screen:** the full pass, every step below. Read
  `references/full-pass.md` first: each tool's commands, the record and the card.

Run no step the change does not need. **It is not done until every step it needs has
run.**

A build that passes its measurements can still look unfinished; the critics catch what
the detectors do not.

## Before anything

- **The build is served** over http as it ships (a production build, not a dev server),
  with entrance motion settled. You know the states to see: the first screen of each
  page, each overlay, and empty, loading, error and long content.
- **Before pictures first:** one per state at each width (`measure.mjs --shots before/`,
  or the build's last shots copied aside).
- **The tools:** Impeccable, Taste (`design-taste-frontend`, public pages),
  `make-interfaces-feel-better` and `emil-design-eng`. A missing tool is not improvised: its step is reported
  as skipped, with why.
- **The direction is known:** the tool whose direction was taken has the binding critic;
  the other tool's critic advises.

## The steps

1. **scan.** The detectors (Impeccable `detect`, Taste's checker on a public page,
   `measure.mjs` with the steps file); fix every failure, a tell toward the world, never
   toward neutral. A face or colour it ships is never a finding. A clean scan is a floor, not a finish.
2. **layout.** Does every block share the same left and right edge as the block above
   and below it? A difference at any width is a finding.
3. **type.** Count the sizes in use: body text at two sizes, or more than about six sizes
   on a screen, is a finding. Figures that are compared take tabular digits.
4. **critique.** The second tool's critic on the pictures, kept apart from the first
   tool's findings.
5. **polish.** Impeccable `polish` on what steps 2 to 4 found. It keeps the chosen look;
   it does not redesign.
6. **finish.** `make-interfaces-feel-better`, then `emil-design-eng`: optical alignment, concentric radii, text
   wrapping (`balance`, `pretty`), tabular numbers, hit areas 44 px on touch (24 px
   with a pointer), consistent shadows and borders.
7. **motion**, only when motion changed: `improve-animations review`, then `transitions-polish`.
8. **verdict.** Someone who did not polish it, with one walk of the top job as the
   customer. Where an agent can be started, that reader is `pomeranian-judge`; its word is
   final, and no effort level drops it. Fix the top three findings, look once more, stop.

Measure once after the changing steps, the end with `--full`; each detector once; a
breaking polish is undone. When the
owner's word reverses an assertion in the steps file, change that assertion and say so;
never delete one to make a run pass.

## Evaluate only

Evaluating what exists: steps 1 to 4 and 8, nothing changed or sent; each finding names
its fixing tool; `"mode": "evaluate"`.

## The report

Each step is logged with `trace.mjs` (`references/full-pass.md`); a build from a brief
names that trace in `receipts.review`. Report its card, then the before and after
pictures of the screens that changed, side by side. A needed step not run is not done. The laws of
verifying are in the pomeranian skill's `optional/verify.md`: the copy beside this skill, never another.

## What this review does not decide

The customer, the job, what each screen leads with and what is cut belong to the brief
and to the owner. A finding that would change them (a control that serves no job, a
screen that leads with the wrong thing) is reported, not polished away.
