---
name: pomeranian-review
description: The end-of-build review of a front end. The best design tools' critics read the built screens, polish what they find, and a fresh reader gives the verdict, so misplaced lines, ragged edges, mixed type sizes and unfinished details are caught before a person sees them. Use when a page, app screen or component is built and about to be shown or shipped, or when asked to review, polish, finish or "check the details" of built UI. Not for choosing a direction or building from nothing (use pomeranian), and not for backend work.
---

# The end-of-build review

A build that passes its measurements can still look unfinished. Its lines miss their
edge, body text sits at two sizes, a title starts 32 px left of the content under it. The
detectors do not catch this; the critics do. This review runs the critics of the two
design tools on the built screens and applies their polish.
**It is not done until every step the change needs has run.**

## Before anything

- **The build is served** over http as it ships (a production build, not a dev server),
  with entrance motion settled. You have its address and the states to see: the first
  screen of each page, each overlay, and empty, loading, error and long content.
- **Before pictures are taken first:** one per state at each width (`measure.mjs
  --shots before/`, or the build's last shots copied aside), so the after can be set beside them.
- **The tools are installed:** Impeccable and Taste (`design-taste-frontend`), and
  `make-interfaces-feel-better`. A missing tool is not improvised: its step is recorded as
  skipped, with why, and the card shows it to the owner.
- **The direction is known:** the tool whose direction was taken has the binding critic;
  the other tool's critic advises. Their house rules differ (one bans monospace and thin
  rules that a chosen direction may use on purpose); the chosen world wins. Run each tool
  from the folder that holds its own context files (Impeccable's `.impeccable/`), or point
  it there.
- **To keep a record,** log each step with one line, and print the card (below):
  ```
  node <pomeranian>/scripts/trace.mjs add <project> <run> review_step '{"step":"layout","tool":"impeccable layout","findings":5,"fixed":5}'
  ```
  A step that leaves findings open names them in `"left"`. A step that could not run
  is `{"step":..,"tool":..,"skipped":"<why>"}`. A finding the chosen world keeps on
  purpose (an advising critic's rule it breaks by design) is counted as fixed and named
  in `"left"` as "kept: <why>", so the owner sees every waiver. Steps 2 to 4 find and step 5
  fixes: record 2 to 4 after step 5, each with what of its own was fixed.

## The pass

**Its size follows the change.** A new or redesigned screen gets every step. A change to
one component gets **scan**, **finish** and **verdict**, and the others only where the
change touched layout or type. Motion is reviewed only when motion changed. Run no step
the change does not need.

1. **scan.** The detectors, and fix every failure they report:
   - `impeccable detect --json` on the running page at each width (`--viewport`), then
     `--scope layout` and `--scope type`; on the source as well, though a built app often
     shows nothing there;
   - Taste `scripts/lint.mjs` and `scripts/inspect.mjs <url>` (`--app` for a screen
     people work in);
   - with a steps file, `measure.mjs <url> --steps <file>` from the pomeranian skill;
   - for a redesign, `measure.mjs --inventory before.json` before the first change and
     `--compare before.json` after, so no figure, word or test hook is lost (flags in the
     pomeranian skill's `optional/verify.md`).

   A clean scan is a floor, not a finish.
2. **layout.** Impeccable `layout`, its assessment run apart from the scan's findings
   (reference/layout.md: reading order by the squint test, grouping, rhythm, structure,
   density, adaptation, extremes). Add one question of this review's own: **does every
   block share the same left and right edge as the block above and below it?** Measure
   the x of each page title, section heading and first column at each width; a
   difference is a finding.
3. **type.** Impeccable `typeset`, its assessment apart from the scan (families, sizes,
   hierarchy, measure, figures). Count the sizes in use; body text at two sizes, or more
   than about six sizes on a screen, is a finding. Figures that are compared line up in
   tabular digits.
4. **critique.** The second tool's critic on the pictures, kept apart from the first
   tool's findings. Taste `references/critique.md` section 1, looks 4 (edges), 5 (space and
   frame), 6 (type) and 13 (collisions); for a screen people work in, `app-screens.md` section 4
   (one left edge and one right edge, ragged rows, empty bands inside a card).
5. **polish.** Impeccable `polish` on what steps 2 to 4 found. It keeps the chosen look;
   it does not redesign.
6. **finish.** `make-interfaces-feel-better` through its checklist: optical alignment,
   concentric radii, text wrapping (`text-wrap: balance` on headings, `pretty` on body),
   tabular numbers, hit areas 44 px on touch (24 px with a pointer), shadows and borders consistent.
7. **motion** (only when the build added or changed motion, or this review did): `review-animations`,
   then `transitions-polish` to the project's timing tokens.
8. **verdict.** Someone who did not polish it: Impeccable's `impeccable-finish-reviewer`
   agent with the direction contract when Impeccable gave the direction; otherwise
   Impeccable `critique`, its closing question answered from the brief. Beside it, one
   walk of the top job as the customer. A reviewer without a browser gets the pictures
   handed to it: one raw frame per screen at each width, at exactly the viewport size and
   device pixel ratio 1, never a scaled side-by-side. Fix the top three findings, look once more, stop.
   Record the verdict step with what it found and what was fixed.

Measure after each step, not each edit (a full run with steps can take minutes); a polish
that breaks a state is undone. When the owner's word reverses an assertion in the steps
file, change that assertion and say so in the report; never delete one to make a run pass.

## The card (optional)

```
node <pomeranian>/scripts/trace.mjs card <project> <run> [screen|component]
```

It prints one mark per step and exits 1 until every step required for that scope has run
(`screen` by default):

- ✓ it ran and everything it found was fixed;
- ~ it ran and some findings are left to the owner, named;
- ? it was skipped, with why: the owner's to judge;
- ✗ it never ran.

Report the card as it printed, if kept, then the before and after pictures of the screens
that changed, side by side. A review with a step not run is not reported as done.

The laws of verifying (a check that cannot fail checks nothing; a picture caught mid-load
is not evidence; a redesign loses no figure) are in the pomeranian skill's
`optional/verify.md`.

## What this review does not decide

The customer, the job, what each screen leads with and what is cut belong to the brief
and to the owner. A finding that would change them (a control that serves no job, a
screen that leads with the wrong thing) is reported, not polished away.
