#!/usr/bin/env bash
# Proves the instrument: each broken fixture must trip its checks, the clean one none.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
port="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$here/fixtures" >/dev/null 2>&1 &
server=$!
out="$(mktemp)"
# Run from a scratch folder: a walk keeps its history in .pomeranian/ under the folder it runs from.
work="$(mktemp -d)"
trap 'kill "$server" 2>/dev/null; rm -f "$out"; rm -rf "$work"' EXIT
cd "$work" || exit 2
sleep 1
kill -0 "$server" 2>/dev/null || { echo "selftest: the fixture server did not start"; exit 2; }
base="http://127.0.0.1:$port"
status=0
measure() { node "$here/measure.mjs" "$@" >"$out" 2>&1; }
# A line expected to start with a count is matched from its first digit, so
# "0 failing" is never found inside "10 failing".
has() {
  case "$1" in
    [0-9]*) grep -qE -- "(^|[^0-9])$(printf '%s' "$1" | sed 's/[][\.*^$(){}?+|/]/\\&/g')" "$out" ;;
    *) grep -qF -- "$1" "$out" ;;
  esac
}
expect() { has "$2" || { echo "MISSED on $1: $2"; status=1; }; }
refuse() { if has "$2"; then echo "WRONGLY RAISED on $1: $2"; status=1; fi; }

# The matcher itself: a count of 10 must not pass for 0.
echo "10 failing check(s), 0 warning(s)" >"$out"
if has "0 failing check(s), 0 warning(s)"; then echo "selftest: 0 failing matched inside 10 failing"; status=1; fi

measure "$base/bad.html" --widths 1280 --max 12
[ "$?" -eq 1 ] || { echo "bad.html did not exit 1"; status=1; }
count=0
for want in \
  "page has no lang" "page has no title" "no viewport meta" "page scrolls sideways" \
  "content above the top cannot be reached" "target under 24x24 px" "control has no accessible name" \
  "two hit areas overlap" "text contrast under WCAG AA" "image has no alt attribute" \
  "keyboard focus is not visible" "still moving under reduced motion" \
  "more than one loud button" "transition on all properties" "transition longer than 500 ms" \
  "ease-in on an interface transition" "animates from scale(0)" "enters or leaves through scale(0)" \
  "no prefers-reduced-motion rule" "no :active style" "text under 12 px" "layout shift over 0.02" \
  "text is cut off by its box" "text sits on other text" "WARN distinct type sizes on the page" "image without reserved size" \
  "- .tiny" "- .cta (800 ms)" "- p.clip" "span.over \"Text laid over\" and span.under"; do
  expect bad.html "$want"; count=$((count + 1))
done

measure "$base/bad.html" --widths 1280 --max 12 --scale 16,32
expect "bad.html --scale" "type size off the project's scale"
expect "bad.html --scale" "- 10px on small"
refuse "bad.html --scale" "- 16px on"

measure "$base/good.html" --widths abc
[ "$?" -eq 2 ] || { echo "a width that is not a number was accepted"; status=1; }
measure "$base/good.html" --step "$here/fixtures/steps.mjs"
[ "$?" -eq 2 ] || { echo "an unknown flag was accepted"; status=1; }

measure "$base/empty.html" --widths 1280
expect empty.html "FAIL nothing rendered to measure"

measure "$base/stepped.html" --widths 1280
expect "stepped.html as loaded" "0 failing check(s), 0 warning(s)"
measure "$base/stepped.html" --widths 1280 --steps "$here/fixtures/steps.mjs"
expect "stepped.html --steps" "== 1280 px · result shown =="
expect "stepped.html --steps" "p#result \"This result is too faint to read\" is"
expect "stepped.html --steps" "1 failing check(s)"
expect "stepped.html --steps" "INFO the walk to this state: 1 press,"
measure "$base/stepped.html" --widths 1280
expect "stepped.html unwalked" "Only the page as loaded was measured. 1 button(s)"
measure "$base/stepped.html" --widths 1280 --steps "$here/fixtures/steps-budget.mjs"
expect "stepped.html budget" "FAIL the walk to this state is over budget"
measure "$base/stepped.html" --widths 1280 --dark
expect "stepped.html --dark" "0 failing check(s)"
measure "$base/label.html" --widths 1280 --steps "$here/fixtures/label.walk.mjs"
expect "label.html" "INFO the walk to this state: 1 press,"
# A slow page: waited out when it answers in time, failed when it never does, and never
# passed half-loaded. A meter with a value is not loading.
measure "$base/slow.html" --widths 1280
expect "slow.html waited out" "0 failing check(s), 0 warning(s)"
measure "$base/slow.html?delay=60000" --widths 1280 --timeout 2 --shots "$work/midload"
expect "slow.html never answers" "FAIL still loading after"
grep -q '"midLoad": true' "$work/midload/shots.json" || { echo "slow.html never answers: its picture was not marked mid-load"; status=1; }
# A live indicator that never clears: failed once, then not waited on at every state.
measure "$base/slow.html?live" --widths 1280 --ready "#ready" --timeout 2 --steps "$here/fixtures/twice.walk.mjs"
[ "$(grep -c "^FAIL still loading after" "$out")" -eq 1 ] || { echo "slow.html?live: a sign that never clears was not failed exactly once"; status=1; }
expect "slow.html?live" "WARN a loading sign that never cleared at an earlier state is still on screen"
measure "$base/slow.html?likely" --widths 1280 --ready "#ready"
expect "slow.html?likely" "WARN looks like loading by its class name"
expect "slow.html?likely" "0 failing check(s)"
measure "$base/slow.html" --widths 1280 --ready "#never" --timeout 2 --inventory "$work/unready.json"
[ "$?" -eq 1 ] || { echo "slow.html: a page that was never ready did not exit 1"; status=1; }
expect "slow.html --ready absent" "FAIL the page was not ready, so nothing at this width was measured"
[ -e "$work/unready.json" ] && { echo "slow.html: an inventory was written from a page that was never ready"; status=1; }
measure "$base/slow.html" --widths 1280,390 --ready "#ready" --shots "$work/shots" --inventory "$work/before.json"
expect "slow.html --ready" "0 failing check(s), 0 warning(s)"
refuse "slow.html --ready" "changed by whoever measured it"
for shot in 1280-as-loaded.png 390-as-loaded.png shots.json; do
  [ -s "$work/shots/$shot" ] || { echo "slow.html --shots: $shot was not written"; status=1; }
done
grep -q '"midLoad": true' "$work/shots/shots.json" && { echo "slow.html --shots: a picture was taken mid-load"; status=1; }
node -e 'const f = require(process.argv[1]).widths["1280"]["as loaded"].figures; process.exit(f.includes("11,154") && !f.some((x) => x.startsWith("11,154 ")) ? 0 : 1)' "$work/before.json" ||
  { echo "slow.html --inventory: the count 11,154 was not recorded alone (a word after a figure taken as its unit)"; status=1; }
measure "$base/slow.html" --widths 1280 --ready "#ready" --steps "$here/fixtures/slow.walk.mjs"
expect "slow.html declared loading" "INFO a loading state, as declared"
expect "slow.html declared loading" "0 failing check(s)"
measure "$base/slow.html" --widths 1280 --ready "#ready" --steps "$here/fixtures/twice.walk.mjs" --shots "$work/twice"
for shot in 1280-answer-shown.png 1280-answer-shown-2.png; do
  [ -s "$work/twice/$shot" ] || { echo "two states with one file name: $shot was not written"; status=1; }
done
# The same page again: nothing went missing. The "redesign": what went missing is named,
# and what only moved, was restyled or merged into a longer label is not.
measure "$base/slow.html" --widths 1280,390 --ready "#ready" --compare "$work/before.json"
expect "slow.html --compare same" "INFO against the earlier inventory: nothing went missing"
expect "slow.html --compare same" "0 failing check(s), 0 warning(s)"
measure "$base/slow.html?after" --widths 1280,390 --ready "#ready" --compare "$work/before.json"
expect "slow.html?after --compare" "FAIL figures missing since the earlier inventory"
expect "slow.html?after --compare" "- 2.9 kg"
expect "slow.html?after --compare" "FAIL test hooks missing since the earlier inventory"
expect "slow.html?after --compare" "- row-south"
expect "slow.html?after --compare" "WARN labels missing since the earlier inventory"
expect "slow.html?after --compare" "- normal"
expect "slow.html?after --compare" "WARN times or dates missing since the earlier inventory"
refuse "slow.html?after --compare" "- busy"
refuse "slow.html?after --compare" "- 4.2 kg"
refuse "slow.html?after --compare" "- peak"
expect "slow.html?after --compare" "- verified"
expect "slow.html?after --compare" "WARN figures whose unit changed or moved to its own line"
expect "slow.html?after --compare" "- 7.5 kg"
awk '/^FAIL figures missing/{on=1; next} on && !/^ +- /{on=0} on' "$out" | grep -q "7.5" && { echo "slow.html?after: a unit moved to its own element was failed as a missing figure"; status=1; }
awk '/^FAIL figures missing/{on=1; next} on && !/^ +- /{on=0} on' "$out" | grep -q "09:14" && { echo "slow.html?after: a ticking time was failed as a missing figure"; status=1; }
# Recording what a state says must not change the page: the next state would show it.
measure "$base/slow.html?after" --widths 1280 --ready "#ready" --steps "$here/fixtures/twice.walk.mjs" --inventory "$work/after.json"
expect "slow.html?after --inventory" "0 failing check(s), 0 warning(s)"
printf '{"widths":{}}' > "$work/empty.json"
measure "$base/slow.html" --widths 1280 --ready "#ready" --compare "$work/empty.json"
expect "slow.html --compare empty" "FAIL the earlier inventory is empty, so nothing was compared"
measure "$base/slow.html" --widths 1280 --compare "$work/absent.json"
[ "$?" -eq 2 ] || { echo "a missing --compare file was not an error"; status=1; }
for bad in 0 99999 abc; do
  measure "$base/good.html" --timeout "$bad"
  [ "$?" -eq 2 ] || { echo "--timeout $bad was accepted"; status=1; }
done
mkdir "$work/locked" && chmod 555 "$work/locked"
measure "$base/good.html" --widths 1280 --shots "$work/locked"
[ "$?" -eq 2 ] || { echo "an unwritable --shots folder was not an error"; status=1; }
expect "--shots unwritable" "cannot be written to"
chmod 755 "$work/locked"
echo "not a recording" > "$work/bad.har"
measure "$base/good.html" --widths 1280 --har "$work/bad.har"
[ "$?" -eq 2 ] || { echo "a --har file that is not a recording was not an error"; status=1; }
expect "--har bad" "is not a HAR recording"

# A slow page (--ready) still gets its reduced-motion check, once.
measure "$base/bad.html" --widths 1280,390 --ready "body"
expect "bad.html --ready" "still moving under reduced motion"

# Presses are counted across two loads of the page.
measure "$base/stepped.html" --widths 1280 --steps "$here/fixtures/reload.walk.mjs"
expect "stepped.html across a reload" "FAIL the walk to this state is over budget"
expect "stepped.html across a reload" "2 presses"

# A recorded answer: without it the page never answers and the failed request says why;
# with it the page is measured.
measure "$base/har.html" --widths 1280 --ready "#ready" --timeout 3
expect "har.html unrecorded" "FAIL the page was not ready"
expect "har.html unrecorded" "scenario.json (404)"
python3 - "$base" "$work/scenario.har" <<'PY'
import json, sys
body = json.dumps({"zone": "North", "load": "4.2 kg"})
entry = {
    "startedDateTime": "2026-01-01T00:00:00.000Z", "time": 0, "cache": {},
    "timings": {"send": 0, "wait": 0, "receive": 0},
    "request": {"method": "GET", "url": sys.argv[1] + "/scenario.json", "httpVersion": "HTTP/1.1",
                "headers": [], "queryString": [], "cookies": [], "headersSize": -1, "bodySize": 0},
    "response": {"status": 200, "statusText": "OK", "httpVersion": "HTTP/1.1", "cookies": [],
                 "headers": [{"name": "Content-Type", "value": "application/json"}],
                 "content": {"size": len(body), "mimeType": "application/json", "text": body},
                 "redirectURL": "", "headersSize": -1, "bodySize": len(body)},
}
json.dump({"log": {"version": "1.2", "creator": {"name": "selftest", "version": "1"}, "entries": [entry]}}, open(sys.argv[2], "w"))
PY
measure "$base/har.html" --widths 1280 --ready "#ready" --timeout 5 --har "$work/scenario.har"
expect "har.html --har" "0 failing check(s)"

node "$here/measure.mjs" --help > "$out" 2>&1 || { echo "--help did not exit 0"; status=1; }
expect "--help" "usage: node measure.mjs"

# The look: the template tells fire on a generic public page; a page that chose its face,
# its scale and its one accent raises nothing with --page, and only its scale and its slow
# entrance without it.
measure "$base/generic.html" --widths 1280 --page
expect "generic.html --page" "typeface named but not served by the page"
expect "generic.html --page" "- Display Nowhere on h1"
expect "generic.html --page" "public page set in a system face"
expect "generic.html --page" "the generated gradient: violet into blue or pink (2)"
expect "generic.html --page" "controls in more than two accent hues"
expect "generic.html --page" "WARN color-scheme not set"
refuse "generic.html --page" "WARN transition longer than 500 ms"
measure "$base/crafted.html" --widths 1280,390 --page
expect "crafted.html --page" "0 failing check(s), 0 warning(s)"
expect "crafted.html --page" "typefaces in use: Fixture Face, ui-monospace"
measure "$base/crafted.html" --widths 1280
expect "crafted.html" "WARN distinct type sizes on the page"
expect "crafted.html" "WARN transition longer than 500 ms"
refuse "crafted.html" "system face"

# Past the edge on a page that clips its overflow, and inside a strip that scrolls without
# showing it, and past the left edge from a right-to-left block; a strip with a name
# scrolls on purpose.
measure "$base/edge.html" --widths 390
expect edge.html "FAIL text or a control runs past the edge of the screen"
expect edge.html "- pre.rtl \"npm install the-package --save-e\" from -73 px, left of the screen"
expect edge.html "- pre \"npm install"
expect edge.html "FAIL text wider than a box that scrolls without showing it"
expect edge.html "- span.hid"
refuse edge.html "span.kept"
refuse edge.html "page scrolls sideways"

# The interface rules: each line of rules.html breaks one.
measure "$base/rules.html" --widths 390
for want in "FAIL dark page without color-scheme: dark" "WARN no theme-color meta" "FAIL font weight changes on hover" \
  "- a:hover → 700" "WARN a link target lands under the sticky header" "- #part: 0 of 64 px" \
  "WARN a loop plays off screen" "- div.far" "WARN motion plays on its own with no pause control" "- div.marquee" \
  "FAIL a field refuses paste" "- input#code"; do
  expect rules.html "$want"; count=$((count + 1))
done

# A walk with the shared fragments: focus lost on a press, focus left off the first error,
# amounts misread or cut, a long name past the edge at 390 and at 320. Fixed, none of it,
# and none of what only looks like it: a required search box outside the form, fields that
# take a paste their own way, a save that ignores an empty amount.
measure "$base/form.html" --widths 390 --steps "$here/fixtures/form.walk.mjs"
for want in "FAIL focus fell to the page after a press removed or disabled its control" "- button#dismiss \"Dismiss tip\"" \
  "focus is on the first invalid field after the submit: focus is on button#send" \
  "form: every control in the first view serves a job: serves none: \"Dismiss tip\"" "amount \"7,40\" reads as meant: read as 740" "amount \"12..34\" reads as meant: read as 12;" \
  "amount \"99999999\" reads as meant: read as 9999999" "amount \"€ 180 EUR\" reads as meant: read as empty" \
  "== 390 px · name unbroken 40 at 320 px ==" "- span#who \"Wolfeschlegelsteinhausenbergerdo\" to "; do
  expect form.html "$want"; count=$((count + 1))
done
refuse form.html "amount \"1,250.50\" reads as meant"
# A modal left with focus behind it, and a sample's links to invented addresses; ?good fixes both.
measure "$base/modal.html" --widths 390 --sample github.com
expect modal.html "focus is outside the open modal"
expect modal.html "web-feat-checkout.invented-preview.dev"
expect modal.html "mailto:team@invented-preview.dev"
refuse modal.html "github.com\""
measure "$base/modal.html?good" --widths 390 --sample github.com
expect "modal.html?good" "0 failing check(s)"
refuse "modal.html?good" "outside the open modal"
measure "$base/modal.html?sheet" --widths 390
expect "modal.html?sheet" "behind the open dialog"
count=$((count + 5))
measure "$base/form.html?good" --widths 390 --steps "$here/fixtures/form.walk.mjs"
expect "form.html?good" "0 failing check(s), 0 warning(s)"

# Cumulative steps, kept per width: a step that runs only on a wide screen is not missed on
# a narrow one; an assertion dropped is warned; a history that cannot be read starts afresh.
printf 'export default async ({ check, assert, width }) => {\n  await check("start");\n  if (width > 320) await check("wide only");\n  assert("title shown", true);\n};\n' > walk.mjs
measure "$base/stepped.html" --widths 1280 --steps walk.mjs
measure "$base/stepped.html" --widths 320 --steps walk.mjs
refuse "steps history, narrow after wide" "steps an earlier run had are gone"
[ -s .pomeranian/steps-history.json ] || { echo "steps history: not written under the folder measure ran from"; status=1; }
printf 'export default async ({ check }) => {\n  await check("start");\n  await check("wide only");\n};\n' > walk.mjs
measure "$base/stepped.html" --widths 1280 --steps walk.mjs
expect "steps history, assertion dropped" "WARN steps an earlier run had are gone (steps files are cumulative)"
expect "steps history, assertion dropped" "- assert \"title shown\""
echo "{ not json" > .pomeranian/steps-history.json
measure "$base/stepped.html" --widths 1280 --steps walk.mjs
[ "$?" -eq 2 ] && { echo "steps history: a corrupt file stopped the run"; status=1; }
expect "steps history, corrupt" "WARN the steps history could not be read, so it was started afresh"

# The repository's shape: a clean tree passes; each planted fault is named.
node "$here/structure.mjs" >"$out" 2>&1 || { echo "structure: the repository has findings:"; grep "^FAIL" "$out"; status=1; }
copy="$work/repo"; mkdir -p "$copy/skills"
cp -r "$here/../../../agents" "$copy/"; cp -r "$here/../../pomeranian-review" "$copy/skills/"
mkdir -p "$copy/skills/pomeranian"; (cd "$here/.." && cp -r SKILL.md references assets optional "$copy/skills/pomeranian/")
r="$copy/skills/pomeranian/references"
echo "See \`references/gone.md\` and \`screens.md\` section 40." >> "$r/web-pages.md"
echo "This sentence is planted twice so the one home per rule check has something to find here." | tee -a "$r/look.md" >> "$r/delight.md"
echo "Ship the smallest step first. [Jane Doe]" >> "$r/screens.md"
echo "See \`run.md\` for the stages." >> "$r/customer.md"
yes "word" | head -1300 | tr '\n' ' ' >> "$copy/skills/pomeranian-review/SKILL.md"
if node "$here/structure.mjs" "$copy" >"$out" 2>&1; then echo "structure: planted faults passed"; status=1; fi
expect structure "names references/gone.md, which does not exist"
expect structure "cites screens.md section 40, which it does not have"
expect structure "this sentence is planted twice"
expect structure "skills/pomeranian-review/SKILL.md body is"
expect structure "cites a person, [Jane Doe]"
expect structure "names run.md bare"

# The trace: names checked, lines appended, the summary counted.
trace() { node "$here/trace.mjs" "$@" >"$out" 2>&1; }
for bad in "nonsense {}" 'route {"status":"timeout"}' 'judge_verdict {"check":"edge"}' 'owner_vote {"check":"edge"}' 'route {"owner":"maybe"}'; do
  trace add "$work" r1 ${bad%% *} "${bad#* }"
  [ "$?" -eq 2 ] || { echo "trace: \"$bad\" was not refused with exit 2"; status=1; }
done
trace add "$work" ../r1 route '{}'
[ "$?" -eq 2 ] || { echo "trace: a run id with a path was not refused"; status=1; }
trace add "$work" r1 pack_ready '{"stage":"pack"}'
trace add "$work" r1 build_measured '{"stage":"build","status":"failed","path":"measure.json"}'
trace add "$work" r1 route '{"stage":"route","part":"hero","tool":"shader","owner":"wrong"}'
trace add "$work" r1 judge_verdict '{"stage":"judge","check":"edge","verdict":"fail"}'
trace add "$work" r1 judge_verdict '{"stage":"judge","check":"focus","verdict":"fail"}'
trace add "$work" r1 owner_vote '{"check":"edge","verdict":"pass"}'
trace add "$work" r1 owner_vote '{"check":"focus","verdict":"fail"}'
trace add "$work" r1 owner_vote '{"pick":"direction-b"}'
[ "$(wc -l < "$work/.pomeranian/runs/r1.jsonl")" -eq 8 ] || { echo "trace: not one line per event"; status=1; }
trace summary "$work"
expect "trace summary" "judge_verdict   2"
expect "trace summary" "owner_vote      3"
expect "trace summary" "pack  1"
expect "trace summary" "r1   edge   fail   pass   differs"
expect "trace summary" "edge   -           0% (0/1)"
expect "trace summary" "focus  100% (1/1)  -"
expect "trace summary" "Routing, judged by the owner: 0 of 1 right"
# The review card: refused shapes, then a card that is not done until every step ran.
for bad in 'review_step {"step":"shine","tool":"x","findings":0,"fixed":0}' 'review_step {"step":"scan","findings":0,"fixed":0}' 'review_step {"step":"scan","tool":"x","findings":1,"fixed":2}' 'review_step {"step":"scan","tool":"x","findings":2,"fixed":1}' 'review_step {"step":"scan","tool":"x","skipped":" "}'; do
  trace add "$work" rv ${bad%% *} "${bad#* }"
  [ "$?" -eq 2 ] || { echo "trace: \"$bad\" was not refused with exit 2"; status=1; }
done
trace add "$work" rv review_step '{"step":"scan","tool":"detect","findings":2,"fixed":2}'
trace add "$work" rv review_step '{"step":"layout","tool":"layout","findings":3,"fixed":2,"left":["title edge"]}'
trace add "$work" rv review_step '{"step":"type","tool":"typeset","skipped":"not installed"}'
if trace card "$work" rv; then echo "trace card: an unfinished review exited 0"; status=1; fi
expect "trace card" "~ layout (layout): 3 found, 2 fixed; left to the owner: title edge"
expect "trace card" "? type (typeset): skipped, not installed"
expect "trace card" "review not done: 4 required step(s) never ran"
for step in critique polish finish verdict; do trace add "$work" rv review_step "{\"step\":\"$step\",\"tool\":\"t\",\"findings\":0,\"fixed\":0}"; done
trace add "$work" rc review_step '{"step":"scan","tool":"detect","findings":0,"fixed":0}'
trace add "$work" rc review_step '{"step":"finish","tool":"checklist","findings":1,"fixed":1}'
if trace card "$work" rc component; then echo "trace card: a component review without its verdict exited 0"; status=1; fi
expect "trace card" "review not done: 1 required step(s) never ran"
refuse "trace card" "layout"
trace add "$work" rc review_step '{"step":"verdict","tool":"reviewer","findings":0,"fixed":0}'
trace card "$work" rc component || { echo "trace card: a finished component review did not exit 0"; status=1; }
trace card "$work" rc page
[ "$?" -eq 2 ] || { echo "trace card: an unknown scope was not refused"; status=1; }
trace card "$work" rv || { echo "trace card: a finished review did not exit 0"; status=1; }
expect "trace card" "review done"
refuse "trace card" "motion"

# Tool selection: the owner's cases score the good picks clean; planted over-selection fails.
select_eval() { node "$here/selection-eval.mjs" "$here/../assets/routing-cases.json" "$@" >"$out" 2>&1; }
select_eval "$here/fixtures/picks-good.json" || { echo "selection-eval: the good picks did not exit 0"; status=1; }
expect "selection good" "over-selection 0"
refuse "selection good" "  miss "
select_eval "$here/fixtures/picks-over.json"
[ "$?" -eq 1 ] || { echo "selection-eval: planted over-selection did not exit 1"; status=1; }
expect "selection over" "over-selection 4"
expect "selection over" "over  motion: transitions-dev is in the case's not list"
expect "selection over" "over  system: Taste, a part this case does not need"
select_eval "$here/fixtures/picks-good.json" --min 1.5
[ "$?" -eq 2 ] || { echo "selection-eval: a --min above 1 was not refused"; status=1; }
echo '{"no-such-case": {}}' >"$work/picks-unknown.json"
select_eval "$work/picks-unknown.json"
[ "$?" -eq 2 ] || { echo "selection-eval: an unknown case was not refused"; status=1; }

if measure "$base/good.html" --press "button.primary" --scale 16,32; then
  grep -q "^WARN" "$out" && { echo "good.html raised a warning:"; grep "^WARN" "$out"; status=1; }
else
  echo "good.html failed:"; grep "^FAIL" "$out"; status=1
fi

[ "$status" -eq 0 ] && echo "selftest: bad.html, rules.html and form.html trip $count named lines, the scale, empty-page, stepped-state, walk-budget, dark, look, edge, ready, loading, picture, inventory, recording, steps-history, trace and selection checks fire, good.html raises nothing"
exit "$status"
