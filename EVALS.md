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

## Time and tokens

On the same consumer apps, the budgeted method took about 20 minutes and about 185k tokens for the builder, against 30 to 50 minutes and 200 to 250k without it. A plain build took 5 to 10 minutes and about 110k. Judged blind against the unbudgeted builds, the budgeted ones held up when every step ran.

## What is not established

- **The script is a floor, not a judge.** In the rebuild it raised no failure on a first build that was missing a whole column and had not loaded its typeface. A person or a reviewer caught those. It does not see whether the main content gets room, whether a figure wraps, or anything about meaning.
- **Few runs.** One rebuild and one request with a baseline, each run once. The public-page path, the reference path and the correction round have not been run on a real project. A set of requests across surfaces, each built with and without the skill and judged blind by a person, would make "better" a number.
- **Not every exemption is in the self-test.** The skips for sticky bars, nested controls, wrapped links, drawings and screen-reader text were checked on a separate set of pages, not by `npm test`.
- **Limits stated in [verify.md](skills/pomeranian/references/verify.md):** content below the fold that the steps do not scroll to, a layout shift within half a second of a press, the inside of web components and frames.
