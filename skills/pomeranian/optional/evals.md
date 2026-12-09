# Evals and observability, for the caller

Optional. Pomeranian gives the practice and writes the receipts; the system that calls it
runs the evals, keeps the traces and watches the numbers. Nothing here runs by itself.

## What to eval
One question per stage, answered from a file Pomeranian already writes:

| Stage | Question | Receipt | Checked by |
|---|---|---|---|
| Routing | The tools the job needs, and none extra? | the result's `tools` ledger | `scripts/selection-eval.mjs` on labelled cases; `test/registry.test.mjs` on the labelled briefs of `fixtures/routing-eval.json` |
| Registry | Every tool reachable, its inputs made, its principles anchored? | `assets/tools.json` | `test/registry.test.mjs`: the registry's rules (`measure/registry.mjs`), a brief per register and need that reaches every tool |
| Wiring | Every tool the record claims really used? | `.pomeranian/tool-use.json`, from the transcripts | the run gate at each stop; `scripts/tool-use.mjs --result` |
| Direction | The direction the owner would have picked? | `BRIEF.md`'s Direction line | the owner's pick, as a label |
| Build | Every state within the measurable laws? | `.pomeranian/measure-last.json` | its exit code: deterministic, no model |
| Review | Each judge's verdict the owner's? | `.pomeranian/judge-*.md` | true-positive and true-negative rates on held-out labels |
| Run | Verified, and shipped? | `.pomeranian/result.json` | `scripts/result-check.mjs --require verified` |

Across runs, count the last stage that held against the stage that failed: the cell that
fills fastest is where the next fix goes.

## How to build them
1. **Read before you count.** Read 30 to 100 real runs; for each, a person writes the
   first thing that went wrong, in one line. Group the lines into fewer than ten failure
   modes and count them. A model may help group, never write the notes.
2. **One yes-or-no check per mode**, answered from a receipt: a state reached, a figure
   recomputed, a line crossed. No 1-to-5 scores.
3. **A golden set from real failures.** Each mode's cases become a page fixture, a steps
   assertion or a labelled selection case; every fixed bug adds one. Steps files only
   grow, so a fix round cannot regress.
4. **Calibrate a model judge before it decides.** Split the owner's labels into train, dev
   and test; report the true-positive and true-negative rates on test, never raw
   agreement, and aim near 90%. A new judge runs in shadow, logged but not deciding,
   until it holds.
5. **Rerun on every change** of skill, rule, tool or model. Promote a change only when it
   beats the current one on the golden set, and rerun before believing a small gain.
6. **Freeze what grades.** No agent edits a check, a judge or the golden set it is graded
   by; those change in a pull request a person reviews.

Taste stays a person's: the owner's blind picks are the labels, and model judges keep to
what a receipt can answer.

## What to observe
`.pomeranian/tool-use.json`, written by the run gate at every stop, is read from the
transcripts, never from an agent's report (where hooks do not run, `scripts/tool-use.mjs
<transcript> --result <result.json>` gives the same and exits 1 on an unproven claim): each agent's skills with their commands, agents
started, scripts, tokens and models, and each claim of the result proven or not. Each `result-check` appends a line to `.pomeranian/runs.jsonl` (status, verdict, tools run
and skipped with why, rounds, the stop, cost, blocking judge rows, failing checks);
`scripts/report.mjs` sums them, and `scripts/trace.mjs` keeps the review step by step.
The caller alone holds the rest, and keeps it in the same trace:
- each agent's input slice, model, turns, tokens and time;
- each routing decision with its inputs;
- the owner's verdict beside each judge's;
- every human correction (an override, a reversed fix): the cheapest error analysis there
  is, so each one goes into the notes of step 1;
- a timeout as unknown, never as passed.

Watch the verified rate, rounds per run, tokens and minutes per shipped result, the
checks that fail most, the judge rows that block most and each tool's skip rate. A
number that moves is a reason to read traces, never a verdict. Read about 100 traces at
the start, then a fixed half hour each week.

## Cost
- **Cheapest eval first, each a gate for the next.** The unit tests and the routing-accuracy
  eval (free, every change); the run gate replayed on saved transcripts of past runs (free);
  `scripts/wiring-smoke.mjs`, one small brief on a small model with a spending cap, only
  after those pass; a full build only after the smoke passes. A full build never finds a
  wiring fault a free check could.
- **Deterministic first.** The measure and the result check cost no model tokens; a model
  answers only what they cannot.
- **Tier by role.** Each helper gets the cheapest model that holds its calibrated rates;
  the builder and the art judge keep the strongest.
- **A stable prefix.** `SKILL.md`, the agent's file and the brief come first and stay
  unchanged within a run, so a harness that caches prompts serves every helper from it.
