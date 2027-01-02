# Verifying a front end

Done means measured on the built page, not "the code looks right": `measure.mjs` exits
0 on the steps file. Any agent's claim that it passes is re-run, never believed. Every
flag and what it does is in `node scripts/measure.mjs --help` and the header of
`scripts/measure.mjs`; this file is how to use it well.

## The pass
The builder does steps 1, 3 and 7 to 10. Steps 2 and 4 to 6 are the reviewers' work
(`run.md` section 5); the builder does them only when the task is too small for one.

1. **Build it.** What ships, served over http: the production build, or for a plain
   HTML page the files as shipped. Not a dev server.
2. **Walk every journey** in a real browser: each starting point to its outcome, then
   back through each step with one change at each, at about 1280 and 390 wide, with a
   mouse and then the keyboard alone.
3. **Measure** every state of every screen:
   ```
   node <this skill>/scripts/measure.mjs <url> --steps <screen.walk.mjs> --scale <the project's type sizes>
   ```
   Any page that scrolls is swept top to end, with no flag: a picture over words, the
   page's words running through a clear bar that stays put, and an empty band filling a
   screen are found at whatever stop shows them. A public page adds `--page`: words
   unreadable on a moving scene, dropped frames and a largest paint over 4 s.
   **After a failing run, the next one measures what failed first** (the widths that
   failed, every state's laws, the slow passes only if they failed) and stops there if it
   still fails, so a fix is answered in a fraction of the time; once it passes, the same
   command goes on to the full measure. `--full` skips the first part, `--long` prints
   state by state. A run that stopped on what failed is never the proof.
4. **Read the copy** as the user: the outcome said once, in one vocabulary; every count
   has its rows; one quantity reads the same everywhere.
5. **Press every button** that claims to lead somewhere: it lands on the exact box, with
   focus in it. Close every overlay: focus returns to what opened it.
6. **Hostile inputs:** the standing fragments in the steps, then `break-ui` beyond them.
7. **Reduced motion on:** nothing moves, nothing loops, nothing waits.
8. **Motion, if any changed:** `delight.md` section 9, judged from `--film` sheets.
9. **A public page:** the two detectors of what reads as generated, if installed, then
   Lighthouse through the chrome-devtools tools:
   ```
   node <design-taste-frontend>/scripts/look.mjs <page> --kind site   # a public page (before Taste 2.6: inspect.mjs <page> --widths 1440,390)
   <impeccable>/scripts/impeccable detect <url>
   ```
10. **A reference was given:** the build beside it, differences listed
    (`from-a-reference.md` section 5).

## The steps file

It drives the journey and calls `check("name")` at each stop, so a result, an open menu
or step four is measured like the first screen:
```js
export default async function steps({ page, check, phone }) {
  await page.click("text=Start");
  await check("step 1");
}
```
- **End on the outcome with the brief's budget:** `check(name, { presses, seconds })`
  fails a state reached over budget, presses counted from the walk's start; a see-now job ends `check("answer", { presses: 0 })`
  before any press.
- **Each moment ends in what it must show:** every moment of the brief is a `check`, then
  `await shows(<selector or locator>, ["4.48 s"], { current })`, which fails that state when
  the element is missing or hidden, holds other values, or (with `current`) is not marked
  as the chosen one. The values come from the product's own data, tests or `--before`
  inventory, never from what the build shows. A walk that presses and asserts nothing is
  warned. A press on a disabled control fails as that.
- **Name the answer:** `await answer("#zone")` after a `check` fails that state when the
  element the customer came for is outside the first view at that width, or covered by
  anything painted over it (a stamp, a badge, a bar), even one the pointer passes through.
- **See each press land:** `await seen("#summary")` after a press and its `check` fails
  that state when what the press changed is outside the view where the walk left it, or
  covered: a row far down a list that updates a summary scrolled off above it.
- **Only grows.** A fix round may add assertions, never drop or loosen one, so a
  regression fails at once. Names are kept per width, and one that goes missing is
  warned, as is a walk budget raised above an earlier run's; a step removed on purpose is retired by deleting its name from
  `.pomeranian/steps-history.json`.
- **Standing fragments:** every amount field runs `scripts/fragments/input-fuzz.mjs`,
  every name field `scripts/fragments/worst-case.mjs`, every screen's first view
  `scripts/fragments/first-view.mjs` with that screen's jobs (a control that serves
  none is folded or cut). Every screen whose data comes over the network runs
  `scripts/fragments/failure-states.mjs` with its data requests: empty, a server error,
  three seconds late and offline, each in words, in its place, with a next step
  (`emptyAction: false` when empty is good news with nothing to do). Dates
  and addresses get a wrong, a pasted and an empty entry by hand. Each fragment's options are in its header.
- **A change inside an existing product** walks the screens next to it as well: the
  measure warns when one action looks two ways across the walk, which is drift.
- **A state meant to show loading** is declared, `check("connecting", { loading: true })`;
  so is a live indicator that never clears, or every state waits the whole timeout.
- Name it `<screen>.walk.mjs` beside the project's tests: a name with `.test.` or
  `.spec.` is picked up by the test runner and fails there.

## What a run leaves
- `.pomeranian/measure-last.json` in the folder it ran from: the address, the steps file
  and its hash, the exit code and the failing checks. A result names it as its receipt.
- A `Next:` line with the one next step: the first failing check to fix, the walk
  to add, or the review. Two runs failing the same checks say "no progress".
- `.pomeranian/measure-last.txt`, the report as printed, named on the last line: read it
  when the output was cut short, never measure again to see the rest.
- `--before`, on a product that exists and before any change: every state read, pictured
  and inventoried into `.pomeranian/before/`, with `sheet.md`: the journey's failing and
  warning checks, the borrowed parts, the picture slots and what it ships. A baseline is
  read, not judged: it exits 0 and is no round of the build. `route.mjs` reads it, so a
  finding calls its tool. `--after`, once the work is done, prints what was fixed, what
  is open and what is new, and writes `.pomeranian/after/proof.html` to hand over.
- Pictures with `--shots` are the window; `--full-shots` takes whole pages.
- A warning when a state was reached by a click no person made (a script's), judged by
  what the page saw, whatever code the steps used: no person can do that.
- With `--agent-walk`, every press must land on a control with a role and a name, and a
  click by script fails. Write the steps by role and name (`getByRole`, `getByLabel`).
  It passing means an agent can use the product (`references/beyond-the-screen.md`).

## Which tools ran, and why
```
node <this skill>/scripts/route.mjs BRIEF.md                         # the tools this brief calls, each with its reason
node <this skill>/scripts/result-check.mjs result.json --brief BRIEF.md
node <this skill>/scripts/report.mjs                                 # across runs
```
- The result's `tools` ledger names each required tool as run, with its output as a receipt,
  or why not. A required, installed tool missing, or skipped for time at `standard`
  or `thorough`, is a problem; a receipt that does not exist is one too.
- Each check appends a line to `.pomeranian/runs.jsonl`: status, verdict, the tools that
  ran and why others did not, rounds, the stop, cost and the measure's failing checks.
  `report.mjs` turns them into each tool's run rate, the top skip reasons and the checks
  that fail most, so a tool that keeps being skipped shows before it costs a release.
- `POMERANIAN_TOOLS_DIR` points the routing at another folder of installed tools; a test
  uses it so the machine's own never count.

## Slow pages, pictures and redesigns

- **Say what "answered" looks like** (`--ready`) rather than raising the wait, which only
  guesses. A state is measured once it stops showing a sure sign of loading, and the
  wait counts in the walk's seconds, as it does for the customer.
- **A scenario that takes minutes is recorded once** and replayed (`--har`). To record
  it, open the page once in a Playwright context made with
  `recordHar: { path: "scenario.har" }`, wait for the answer, and close the context, at
  the same address and port you measure: a request the recording lacks goes to the
  network.
- **Pictures** (`--shots`) are taken as each state is measured, and `shots.json` marks
  any caught mid-load. The builder and every reviewer judge from these.
- **A redesign** records what every state says before the first change (`--inventory`)
  and compares after every round on the same data (`--compare`). A missing figure or
  test hook fails, and so does a figure now beside a different label (two readings
  exchanged). A control usable before and now disabled or hidden is named: on purpose
  is decided and listed; an action the journey needs is put back. A missing label is checked: reworded on purpose is decided and
  listed; a status word or a unit dropped is put back and proposed to the owner with a
  recommendation (SKILL.md, "Who decides what"). A live screen changes in steps, each
  measured and compared, never all at once: most changes fail, and a step that fails is
  undone alone.

## What it proves, and what it leaves to a person

It fails, per state and width, on what it can prove: a page that never got ready or
never stopped loading, console errors and failed requests, sideways scroll and text past
the edge, zoom blocked in the viewport meta, lost or invisible focus, focus under a bar
that stays put and modals that leak it, a press that changes the
screen with nothing announced, small, unnamed or competing
controls, contrast under WCAG AA (text on a picture, a canvas or a film read against the
pixels behind it, at their weakest tenth), motion under reduced motion, a film used as the picture
that is not muted and inline or has no poster, layout shift over 0.1, a dialog opened
over a dialog, an empty state that flashes before the content arrives, a
slow press, a walk over budget, a lost figure on a redesign, and the cheap mechanical
checks of Vercel's web interface guidelines. It warns on craft a person decides: cut-off
or overlapping text, sizes off the scale, more than one loud button, unserved
typefaces, template tells, restraint (the same badge on most rows, a sparkle icon,
decoration typed into the words, help that repeats its label or sits on every field, text
cut with room to spare, a coloured side border, boxes three deep), and motion such as `transition: all`, ease-in or an entrance
from `scale(0)`. Its output names each.

It leaves to a person: whether the main content gets room, whether a figure wraps,
motion started by a hover or a scroll, a shift within half a second of a press, anything
below the fold the steps did not reach, controls drawn in SVG, the inside of a web
component or a frame, a part of the page that failed to appear, and anything about
meaning. Focus under a bar is read on the page as loaded, at a desktop width, tabbing forward: a
control hidden by a top header on the way back is a person's to check. `--axe`
adds axe-core's own findings (the project's copy, else the skill's); running the measure on every pull request is in `optional/ci.md`.
`--config <file.json>` sets a project's own limits and adds its loading words in any
language (`scripts/measure/limits.mjs` lists them); a limit taken from a standard can be
made stricter, never looser. `npm test` proves the script on planted faults; run it after
changing the script.

## The laws of verifying (they cost the most to learn)

- **The artifact is the test.** Open the built page, measure the geometry, read the copy,
  on what ships.
- **The instrument is a suspect, including the one just written.** A result that says all
  of a population is broken is a broken measurement. Two of your own measurements
  disagreeing means one instrument is wrong: reconcile before building on either. A check
  that cannot come out negative checks nothing.
- **A pass with nothing in it is not a pass.** State how many things a check looked at.
  Zero targets, zero rows or the wrong page measured is a failed measurement.
- **A picture the customer would not see is not evidence.** A state caught mid-load, a
  capture that timed out, a state never reached: retake it once after finding why, or
  report it as not verified. Never judge from it, never count it as a pass.
- **Nothing the product says is lost by a redesign:** the same figures, words and test
  hooks, moved or restyled as needed.
- **Measure every surface that can be reached:** each step, tab, open menu, empty and
  error state, not only the busiest one.
- **Break it on purpose.** A check is proven by putting the defect back and watching it
  go red, and by confirming the defect really went back in.
- **Built is not reachable.** A component that exists, is styled and is imported can
  still be absent from the screen it was for. Reach it as the user would.
- **The spec is the floor.** Reduce the scope before lowering the finish: part of a
  feature done well beats all of it done roughly, and an unfinished part stays out of
  the user's hands unless it is better somewhere and worse nowhere.
- **Papercuts are work.** Use it as the user would (keyboard only, a narrow window, a
  slow machine, one theme a round) and fix the small flaws found.
- **Fix the rule, not the example.** A finding on one screen is a rule for every screen.
- **The builder does not grade the build.** Review is by someone who did not make it.
- **Done is not good.** Every detail is a decision; anything that could be swapped for
  another without loss was not one.
- **Review the journey, not the screen.** Walk it end to end and log each point of
  friction; a screen judged alone hides what came before it.
- **A ban moves the cliché.** Forbidding a font or a colour sends a model to the next
  most common one. Draw from a curated set, or name the first three ideas and discard
  them.
