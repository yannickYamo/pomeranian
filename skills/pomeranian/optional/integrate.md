# Plugging Pomeranian into your system

Pomeranian is the design and UX layer of your development system: the coding agent, the pipeline or the CI that builds
your front end. Your system does the making. Pomeranian tells it which tool to use for each part, what to check, what to
measure and who judges, and hands back a result your system can verify. Called by another agent, it never waits on a
person.

## In

The request, plus whatever you have: `PRODUCT.md`, `DESIGN.md`, a file of final words from your writing tool. Supplied
words are placed, never rewritten. When an agent hands it the work, this is the whole hand-off:

```markdown
Use pomeranian for this front end and let it drive.
Asked: <the request, in the owner's words>
Customer: <who uses it, what they came to do, what hurts today>
Keep: <design system, DESIGN.md, brand, components; or none>
Assets: <paths to the words, logo, photos, 3D model>
The bar: <two or three sites>
Means: installs, downloads and image generation allowed
```

For a run with nobody watching, also link every routed tool into the agent's `skills` folder (`scripts/route.mjs --table`
lists them), and under `claude -p` set `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0` so its helper agents get the time they
need.

## Out

The built screens, the verdict and the open decisions, each with the default it took. The last block of the reply is the
same, for machines:

```json
{"verdict": "ship", "blockers": [],
 "open_decisions": [{"question": "", "default": "", "undo": ""}],
 "decided": [{"what": "", "undo": ""}], "assumed": [], "not_verified": [],
 "tools": [{"tool": "impeccable", "part": "directions", "why": "", "ran": true}],
 "receipts": {"measure": ".pomeranian/measure-last.json", "judges": [".pomeranian/judge-walk.md"]}}
```

The full schema is `assets/result.schema.json`.

## Checking a result

`scripts/result-check.mjs` checks a result against its receipts, so "measured, nothing failing" is never only typed. A
result is verified only when a clean measure walked the project as it is now and a fresh judge said ship after it. Every
design tool the brief calls runs, and the result says which ran and why. `scripts/report.mjs` shows across runs which
tools run, which checks fail and which blockers come back most. What to eval and how is in [evals.md](evals.md).

## On every pull request

The measure runs in CI on any page served over http: see [ci.md](ci.md).
