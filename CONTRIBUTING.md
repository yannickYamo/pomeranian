# Contributing

Issues and pull requests are welcome. A change is ready when the checks below pass.

## Where things are

| Path | What it holds |
|---|---|
| `skills/pomeranian/SKILL.md` | The skill an agent reads first: the path from customer to handover |
| `skills/pomeranian/references/` | The guides, one per subject, read when the work calls for one |
| `skills/pomeranian/optional/` | The larger run, the reviewer briefs, how to verify and the CI job |
| `skills/pomeranian/scripts/` | `measure.mjs` and its probes, the self-test and its fixture pages |
| `skills/pomeranian-review/` | The review skill, for a screen that already exists |
| `agents/` | Pomeranian as its own agent, with its helpers |
| `kit/` | The React parts every build starts from, and the page that shows each one |

## Checks

They need Node 20 or later and Chrome.

The skill and the measure:

    cd skills/pomeranian
    npm ci
    npm run lint
    npm test

`npm test` runs the self-test. It measures pages with planted faults and a clean page, and
it checks the guides: word limits, section numbers that are cited, and repeated sentences.

The kit:

    cd kit
    npm ci
    npm run lint
    npm run build

Then measure it in light and in dark, as [the kit's README](kit/README.md) shows. CI runs
all of this on every pull request.

## What a change needs

- **A new or changed check in the measure** comes with a fixture that trips it and a line
  in `scripts/selftest.sh` that expects it. A clean page must still raise nothing.
- **A new rule in a guide** goes in the one reference that owns the subject. Other files
  point to it by file and section.
- **A new kit part** is shown in every state and walked in `kit/kit.walk.mjs`, with a
  `check()` per state.
- **A user-facing change** gets a line in `CHANGELOG.md`.
- Functions stay at 80 lines or fewer. Dependencies are pinned to exact versions.

## Reporting a security problem

Open an issue that says there is one, without the details, and ask for a private way to
send them.
