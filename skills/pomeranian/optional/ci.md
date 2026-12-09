# Measuring on every pull request

Optional. The measure is one command with an exit code, so any build system can run it:
0 when no measurable law is broken, 1 when one is, 2 when the command itself is wrong.
Nothing here is needed to use the skill, and none of it is set up without the owner's yes.

## What the job does
1. Builds what ships and serves it over http (`optional/verify.md`, step 1).
2. Gets this skill's scripts and a browser.
3. Runs `scripts/measure.mjs` on each screen's steps file, at the project's widths, in
   light and in dark when the product has both.
4. Fails the build on exit 1, and writes the failing checks where the build shows them
   (`--summary <file>`).

## On GitHub
A sketch to adapt: the build command, the port and the steps file are the project's own,
`ref` names the release to measure with, and the last step is repeated per screen
and with `--dark`. A long walk goes faster as a job matrix (per screen, light and dark),
the runs side by side, never in one runner: a walk shares no CPU with another, so its
timings stay true.

```yaml
name: design
on: pull_request
permissions:
  contents: read
jobs:
  measure:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/checkout@v4
        with:
          repository: yannickYamo/pomeranian
          ref: v3.1.0
          path: .pomeranian-skill
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci && npm run build
      - run: npm ci --omit=dev && npx playwright-core install --with-deps chromium
        working-directory: .pomeranian-skill/skills/pomeranian
      - name: Serve the build
        run: |
          nohup npx vite preview --host 127.0.0.1 --port 4173 --strictPort > preview.log 2>&1 &
          for i in $(seq 1 30); do curl -sf http://127.0.0.1:4173/ >/dev/null && exit 0; sleep 1; done
          exit 1
      - name: Measure
        run: >
          node .pomeranian-skill/skills/pomeranian/scripts/measure.mjs http://127.0.0.1:4173/
          --steps design/app.walk.mjs --summary "$GITHUB_STEP_SUMMARY"
```

## A gate for the agent itself
Also optional. In Claude Code, a Stop hook can refuse "done" until the result is backed:
the agent writes its result to `.pomeranian/result.json`, and the hook runs the checker,
which opens the measure's run record and the judges' reports. Exit 2 sends the agent back
with the problems named; a session with no result is left alone. Add it to the project's
`.claude/settings.json`, with the path to where this skill is installed:

```json
{"hooks": {"Stop": [{"hooks": [{"type": "command",
  "command": "[ -f .pomeranian/result.json ] || exit 0; node ~/.claude/skills/pomeranian/scripts/result-check.mjs .pomeranian/result.json >&2 || exit 2"}]}]}}
```

## Keeping it honest
- Pin `ref`: a build that follows a moving branch changes its verdict without a change
  to the product.
- The job has read access only and no secrets. The page under test is served on the
  runner, and seeded with sample data, never a customer's.
- One steps file per screen, kept beside the code it walks, so a pull request that
  changes a screen changes its walk in the same diff.
- The names each walk asserted are kept in `.pomeranian/steps-history.json`, in the folder
  the measure runs from. Commit that file: a runner starts empty, and without it a build
  cannot warn that a step walked before is gone.
- `--axe` adds axe-core's findings when the project already has it as a dependency.
- A check that fails on a pull request is fixed or ruled on by the owner
  (`.pomeranian/rulings.md`). It is never skipped by loosening the command.
- Pictures for a person to look at: add `--shots <dir>` and keep the folder as a build
  artifact.
