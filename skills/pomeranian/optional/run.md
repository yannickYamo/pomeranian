# The run: who does what, in what order

How an agent takes a front-end task from request to hand-over without a brainstorm and
without marking its own work. Scale it to the task: the table at the end says how much
of it a small change needs.

## Stage 0. Intake (minutes, no questions that the files can answer)
1. Read the project's `CLAUDE.md`, `DESIGN.md`, `PRODUCT.md`, its tokens and
   `.pomeranian/rulings.md`.
2. Name the job and the surface (`screens.md` section 1). That picks the first screen
   and the rules.
3. Write the brief from `assets/BRIEF.md` and the context pack (`conductor.md`
   section 1): user, motivators, job, outcome in one sentence, the request's verbs and
   how the stack delivers each, the screens with their jobs (what leads, what is folded,
   what is cut), states,
   register, world, the category's own look, the bar, the delight plan, the
   assumptions; a line that does not apply to this task is left out. Write it
   to a file the reviewers can be given (the project's docs if it keeps such files,
   otherwise a scratch file).
4. Ask only what `defaults.md` section 1 lists, once, with a suggested answer each. Go
   on with the suggestions if no answer comes.

Leaves: a brief and a context pack every agent and tool brief is cut from.

## Stage 1. World, directions, shape
- **Shape**, for a new screen or page: two or three in a few lines each, written in the
  brief. What leads the first screen, what follows, and the presses and seconds to the
  outcome. For a booking calendar, say: the next free slot first; the day's timeline
  first; the list of rooms first. Take the one that fits the job and reaches the outcome
  fastest, with one line on why. Minutes, not a design round. The owner sees the shapes
  only if they asked to explore.
- **Look**, when it is not set: a reference (`from-a-reference.md`, which then replaces
  the rest of this stage); otherwise direction agents in parallel, one per tool
  (`conductor.md` section 4: Impeccable's world step, Taste's draw), each fed from the
  pack. The conductor keeps one with a line on why and keeps the others for the
  hand-over. Inside a brand, the tools work within it and the world still comes from
  the pack.
- When the owner asked to explore, or gave only a feeling: several rough variants as
  working pages, then perfect only the chosen one. With `impeccable live` installed, variants of one element are tried in the browser with
  it. Whole-page variants are shown on one address with a switch
  in the corner (original, A, B, C), so the owner flips between them on the real page
  instead of comparing pictures; the URL keeps the choice (`?v=b`) so it can be sent.

Leaves: the world sentence, the chosen direction, the chosen shape and the tokens file.
No component is built before they exist.

## Stage 2. Build
- A builder agent, given the pack and the chosen direction's sheet (`conductor.md`
  section 4). In the order of `defaults.md` section 7: the whole journey plain first,
  then section by section, in the direction's system.
- The tools the brief's Tools line names (`tools.md`, the selection rule): components
  from the floor, restyled to the system; states built with the component; motion last, from the
  delight plan, with the motion tools.
- Real content from the first minute: real names, real lengths, the real figures. A
  layout proven on placeholder text is not proven.

## Stage 3. Measure (the builder, every round)
The script in `verify.md` step 3, on what ships (the production build, or the files as shipped), at the widths in the brief, with a
steps file that walks the journey so every state is measured, ending on the outcome with
the brief's budget (`check("answer", { presses: 0 })` for a see-now job). Every FAIL is fixed. Every
WARN is fixed or answered in a line, except text over text or cut-off text on a page
customers see first: that is fixed. "Done" is the script's exit status 0 on the steps
file, never a report of it. The script cannot see destinations, copy or taste: those
are stage 4.

**Steps files only grow.** A fix round may add assertions, never drop or loosen one, so
a regression fails at once. Every amount field runs the standing fragment
`scripts/fragments/input-fuzz.mjs`, every name field `scripts/fragments/worst-case.mjs`;
dates and addresses get a wrong, a pasted and an empty entry by hand. Every screen's first
view runs `scripts/fragments/first-view.mjs` with the brief's jobs for that screen: a
control that serves none is folded or cut, never left.

The same run takes the pictures (`--shots`), each when its state has settled, so the
builder and the reviewer judge what the customer would see and nobody loads a slow page
twice for a screenshot. A redesign of an existing screen records what it says before the
first change (`--inventory before.json`) and is compared after every round
(`--compare before.json`), on the same data (a fixture, or a recorded answer with
`--har`): a figure or a test hook that went missing is a failure. A missing label is
checked: reworded on purpose is decided and listed; a status word or a unit dropped
is put back, and proposed to the owner with a recommendation (SKILL.md, "Who decides
what").

**The evidence is complete or it says so.** Every state the brief lists has a settled
picture and a measurement. A picture caught mid-load, a run that timed out, a state
that was never reached: retake it once, after finding why (wait for the page to answer,
not for longer). If it still fails, the hand-over lists it under "not verified". It is
never counted as a pass, and never judged from a half-loaded picture.

## Stage 3b. The look loop
On a new screen, page or product, once the measuring run passes: the art judge
(`conductor.md` section 5) answers its checks. A failed blocking check is refined
through the tool that made the part, at most twice; a third round means the direction
was wrong: take the next one. Skipped only for a one-line fix and a layout pass.

## Stage 4. Review by those who did not build it
The builder never grades its own work. Start fresh reviewers, each given the address of
the running build, the brief, the settled pictures from stage 3 (and the before
pictures, for a redesign), and one lens from `optional/reviewer-briefs.md`; never the
builder's opinion of what is good, and never a list of what to confirm. Where the
pictures answer the question, the reviewer reads them instead of loading the page again.

| Lens | Looks for | Skill it loads |
|---|---|---|
| Customer walk | From where the customer starts, cold: hesitation, what they believed, what they would do next, whether they come back | the customer card; `customer.md` |
| Journeys | Dead buttons, wrong destinations, lost focus, back losing input, a count with no rows, one figure said two ways | the playwright tools; `browser-qa` if installed |
| Craft and tells | Hierarchy, spacing, alignment, states, what reads as generated, from screenshots at both widths | the craft brief; `impeccable` critique if installed |
| Hostile content | Long, short, missing, huge, non-Latin, zero, error | `break-ui` |
| Motion (only if motion changed) | The rules of `delight.md`, at a fifth speed and interrupted | reads `review-animations` |
| Against the reference (only if one was given) | Differences from the reference, and anything carried over that is the other company's | none |
| Accessibility (public or regulated) | Keyboard alone, names, order, contrast in every state | `accessibility` or the chrome-devtools a11y skill if installed |

A skill in the last column that is not installed is never a blocker: the lens's brief
in `optional/reviewer-briefs.md`, with the playwright tools, does the same review.

Each reviewer reports: confirmed twice, seen once, not covered. A model judging a
screenshot favours a full first screen and a familiar layout, so the art judge holds
the checks against the named bar products, never against what is familiar. Its failed
checks send work back; the owner still has the last word on taste, and the hand-over
offers the directions not taken. The conductor starts the reviewers, never the builder;
with none to start, the hand-over says "self-reviewed" (`conductor.md` section 4).

## Stage 5. Fix
- Reproduce the finding first.
- State the rule it broke and fix that on every screen, never the one example.
- A test that fails without the fix, where a test can see it. A warning in a test is a
  failure.
- Record the decision and its reason in the run record (below).
- Measure again. Review again only what changed.

## Stage 5b. The ship verdict
For a screen or a product, the ship verdict is given by the judge on the customer walk,
in the same pass, with the art judge's findings beside it (`optional/reviewer-briefs.md`). It comes with a
friction log (each moment that needs a fix or blocks, one line each, and the nice
touches in a sentence) and with what the reviewer did not cover. A reviewer's "ship" is a strong first opinion, not the
owner's: the hand-over says what it rests on. Every critical
and serious blocker is fixed. A second fresh look is started only for a critical fix,
and checks only that. With no reviewer to start, the builder gives it from screenshots
and says so. Hand over on "ship", or with the fixes marked "fixed, not re-reviewed".

## Stage 6. Hand over
To the owner, in plain words (SKILL.md, "Talking to the owner"): the page itself, what
is better for their customers, the walk from a cold start to the outcome (how many
presses, how many seconds), what was assumed, and the calls that are theirs (the
judgment laws, the outcome's words, anything that would be a new feature), each with a
recommendation, and the calls this skill made for them (the world and direction, with
the two not taken; labels it reworded, things it moved), each easy to undo. Anything not verified is said plainly, with why. Then what
to watch after launch: the moment that shows a customer got
value, the event to record, and a fifteen-minute test with three real customers
(`customer.md` section 10). In a file in the project: what was verified and how (measured in a
browser, covered by tests only, reviewed by whom), what was not, and the findings.

## Stage 7. Learn
- A correction is applied everywhere it holds on this project. It becomes a rule for
  every project when the owner says so, or when the same mistake is seen a second time
  (then propose the rule; nothing is written until the owner agrees).
- Every correction the owner makes is an `owner_correction` trace event, a ruling, and
  a line in the project's `DESIGN.md` under "Corrections": the date, the screen, what
  was wrong and what is right. It is read at intake, so it is never made twice.
  `learn-taste`, if installed, does the same across a session.
- Anything the owner finds after the reviewer said "ship" is a miss by the reviewer.
  Propose one yes-or-no line for it in the hand-over. Once the owner agrees, it goes in
  the project's `DESIGN.md` under "Reviewer checks", which every reviewer is given, so
  the next one looks for it. A line that has never caught anything in many runs is a
  candidate to drop.
- General rules go into this skill's reference files. Rules of one product go into that
  project's `CLAUDE.md` or `DESIGN.md`. A rule that can be measured also goes into
  `scripts/measure.mjs`, with a line in the fixtures that proves it fires.

## The run record

Kept in the project's `.pomeranian/`, read at intake and by every judge.
- **Trace.** The conductor appends one event per step:
  `node <this skill>/scripts/trace.mjs add <projectDir> <runId> <event> '<json>'` writes
  `{ts, run, stage, agent, event, status, data}` to `.pomeranian/runs/<runId>.jsonl`,
  with `tokens` and `ms` in `data` when known.
  Events: `pack_ready`, `route` (part, tool, confidence, reason, runner-up; `owner`
  right or wrong when the owner marks it), `direction_proposed`, `direction_chosen`,
  `build_measured` (the measuring JSON's path), `judge_verdict` (check, pass or fail,
  receipt), `owner_vote` (the owner's verdict on a check, or a pick),
  `owner_correction`, `ruling`, `open_decision`, `round_started`, `done`,
  `error`. Status: `completed`, `failed`, `partial`, `stale` or `unknown`. `done` carries
  the decided calls with how to undo each, the open decisions with the default taken,
  and what is unverified. `trace.mjs summary` prints the event counts, judge fails per
  check, the transition failure matrix, TPR and TNR per check against the owner's
  votes, and routing judged by the owner.
- **Rulings** (`.pomeranian/rulings.md`), one line each: the date, the ruling, why, the
  run ID, and the source (owner or conductor). An owner's ruling outranks the
  conductor's; a judge may flag one, never reverse it.
- **Decisions**: each routing pick, direction and fix with its reason, as trace events.
- **Per screen** (`.pomeranian/screens.md`): what is shown, what is folded and what is
  cut, each with its reason in the person's terms. The hand-over shows it as choices
  beside what they came from, never as mechanics.

Later, the same core (the pack, `measure.mjs`, the checks, the run record) gets thin
entry points beside the skill: a headless command line and an event endpoint that
streams these events. Nothing of that is built until the checks are calibrated.

## How much of this a task needs

| Task | Agent effort | Stages |
|---|---|---|
| A one-line fix (a colour, a label, a spacing) | `quick` | Fix, measure the page |
| A prototype | `quick` | 0 to 3; the builder gives the verdict from its own pictures and says so |
| One component or one state | `quick` | 0 in a sentence, 2, 3, and the hostile-content lens |
| A layout pass on an existing screen (spacing, order, overlap; nothing new) | `layout` | 0 in a few lines with the inventory before the first change, 2, 3 at the product's main width (pictures) and the second width as loaded, compared with the inventory on the same data every round, one reviewer (craft and the ship verdict together) on the settled pictures, 5, 6; no fleet. Aim: about 15 minutes |
| A new screen or a redesign of one | `standard` | 0 to 3b with the fleet, two judges (the customer walk with the ship verdict; the art against the bar), 5, 6 |
| A new page, product or public site | `standard` | 0 to 3b with the fleet, two judges as above, 5, a short second look only at critical fixes, 6 |
| A release the owner names as one | `thorough` | All of it: every lens, and a second look at every fix |

## The budget

Time and tokens are part of the product. The fleet runs in parallel where it can, so it
costs more tokens than one agent; its time has not been measured yet. Each step is boxed:
- **The context pack:** about 5 minutes.
- **Directions:** two or three agents in parallel, about 5 to 10 minutes, written and
  dealt, not built.
- **The identity** (with no brand): about 5 minutes.
- **The look loop:** at most two rounds of about 5 minutes.
- **Read** this file's steps and only the references they name for this job; never all.
- **Plan the pictures before taking any.** About ten in all, taken by the measuring run
  (`--shots`) at the width the product is used at (phone first, for a product used on a
  phone): each state the job needs, once; before and after pairs only for the states
  that changed. The second width is measured as loaded, without a picture of every
  state. The reviewer reads these pictures rather than taking its own. Look at them where
  they decide something: the first build, and after the review's fixes; between them,
  read the measuring script's text. A brief that asks for many more gets the cost in one
  line and the smaller set; the rest is offered.
- **Slow data is answered once.** When a scenario takes long to answer, never wait on it
  for each picture. Start from scenarios that have already answered, a fixture, or a
  recording of the answer replayed (`--har`; `verify.md` has the recipe), and say
  which; scenarios already answered come first. Tell the script what "answered" looks like (`--ready`) instead of raising the
  wait.
- **Measure** one width while building; the full walk (the brief's widths, dark only
  when the page ships a dark theme) before the review and after the fixes.
- **The look is never the step saved.** The context pack, the directions and the look
  loop run on every new screen or page. Directions are dealt and written, not built;
  the loop is at most two rounds.
- **Two judges** on a standard run, one on a quick or layout pass. The fleet's bounds are
  in `conductor.md` section 4. Say in the hand-over what was skipped and why.
