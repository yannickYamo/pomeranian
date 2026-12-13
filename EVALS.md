# What was measured

## One line in, a page out

Two agents built a page from the same one-line request for an operations team that books time on shared equipment: one with no design skill, one following Pomeranian. Both pages were measured the same way.

| | Without | With Pomeranian |
|---|---|---|
| Failing checks | 5 (29 targets under 24 px, one contrast failure, four fields with no visible focus) | 0 across 12 states |
| First screen | The next free slot and a Book button | A three-step form; the answer two steps away |

The skill now decides the first screen from the user's job. A fresh agent given only the skill and a one-line request to let an operator see and book the next free slot opened on the answer (what, where, the countdown, one Book button), above a 24-hour timeline. It measured 0 failures and 0 warnings in six states at 1280 and 390, in light and dark; booking took 1 press. It took about 7 minutes. No second reviewer was started, so the craft review was the builder's own.

The same request with design skills installed beside Pomeranian: it handed the look to the Taste skill's app-screen run and kept the shape, the states and the measuring. The first screen again led with the next slot and its Book button, now with a drawing of the slot, each machine's status and a 24-hour timeline by site. It measured 0 failures in nine states at 1280 and 390, with 12 warnings, all labels on the drawing and the timeline crossing their lines. It took about 8 minutes.

## A real rebuild

A coding agent was given this skill and one task: redesign a live monitoring dashboard (a live view, counts, system metrics, an evaluation panel) to the level of a reference product. It had the skill's files and nothing else. The backend was not running, so it built a fixture mode that feeds the same messages.

| Measure | Result |
|---|---|
| Time to a first version worth keeping | about 20 minutes |
| Time to done (built, measured, reviewed, fixed) | about 51 minutes |
| Questions asked of the owner | none; 11 assumptions listed, each with what would change it |
| States measured | 9 (live, a filter off, reading an instant, empty, connecting, disconnected, error, stalled, as loaded) at 1280 and 390 wide |
| Failures in the final measure | 0; two warnings, both answered |
| Defects found by the independent reviewer and fixed | 9, including a retry that lengthened its own back-off and rows that reordered while live |

## The measuring script

`npm test` runs the self-test: broken pages must trip 70 named lines, the script must exit 1 on it and 2 on a bad flag, the scale, empty-page and stepped-state checks must fire, and a clean page with a scrolling pane under a sticky bar must raise nothing. A page that blocks zoom and puts a link under a fixed bar must fail on both, with the link half in view and the button in the bar left alone; the summary must name the failing checks; and `--axe` must report a stand-in's findings, or say it was not run. A page that answers late must be waited out, fail when it never answers or never gets ready, and pass a declared loading state; a live indicator that never clears must fail once, not at every state; and a redesign that dropped one figure, one status word and one test hook must have those three named, with a moved unit, a hidden label and a moved clock flagged for a look and nothing else raised. A generic public page must show its template tells (an unserved typeface, a system face, the violet gradient, too many accent hues), and a crafted one that serves its own face must raise nothing as a public page. Each check added in 1.8 and 2.0 was broken on purpose once to see the self-test fail.

## Blind, side by side

One person judged, blind, pairs of working apps built from the same one-line request: one by an agent with no design skill, one with Pomeranian. The sides were shuffled and unnamed. For each pair the judge used both apps at desktop and phone width, said whether each would ship today, and picked one.

| Requests | Pomeranian picked | Would ship: Pomeranian / plain |
|---|---|---|
| Six single pages (landing, settings, dashboard, phone checkout, pricing from a reference, a calculator) | 5 of 6 | not asked |
| Products worked in (a job board, a support inbox, a monthly money view, settings, a dashboard) | most | most |
| Consumer apps (ordering, booking, sharing costs) | fewer than half at first; 2 of 2 with brand before screens and the category's conventions first | close to even at first; 2 of 2 against 1 of 2 |

Against the strongest design skill working alone (Taste), with Pomeranian making the art itself, the same judge picked Pomeranian on both consumer phone apps (a grocery budget and plant watering, for simplicity and identity) and Taste on a developer tool's landing page and a shop's order desk. Pomeranian's own art was generic on the landing page and too loud on the work-in screen. That result is why 2.0 drives the tools for the art instead of competing with them, keeps the world quiet on screens people work in, and rules out the category's own look.

It wins most clearly where the customer works in the product or looks after money or property. Consumer apps, where the category has a strong look, were its weakest until it started from the category's conventions and its own brand. One person judged, so one person's taste is a limit of this test.

## Failure modes

Counted from 20 independent judge reports on four blind comparisons (the walk and the art for each build): the three worst findings of each, 60 in all, each sorted into one mode, plus the reasons a person gave when picking blind. The judges' checks (`optional/reviewer-briefs.md`) come from this table.

| Mode | Count | Example | Check |
|---|---|---|---|
| Layout collision or overflow: text on a line, a mark or a neighbour; content past the edge | 16 | code cut off at 390 behind a body that clipped overflow; a ring drawn through the figure | J-6 |
| A state broken or unreached, or focus lost | 11 | one watering made the item vanish on phones; focus dropped to `<body>` | J-2 |
| The world or the answer dropped: below the fold, out of the lower half, or a device that no longer carries it | 8 | the proof below the fold at 1440; the lower half turned to plain cards | J-1 |
| Clustered tells, or the wrong volume for the register | 7, and 2 owner reasons | a boxed tag on every row; a person: generic on a landing page, too loud on a screen worked in | J-8 |
| Desktop composition: an empty half, or a phone column | 6 | 1280 as a phone column on a coloured field | J-7 |
| A figure wrong, missing or said two ways | 5 | a missed deadline shown as a calm normal state | J-3 |
| Input misread | 3 | a second keypad dot turned 12.34 into 1,234 | J-4 |
| A verb of the request not delivered | 2 | "reminds", with no reminder | J-5 |
| Motion not earned: a planned moment missing, or waiting for a press | 2 | the signature resting on its weakest frame until pressed | J-9 |

Beyond the modes: two of the 60 were regressions made by a fix (so steps files only grow); three findings were reversed by a later fresh judge, and one rule got three answers from three judges (so rulings are logged and read first); three were missed by the measuring script (text past the edge under clipped overflow, a shift at the press, focus lost to `<body>`).

## What a person picked, blind

One person compared Pomeranian's builds with the strongest design skill working alone, without knowing which was which, and said for each pair which they would use and why. On the consumer phone apps, Pomeranian was picked for being simpler and having its own identity. On a landing page and a screen worked in all day, the other side was picked: the art was generic on the page and too loud on the work screen. Later comparisons failed builds on missing features, broken behaviour and graphics below the bar, which is why the art now comes from the tools and every state is walked before a verdict. These are labels, not a calibration: under ten pairs, none held out, and no rate computed from them.

Each comparison asks two questions, in this order: which serves you better (what is shown, what is hidden, how fast the job is done), then which looks better. The first ranks first.

## Tool selection: a scorer self-check

`scripts/selection-eval.mjs` scores picks against `skills/pomeranian/assets/routing-cases.json`: 16 cases, 10 labelled by the owner and 6 proposed; a proposed case is listed but not scored until it has a label. It fails on any over-selection or on accuracy under `--min` (0.8). The picks it is tested with, `scripts/fixtures/picks-good.json`, were written by hand from the same labels, so they pass by construction. No case is held out, and no agent writes picks. What it shows is that the scorer counts hits, misses and over-selection correctly; it says nothing yet about how well `references/tools.md` picks.

## The real eval, after about 20 real runs

Once the owner has labelled about 20 real runs, the method in [optional/evals.md](skills/pomeranian/optional/evals.md) runs on them: error analysis first, a golden set of real failures, and checks and selection scored on held-out labels as true-positive and true-negative rates. Model judges of taste are close to random against a person's eye, so the owner's eye stays the final judge of the look.

## Time and tokens

On the same consumer apps, the budgeted method took about 20 minutes and about 185k tokens for the builder, against 30 to 50 minutes and 200 to 250k without it. A plain build took 5 to 10 minutes and about 110k. Judged blind against the unbudgeted builds, the budgeted ones held up when every step ran.

## Cost, watched on every run

A run's cost is its turns times the context each turn replays, so both are counted. `node skills/pomeranian/scripts/run-cost.mjs <transcript.jsonl> --budget page` reads a session's transcripts and prints the turns, the tokens replayed, the mean and peak context, what the turns were spent on and how often the measure ran, each held against `assets/budgets.json`; it exits 1 when a line is over. The stop hook writes the same figures to `.pomeranian/tool-use.json` at every stop. A change to this skill is an improvement when the same brief stays inside the budget and the measure and the judge find no more than before.

## Guardrails, each with its test

| What goes wrong | What stops it | Tested in |
|---|---|---|
| A new look built beside a template or brand that exists | `route.mjs` opens with the house found: faces, colour tokens, `DESIGN.md`, template and brand files | `test/house.test.mjs`, `test/start.test.mjs` |
| A means the brief withheld, found at the end | `route.mjs` names what is capped before anything is built | `test/start.test.mjs` |
| Many screens built before anyone saw the first | Past three screens the run stops at a checkpoint, a valid hand-over | `test/start.test.mjs`, `test/result-rules.test.mjs` |
| A check measured again and again without being fixed | After three failing runs in a row the measure says to stop and hand it over | `test/record.test.mjs` |
| The whole page measured again to answer one fix | After a failing run the next measures what failed first | `selftest.sh` (recheck lanes) |
| A narrow run that reads like a wide one | The result says what it walked out of how much, and names the rest | `test/result-rules.test.mjs`, `selftest.sh` |
| A tool loaded only to satisfy the record | Outside the look's core a routed tool is never a condition of the result | `test/result-rules.test.mjs` |
| A build written before its brief is routed, its tools then run only to fill the record | The first write of the build is told so once, with the routing command, and goes through | `test/start-gate.test.mjs` |
| Judge after judge on one build | A build gets two fresh judges (four on a thorough brief); a further one is refused | `test/start-gate.test.mjs` |
| A passing measure run again on a build nobody changed | The same measure of unchanged files answers from its record | `test/record.test.mjs` |
| A command run only to satisfy the record | A command outside the review's own steps needs no line in the record | `test/result-rules.test.mjs` |
| Two tools routed together that fight each other | The clash is a link in the registry; the route names it and what to do | `test/registry.test.mjs`, `test/routing.test.mjs` |
| A route so long it is paid for on every turn | The route's answer is held under a word budget | `test/routing.test.mjs` |
| The final check released while a judge is still running | A stop made while a started agent runs is neither held nor counted | `test/run-gate.test.mjs` |
| A record written by hand from facts the scripts already hold | `result-check.mjs --draft` writes them and keeps what the agent wrote | `test/draft.test.mjs` |
| A film in which nothing moves, a drawing too faint to read | Both fail in the measure | `test/pixels.test.mjs`, `selftest.sh` |

## What is not established

- **The budgets are first values.** They are set from a few runs and will move as runs are recorded.
- **The judges' checks are not calibrated.** No held-out labels exist, so a judge's "ship" is a first opinion.
- **Tool selection is not measured.** Only the scorer is tested; no real picks have been scored.
- **The script is a floor, not a judge.** In the rebuild it raised no failure on a first build that was missing a whole column and had not loaded its typeface. A person or a reviewer caught those. It does not see whether the main content gets room, whether a figure wraps, or anything about meaning.
- **Few runs.** One rebuild and one request with a baseline, each run once. The public-page path, the reference path and the correction round have not been run on a real project. A set of requests across surfaces, each built with and without the skill and judged blind by a person, would make "better" a number.
- **Not every exemption is in the self-test.** The skips for sticky bars, nested controls, wrapped links, drawings and screen-reader text were checked on a separate set of pages, not by `npm test`.
- **Limits stated in [verify.md](skills/pomeranian/optional/verify.md):** content below the fold that the steps do not scroll to, a layout shift within half a second of a press, the inside of web components and frames.
