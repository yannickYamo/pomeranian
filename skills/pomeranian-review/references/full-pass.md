# The full pass: commands, record and card

Read this for a new or redesigned screen. A change to one component does not need it.

## Running the tools

Run each tool from the folder that holds its own context files (Impeccable's
`.impeccable/`), or point it there. Their house rules differ (one bans monospace and
thin rules that a chosen direction may use on purpose); the chosen world wins.

1. **scan.**
   - `impeccable detect --json` on the running page at each width (`--viewport`), then
     `--scope layout` and `--scope type`; on the source as well, though a built app
     often shows nothing there.
   - On a public page, Taste `scripts/lint.mjs <files>` and
     `scripts/inspect.mjs <page> --widths 1440,390`.
   - With a steps file, `measure.mjs <url> --steps <file>` from the pomeranian skill;
     on a public page with `--page`, which scrolls it top to end.
   - For a redesign, `measure.mjs --inventory before.json` before the first change and
     `--compare before.json` after, so no figure, word or test hook is lost.
2. **layout.** Impeccable `layout`, its assessment run apart from the scan's findings
   (reference/layout.md: reading order by the squint test, grouping, rhythm, structure,
   density, adaptation, extremes). Then the edge question: measure the x of each page
   title, section heading and first column at each width.
3. **type.** Impeccable `typeset`, its assessment apart from the scan (families, sizes,
   hierarchy, measure, figures).
4. **critique.** On a public page, Taste `references/critique.md` section 1, looks 4
   (edges), 5 (space and frame), 6 (type) and 13 (collisions); on a screen people work
   in, the same by eye on the pictures: one left edge and one right edge, ragged rows,
   empty bands inside a card.
5. **polish.** Impeccable `polish` on what steps 2 to 4 found.
6. **finish.** `make-interfaces-feel-better`, through its whole checklist.
7. **motion.** `review-animations`, then `transitions-polish` to the project's timing
   tokens.
8. **verdict.** Impeccable's `impeccable-finish-reviewer` agent with the direction
   contract when Impeccable gave the direction; otherwise Impeccable `critique`, its
   closing question answered from the brief. A reviewer without a browser gets the
   pictures handed to it: one raw frame per screen at each width, at exactly the
   viewport size and device pixel ratio 1, never a scaled side-by-side.

## The record (optional)

To keep one, log each step as one line:

```
node <pomeranian>/scripts/trace.mjs add <project> <run> review_step '{"step":"layout","tool":"impeccable layout","findings":5,"fixed":5}'
```

- A step that leaves findings open names them in `"left"`.
- A step that could not run is `{"step":..,"tool":..,"skipped":"<why>"}`.
- A finding the chosen world keeps on purpose (an advising critic's rule it breaks by
  design) is counted as fixed and named in `"left"` as "kept: <why>", so the owner sees
  every waiver.
- Steps 2 to 4 find and step 5 fixes: record 2 to 4 after step 5, each with what of its
  own was fixed.

## The card (optional)

```
node <pomeranian>/scripts/trace.mjs card <project> <run> [screen|component]
```

It prints one mark per step and exits 1 until every step required for that scope has
run (`screen` by default):

- ✓ it ran and everything it found was fixed;
- ~ it ran and some findings are left to the owner, named;
- ? it was skipped, with why: the owner's to judge;
- ✗ it never ran, or it failed or timed out.

When kept, report the card as it printed, above the before and after pictures.
