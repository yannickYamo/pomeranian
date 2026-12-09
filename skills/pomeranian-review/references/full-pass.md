# The full pass: commands, record and card

Read this for a new or redesigned screen. A change to one component does not need it.

## Running the tools

**A tool runs as its skill.** One Skill call per command, the command as args (skill
`impeccable`, args `layout`; then `typeset`, `critique`, `polish`; `design-taste-frontend`;
`make-interfaces-feel-better`), and follow what it loads; its scripts
alone are a scan, not a run. The run gate reads the session's transcripts and holds a
review step whose skill was never loaded.

Run each tool from the folder that holds its own context files (Impeccable's
`.impeccable/`), or point it there. Their house rules differ (one bans monospace and
thin rules that a chosen direction may use on purpose); the chosen world wins.

1. **scan.**
   - `impeccable detect --json` on the running page at each width (`--viewport`), then
     `--scope layout` and `--scope type`; on the source as well, though a built app
     often shows nothing there. A page that never goes idle (a live canvas, polling)
     times it out: scan its still state (the address that pauses the canvas and the
     fetches, which the build gives it), never skip the URL scan.
   - On a public page, Taste `scripts/lint.mjs <files>` and
     `scripts/inspect.mjs <page> --widths 1440,390`.
   - With a steps file, `measure.mjs <url> --steps <file>` from the pomeranian skill;
     on a public page with `--page`, which scrolls it top to end. Every critic reads the
     shots of that sweep, each section revealed; a capture taken without scrolling shows
     the scroll-revealed sections empty and is not a picture of the page.
   - For a redesign, `measure.mjs --inventory before.json` before the first change and
     `--compare before.json` after, so no figure, word or test hook is lost.
2. **layout.** Impeccable `layout`, its assessment run apart from the scan's findings
   (reference/layout.md: reading order by the squint test, grouping, rhythm, structure,
   density, adaptation, extremes). Then the edge question: measure the x of each page
   title, section heading and first column at each width.
3. **type.** Impeccable `typeset`, its assessment apart from the scan (families, sizes,
   hierarchy, measure, figures).
4. **critique.** Impeccable `critique`: its two assessments as sub-agents where the agent
   can start them, its closing questions answered from the brief
   (`Questions skipped: unattended`), its priorities handed to polish. On a public page, Taste `references/critique.md` section 1, looks 4
   (edges), 5 (space and frame), 6 (type) and 13 (collisions); on a screen people work
   in, the same by eye on the pictures: one left edge and one right edge, ragged rows,
   empty bands inside a card. With a reference, the main picture's finish beside its
   frame, both cropped and zoomed: tonal ramp, inks, noise, edges, where the accent falls; a miss is retuned with
   `scripts/tune.mjs`, never by hand. Every finding so far (scan, layout, type, critique,
   break-ui, `review-animations`) joins one repair list, the customer's worst moment first.
5. **polish.** On a new public page, Impeccable `bolder` first, so the critique's safe
   choices are pushed before they are polished. Then Impeccable `polish` fixes the repair
   list, in its order.
6. **finish.** `make-interfaces-feel-better`, its whole checklist, never undoing a choice
   of the direction contract.
7. **motion.** `transitions-polish` to the project's timing tokens.
8. **verdict.** Impeccable's `impeccable-finish-reviewer` agent with the direction
   contract when Impeccable gave the direction; otherwise Impeccable `critique`, its
   closing question answered from the brief. A reviewer without a browser gets the
   pictures handed to it: one raw frame per screen at each width, at exactly the
   viewport size and device pixel ratio 1, never a scaled side-by-side.

## The record

Required when the build has a brief (result-check reads it from `receipts.review`).
Log each step as one line:

```
node <pomeranian>/scripts/trace.mjs add <project> <run> review_step '{"step":"layout","tool":"impeccable layout","findings":5,"fixed":5}'
```

- A step that leaves findings open names them in `"left"`.
- A step whose tool is not installed is `{"step":..,"tool":..,"skipped":"<why>"}`; an
  installed tool's step is run, never skipped.
- A finding the chosen world keeps on purpose (an advising critic's rule it breaks by
  design) is counted as fixed and named in `"left"` as "kept: <why>", so the owner sees
  every waiver.
- Steps 2 to 4 find and step 5 fixes: record 2 to 4 after step 5, each with what of its
  own was fixed.

## The card

```
node <pomeranian>/scripts/trace.mjs card <project> <run> [screen|component]
```

It prints one mark per step (✓ fixed, ~ some left to the owner, ? skipped with why,
✗ never ran or failed) and exits 1 until every step its scope needs has run.

When kept, report the card as it printed, above the before and after pictures.
