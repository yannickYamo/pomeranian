# Verifying a front end

Done means measured on the built page, not "the code looks right": `measure.mjs` exits
0 on the steps file. Any agent's claim that it passes is re-run, never believed.

## The pass
The builder does steps 1, 3 and 7 to 10. Steps 2 and 4 to 6 are the journeys and
hostile-content reviewers' work (`run.md` stage 4); the builder does them only when the
task is too small for a reviewer.

1. **Build it.** What ships, served over http: the production build, or for a plain
   HTML page the files as shipped. Not a dev server.
2. **Walk every journey** in a real browser: each starting point to its outcome, then
   back through each step with one change at each. Desktop (about 1280 wide) and phone
   (about 390 wide). Mouse, then keyboard alone.
3. **Measure** every state of every screen with the script:
   ```
   node <this skill>/scripts/measure.mjs <url> --steps <screen.walk.mjs> --scale <the project's type sizes>
   ```
   The steps file drives the journey and calls `check("name")` at each stop, so a
   result, an open menu or step four is measured like the first screen:
   ```js
   export default async function steps({ page, check, phone }) {
     await page.click("text=Start");
     await check("step 1");
   }
   ```
   `check(name, { presses, seconds })` also counts the walk: the presses and seconds from
   the start of the steps to that state, and it fails the state when either is over the
   budget. End the file on the outcome with the brief's budget; for a see-now job that
   is `check("answer", { presses: 0 })` before any press. Steps files are cumulative
   (`run.md` stage 3) and import the standing fragments `scripts/fragments/input-fuzz.mjs`,
   `scripts/fragments/worst-case.mjs` and `scripts/fragments/first-view.mjs` (every control
   in a screen's first view serves one of its jobs). Without a steps file the script
   says how many buttons open states it did not measure. A state meant to show loading
   (connecting, updating) is declared, `check("connecting", { loading: true })`, and is
   then measured as the loading state it is. The steps also get `assert(name, ok, detail)`
   for a fact the journey must hold (a count, a saved value) and `firstErrorFocused()`
   after a failed submit; each fragment is one call, `await amountFuzz(api, { field, read })`
   or `await worstCase(api, { field, read })`, with its options in the file's header. Check
   and assertion names are kept per width in `.pomeranian/steps-history.json` under the
   folder the script runs from; a name that goes missing in a later round is warned, and
   a step removed on purpose is retired by deleting its name from that file.

   **Slow pages.** Each state is measured once it stops showing a sure sign of loading
   (a busy region, a progress bar with no value, a short "Loading…" line), waited for up
   to `--timeout` seconds (30 by default, at most 3600; it also caps the page's first
   load); the wait counts in the walk's seconds, as it does for the customer. A sign
   still there after a full wait fails that state once and is not waited on again at
   that width. Tell it what "answered" looks like, `--ready "<selector>"`,
   and nothing is measured before that element shows; a width where it never shows
   fails, with the page's errors and failed requests to say why. Raising `--wait` only
   guesses. A live indicator that never clears ("Syncing…", a busy region on a live
   feed) is declared, `check("live", { loading: true })`, with `--ready` set to the
   data, or every state waits the whole timeout. A scenario that takes minutes is
   recorded once and replayed with `--har <file>`; to record it, open the page once in
   a Playwright context made with `recordHar: { path: "scenario.har" }`, wait for the
   answer, and close the context. Record it at the same address and port you measure:
   a request the recording does not hold goes to the network. With `--ready`, the
   reduced-motion load runs at the first width only, so a slow page is not waited on
   twice for every width.

   **Pictures.** `--shots <folder>` saves one picture per state per width, each taken
   when that state was measured, and `shots.json` lists them and marks any taken
   mid-load. These are the pictures the builder and the reviewer judge from.

   **A redesign of an existing screen.** Before the first change,
   `--inventory before.json` records what every state says, as a person sees it (text
   hidden or for screen readers only is left out), without touching the page: each
   figure with its unit, each date and time, each short label, each test hook
   (`data-testid` and its kin) and each control's name.
   After every round, `--compare before.json` reports what went missing, state by state,
   with the same steps and the same data (a fixture or `--har`). A number that went
   missing fails; a number whose unit changed, or moved to its own block, is a warning to
   check it still reads with its unit. Moving, reordering, restyling a unit inline and
   merging a label into a longer one raise nothing; a test hook that only moved to
   another state is not missing. Times and dates are warned apart, since a clock moves
   between two runs. A width that was not ready is not compared. An inventory is not written
   from a page that was not ready, and a compare against an empty one fails.

   Keep it in the project beside its tests, named `<screen>.walk.mjs`: a name with
   `.test.` or `.spec.` in it is picked up by the project's test runner and fails
   there. Other flags: `--page` (a public page: landing, marketing, pricing,
   portfolio; a display type scale and a slow entrance are its choice and are not
   warned, a system face for its words is), `--dark` (the dark theme), `--decision` (a tighter word
   budget), `--sample` (above), `--press "<selector>"` (time to first change; it runs before the steps),
   `--wait <ms>` (settle time before measuring, 800 by default: raise it for a page
   that inserts a banner late), `--widths`, `--max`, `--json`, and `--ready`,
   `--timeout`, `--shots`, `--inventory`, `--compare` as above. A flag it does not know
   is an error. With steps, the page's script policy is switched off so the steps can
   wait on the page; a second load with the policy on still reports what it blocks.

   It fails on:
   - a page that never showed its `--ready` element: nothing at that width is measured;
   - a state still showing a sure sign of loading once `--timeout` has passed, unless the
     steps declared it a loading state;
   - with `--compare`, a number or a test hook that was there before and is gone;
   - a `--shots` picture that could not be saved (a folder that cannot be written to
     stops the run before it starts);
   - a page that rendered nothing, or has no `lang`, no title or no viewport meta;
   - console errors and failed requests;
   - sideways scroll, visible text whose right edge passes the window even where the
     page clips overflow, and content that cannot be reached;
   - focus left on `<body>` after a press removes or disables its control; focus left
     outside an open modal; and an open modal (marked modal, or any dialog over a scrim
     that dims or blurs the page) that Tab or Shift+Tab walks out of, tried 24 times with
     time for its focus guards, then focus put back;
   - with `--sample <hosts|none>` (a sample or demo build), a link to any host not named
     there: an invented address sends the person nowhere, so it answers in the page;
   - the cheap mechanical checks from Vercel's and Rauno Freiberg's guidelines that the
     script names in its output;
   - a control under 24x24 px, two controls competing for one press, a control with no
     name, an image with no alt, a `--press` selector that is not there;
   - a steps file that stops or never calls `check`;
   - the walk to a state over its budget in presses or seconds;
   - a page that could not draw (WebGL failing): what it draws was not measured. The
     browser runs software GL, so a canvas or a globe draws without a graphics card;
   - text contrast under WCAG AA on the ground it sits on;
   - keyboard focus that cannot be seen;
   - anything moving or looping under reduced motion, sampled once after load;
   - layout shift over 0.1 on the way to a state (it warns over 0.02);
   - with `--press`, more than 400 ms from the press to the first change.

   It warns on: a steps file with fewer assertions than the last round's; with `--compare`, a short label or a control name that is gone (reworded
   on purpose is yours to list as decided; a status word or a unit dropped is the
   owner's), a figure whose unit changed, a time or date that changed; a loading sign
   that never cleared, at the states after the one it failed; an element whose class says skeleton,
   spinner or loader (often left on finished content, so check the picture); text cut
   off by its box, text on other text, a type size off the
   project's scale (or more than eight sizes when no scale is given, except with
   `--page`; the designed figure's sizes belong in `--scale`), more than one loud button on the first screen, a typeface named but not
   served by the page (customers see a fallback), with `--page` the words set in a
   system face, a violet gradient into blue or pink on a button, a headline or a large
   ground, controls in more than two accent hues, the word budget, `transition: all`, a transition over
   500 ms (not with `--page`), ease-in, an entrance from `scale(0)`, no `:active` style, no reduced-motion
   rule, text under 12 px, an input under 16 px on a phone, an image with no reserved
   size. It prints what it measured, the choices on the first screen and the rows the
   main heading takes.

   What it leaves to a person: whether the main content gets room, whether a figure
   wraps, motion started by a hover or a scroll, a shift that lands within half a
   second of a press, anything below the fold that the steps did not scroll to, a
   control drawn inside an SVG, a thing made pressable only by `tabindex`, a hit area widened by a pseudo-element, a
   whole part of the page that failed to appear, a typeface that did not load, the inside
   of a web component or a frame, and anything about meaning. Text or a control that
   scrolls under a sticky bar is covered, not colliding; a control wholly inside
   another on purpose is not an overlap.

   The script is itself tested: `bash scripts/selftest.sh` holds 30 named lines the
   broken fixture must trip, the exit codes, the scale, empty-page and stepped checks,
   a slow page waited out, never answering (its picture marked mid-load), never ready
   (with an inventory refused), ready with meters on it and reacting to any change of
   its attributes (so a measurement that touched it would show), with a declared loading
   state, with a loading class left on and with a live indicator that never clears
   (failed once, not waited on at every state), the pictures written, two states with
   one file name, an inventory compared with itself (nothing missing), with an empty one
   (a failure) and with a redesign that dropped one figure, one status word and one test
   hook, hid a label from sight, restyled a unit inline, moved another into its own
   block, merged a label and moved a clock on (the three named, the hidden label and the
   moved unit warned, the clock warned apart, the rest left alone); a page that answers
   only from a recording, with and without it; presses counted across a reload; bad
   `--timeout`, `--shots` and `--har` values refused; a generic public page that must
   show its template tells and a crafted one, with a face it serves itself, that must
   raise nothing with `--page`; and a clean fixture that must raise nothing. Run it after changing the script. It
   does not prove console errors, failed requests, a shift over 0.1, a slow press, the
   word budget, the phone-only checks, or most of the exemptions above; those were checked
   against a separate set of pages when they were written.
4. **Read the copy** as the user: is the outcome said once, in the one vocabulary? Does
   every count have its rows? Does the same quantity read the same everywhere?
5. **Press every button** that claims to lead somewhere: it lands on the exact box, with
   focus in it. Close every overlay: focus returns to what opened it.
6. **Hostile inputs:** the two standing fragments in the steps, then `break-ui` for a
   component's worst-case data beyond them.
7. **Reduced motion on:** nothing moves, nothing loops, nothing waits.
8. **Motion, if any changed:** the checks of `delight.md` section 9 (a fifth of the speed,
   interrupted, twenty times, throttled).
9. **A public page:** if those skills are installed, run their two detectors of what reads as generated; then Lighthouse
   through the chrome-devtools tools:
   ```
   node <design-taste-frontend>/scripts/inspect.mjs <url>
   <impeccable>/scripts/impeccable detect <url>
   ```
10. **A reference was given:** the build beside the reference, differences listed
    (`from-a-reference.md` section 5).

## Who checks, what follows a finding, what is handed over

`run.md`: stage 4 (reviewers who did not build it, one lens each, briefs in
`optional/reviewer-briefs.md`), stage 5 (reproduce, fix the rule on every screen, add the
test) and stage 6 (the hand-over, which leads with the walk to the outcome).

## The laws of verifying (they cost the most to learn)

- **The artifact is the test.** Open the built page, measure the geometry, read the copy.
  Verify against what ships (the production build, or the files as shipped), not a dev
  server.
- **The instrument is a suspect, including the one just written.** A result that says all
  of a population is broken is a broken measurement. Two of your own measurements
  disagreeing means one instrument is wrong: reconcile before building on either. A check
  that cannot come out negative checks nothing.
- **A pass with nothing in it is not a pass.** State how many things a check looked at.
  Zero targets, zero rows or the wrong page measured is a failed measurement, never a
  clean product.
- **A picture the customer would not see is not evidence.** A state caught mid-load,
  a capture that timed out, a state never reached: retake it once the page has
  answered, or report it as not verified. Never judge from it, never count it as a pass.
- **Nothing the product says is lost by a redesign.** Record what each state says
  before the first change and compare after: the same figures, words and test hooks,
  moved or restyled as needed.
- **Measure every surface that can be reached,** not the busiest one: each step, each
  tab, each open menu, each empty and error state (`measure.mjs --steps`).
- **Break it on purpose.** A check is proven by putting the defect back and watching it
  go red, and by confirming the defect really went back in.
- **Built is not reachable.** A component that exists, is styled and is imported can
  still be absent from the screen it was for. Reach it as the user would.
- **The spec is the floor.** A thing that does what was asked is the start. Reduce the
  scope before lowering the finish: part of a feature done well beats all of it done
  roughly, and an unfinished part stays out of the user's hands, unless it is a strict
  improvement on what they have now (better somewhere, worse nowhere).
- **Papercuts are work.** The people who build it use it every day. After the build,
  use it as the user would (keyboard only, a
  narrow window, a slow machine, one theme a round) and fix the small flaws found:
  each takes under an hour, and a product is the sum of a thousand of them.
- **Fix the rule, not the example.** A finding on one screen is a rule that holds for
  every screen, or it is not a fix.
- **The builder does not grade the build.** Review is by someone who did not make it,
  given the page and the brief, never the builder's opinion (`run.md` stage 4).
- **Done is not good.** Rounded corners and a shadow only look finished. Every detail
  is a decision; anything that could be swapped for another without loss was not one.
- **Review the journey, not the screen.** Walk it end to end and log each point of
  friction; a screen judged alone hides what came before it.
- **A ban moves the cliché.** Forbidding a font or a colour sends a model to the next
  most common one. Draw from a curated set, or name the first three ideas and discard
  them.
