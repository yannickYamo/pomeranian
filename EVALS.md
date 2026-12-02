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

`npm test` runs the self-test: a broken page must trip 30 named lines, the script must exit 1 on it and 2 on a bad flag, the scale, empty-page and stepped-state checks must fire, and a clean page with a scrolling pane under a sticky bar must raise nothing. A page that answers late must be waited out, fail when it never answers or never gets ready, and pass a declared loading state; a live indicator that never clears must fail once, not at every state; and a redesign that dropped one figure, one status word and one test hook must have those three named, with a moved unit, a hidden label and a moved clock flagged for a look and nothing else raised. A generic public page must show its template tells (an unserved typeface, a system face, the violet gradient, too many accent hues), and a crafted one that serves its own face must raise nothing as a public page. Each check added in 1.8 and 2.0 was broken on purpose once to see the self-test fail.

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

Counted from the round 8 judge reports (four briefs, the walk and the art at each judging, 20 reports): the three worst findings of each, 60 in all, each sorted into one mode, plus the owner's reasons from the round 7 blind vote. The judges' checks (`optional/reviewer-briefs.md`) come from this table.

| Mode | Count | Example | Check |
|---|---|---|---|
| Layout collision or overflow: text on a line, a mark or a neighbour; content past the edge | 16 | code cut off at 390 behind a body that clipped overflow; a ring drawn through the figure | J-6 |
| A state broken or unreached, or focus lost | 11 | one watering made the item vanish on phones; focus dropped to `<body>` | J-2 |
| The world or the answer dropped: below the fold, out of the lower half, or a device that no longer carries it | 8 | the proof below the fold at 1440; the lower half turned to plain cards | J-1 |
| Clustered tells, or the wrong volume for the register | 7, and 2 owner reasons | a boxed tag on every row; owner: generic on a landing page, too loud on a screen worked in | J-8 |
| Desktop composition: an empty half, or a phone column | 6 | 1280 as a phone column on a coloured field | J-7 |
| A figure wrong, missing or said two ways | 5 | a missed deadline shown as a calm normal state | J-3 |
| Input misread | 3 | a second keypad dot turned 12.34 into 1,234 | J-4 |
| A verb of the request not delivered | 2 | "reminds", with no reminder | J-5 |
| Motion not earned: a planned moment missing, or waiting for a press | 2 | the signature resting on its weakest frame until pressed | J-9 |

Beyond the modes: two of the 60 were regressions made by a fix round (so steps files only grow); three findings were reversed by a later fresh judge, and one rule got three answers from three judges (so rulings are logged and read first); three were missed by the measuring script (text past the edge under clipped overflow, a shift at the press, focus lost to `<body>`).

## Calibration

The labels are the owner's blind votes: for each pair, the side picked, whether each would ship, and the reason, mapped to a check. That gives each check a pass or fail label per side.

| Round | Brief | Owner picked | Owner's reason, as a check | Judges on the Pomeranian side |
|---|---|---|---|---|
| 7 | grocery budget, phone | Pomeranian | simpler, its own identity | not judged by checks |
| 7 | plant watering, phone | Pomeranian | simpler, its own identity | not judged by checks |
| 7 | developer tool, landing page | Taste | generic art: J-8 fail | not judged by checks |
| 7 | shop order desk | Taste | too loud for a screen worked in: J-8 fail | not judged by checks |
| 8 | grocery budget, phone | Taste | missing features and broken behaviour: J-2 fail | not yet: J-4, J-2 |
| 8 | developer tool, landing page | Taste (Pomeranian had the more distinct look) | animation and graphics below the bar: J-9 fail | not yet: J-1, J-7 |
| 8 | shop order desk | not voted | | ship |
| 8 | plant watering, phone | Pomeranian (both would ship) | good | not yet: J-5, J-6, J-7 (stricter than the owner) |
| 9 | developer tool, landing page, three builds | none would ship; leaned Pomeranian | bugs and unfinished controls: J-2 fail; the dither's rendering defects | art ship; walk not yet: J-2, J-3 |

From round 10 each blind round asks two questions, in this order: which serves you better (what is shown, what is hidden, how fast the job is done), then which looks better. The checks of the first (J-1 to J-7) are calibrated on the first answer, J-8 and J-9 on the second; the first ranks first.

- **Split** the labels 10–20% train (examples in a check's critique), 40–45% dev (tuning) and 40–45% test (read once per change) once there are about 20 labelled pairs; until then no rate is claimed.
- **Report** TPR (the owner failed it and the judge failed it) and TNR (the owner passed it and the judge passed it) per check, never raw agreement. The target is about 90% each.
- **Shadow first:** a new or changed check or judge runs beside the current one, its verdict traced but not acted on, until its test rates are reported.
- **Selection accuracy:** `scripts/selection-eval.mjs` scores picks on `skills/pomeranian/assets/routing-cases.json` (contexts the owner labelled, each with the right tool per part and the tools that would be over-selection), written by an agent that read only `references/tools.md` and each case's context. It fails on any over-selection or accuracy under `--min` (0.8). Each live `route` event the owner marks right or wrong counts too. A change to `tools.md` is promoted only when its score matches or beats the current one.
- **Per stage:** `trace.mjs summary` gives the transition failure matrix (the last stage that succeeded against the stage that failed).
- **Review:** about 100 traces first, random then targeted, the owner writing the most upstream error of each; then 30 minutes a week. A trace is JSONL, so it reads as a spreadsheet.

## Changing the skill

- **Golden set.** Every significant bug becomes a regression fixture in the self-test or a steps assertion. A change to a rule, a check, a judge or a model is promoted only if it beats the current one on the fixed brief set (the self-test plus the four briefs above); a small gain is rerun before it is believed.
- **Rule addresses.** A prose rule is addressed by its file and the first words of its line (`screens.md: Hick`), so rules carry no inline tags to maintain; the ablation run lists each rule it removed by that address. The judges' checks keep their IDs, `J-1` to `J-9`.
- **Ablation, on each model release,** by a model that did not write the rules: a novelty scan first flags what the new model already does unprompted; then each flagged rule is removed and the fixed brief set rerun with the checks. A rule whose removal moves no check rate and no owner pick is cut. Exact values (thresholds, tokens) stay unless a run shows them unused. A "never" that can be measured becomes a check in the script instead. Cuts go through a reviewed pull request; the tag before it is the rollback.

## Time and tokens

On the same consumer apps, the budgeted method took about 20 minutes and about 185k tokens for the builder, against 30 to 50 minutes and 200 to 250k without it. A plain build took 5 to 10 minutes and about 110k. Judged blind against the unbudgeted builds, the budgeted ones held up when every step ran.

## What is not established

- **The checks are not yet calibrated.** Until test TPR and TNR exist, a judge's "ship" is a first opinion.
- **The script is a floor, not a judge.** In the rebuild it raised no failure on a first build that was missing a whole column and had not loaded its typeface. A person or a reviewer caught those. It does not see whether the main content gets room, whether a figure wraps, or anything about meaning.
- **Few runs.** One rebuild and one request with a baseline, each run once. The public-page path, the reference path and the correction round have not been run on a real project. A set of requests across surfaces, each built with and without the skill and judged blind by a person, would make "better" a number.
- **Not every exemption is in the self-test.** The skips for sticky bars, nested controls, wrapped links, drawings and screen-reader text were checked on a separate set of pages, not by `npm test`.
- **Limits stated in [verify.md](skills/pomeranian/optional/verify.md):** content below the fold that the steps do not scroll to, a layout shift within half a second of a press, the inside of web components and frames.
