#!/usr/bin/env bash
# Proves the instrument: each broken fixture must trip its checks, the clean one none.
#
# Every measurement runs first, independent ones side by side, each in its own folder and
# with its own output file; then every expectation is read from those files in order.
# Runs that depend on one another or wait on time (slow.html, --timeout, --har) go one at
# a time in three lanes, the steps-history walk in a fourth, with timeouts that leave room
# for a loaded machine; the Doherty timing of --press runs alone at the end.
# POMERANIAN_SELFTEST_JOBS caps the runs at once (lanes included).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
port="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$here/fixtures" >/dev/null 2>&1 &
server=$!
disown "$server"
outs="$(mktemp -d)"
log="$outs/log.out"
out="$log"
# Run from a scratch folder: a walk keeps its history in .pomeranian/ under the folder it runs from.
work="$(mktemp -d)"
trap 'kill "$server" 2>/dev/null; chmod -R u+w "$work" 2>/dev/null; rm -rf "$outs" "$work"' EXIT
cd "$work" || exit 2
for _ in $(seq 50); do (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null && break; sleep 0.1; done
kill -0 "$server" 2>/dev/null || { echo "selftest: the fixture server did not start"; exit 2; }
base="http://127.0.0.1:$port"
status=0
cores="$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4)"
jobs_at_once="${POMERANIAN_SELFTEST_JOBS:-$((cores + 2 < 8 ? cores + 2 : 8))}"

# run <id> <args>: one measurement, its output in $outs/<id>.out and its exit code in
# $outs/<id>.code, run from $work/<id> (or $work/$DIR when DIR is set).
run() {
  local id="$1" dir="$work/${DIR:-$1}"
  shift
  mkdir -p "$dir"
  (cd "$dir" && node "$here/measure.mjs" "$@" --long ${FULL---full} >"$outs/$id.out" 2>&1; echo "$?" >"$outs/$id.code")
}
# spawn <command...>: in the background, once fewer than $jobs_at_once are running.
spawn() {
  # A short sleep, not `wait -n`: macOS ships bash 3.2, which has no `wait -n`.
  while [ "$(jobs -rp | wc -l)" -ge "$jobs_at_once" ]; do sleep 0.2; done
  "$@" &
}
# use <id>: the expectations below read that run's output and exit code.
use() { out="$outs/$1.out"; code="$(cat "$outs/$1.code")"; }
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

# ---- the runs ------------------------------------------------------------------------------

# A slow page waited out, failed when it never answers, never passed half-loaded.
lane_loading() {
  run slow "$base/slow.html" --widths 1280
  run slow-never "$base/slow.html?delay=60000" --widths 1280 --timeout 2 --shots "$work/midload"
  run slow-live "$base/slow.html?live" --widths 1280 --ready "#ready" --timeout 5 --steps "$here/fixtures/twice.walk.mjs"
  run slow-likely "$base/slow.html?likely" --widths 1280 --ready "#ready"
  # A loading line in another language; a project's own word, without and with its --config.
  printf '{"limits":{"pressMs":250},"loadingWords":["Even geduld"]}' >"$work/limits.json"
  printf '{"limits":{"pressMs":900}}' >"$work/looser.json"
  run stuck-french "$base/slow.html?stuck=Chargement%E2%80%A6" --widths 1280 --ready "#ready" --timeout 3
  run stuck-own "$base/slow.html?stuck=Even%20geduld%E2%80%A6" --widths 1280 --ready "#ready" --timeout 3
  run stuck-config "$base/slow.html?stuck=Even%20geduld%E2%80%A6" --widths 1280 --ready "#ready" --timeout 3 --config "$work/limits.json"
  run config-looser "$base/slow.html" --widths 1280 --config "$work/looser.json"
  run config-absent "$base/slow.html" --widths 1280 --config "$work/no-such.json"
  run slow-unready "$base/slow.html" --widths 1280 --ready "#never" --timeout 2 --inventory "$work/unready.json"
}

# The inventory, then the same page and its "redesign" compared with it.
lane_inventory() {
  run slow-ready "$base/slow.html" --widths 1280,390 --ready "#ready" --shots "$work/shots" --inventory "$work/before.json"
  run compare-same "$base/slow.html" --widths 1280,390 --ready "#ready" --compare "$work/before.json"
  run compare-after "$base/slow.html?after" --widths 1280,390 --ready "#ready" --compare "$work/before.json"
}

# Declared loading states, pictures, an inventory without a compare, and recordings.
# What each reading sits beside and which controls are usable, then a redesign that keeps
# every meaning and one that breaks it; and the walk that asserts each moment's outcome.
lane_relations() {
  run rel-before "$base/relations.html" --widths 1280 --inventory "$work/relations.json"
  run rel-moved "$base/relations.html?moved" --widths 1280 --compare "$work/relations.json"
  run rel-swap "$base/relations.html?swap" --widths 1280 --compare "$work/relations.json"
}

# An effect the person asked for, read from the pixels of the part they named.
lane_effect() {
  local dir="$work/effect"
  mkdir -p "$dir"
  for q in dither smooth grain text stripes cell; do
    local u="$base/dither.html"; [ "$q" = dither ] || u="$u?$q"; [ "$q" = cell ] && u="$base/dither.html?cell=4"
    (cd "$dir" && node "$here/effect-check.mjs" "$u" --effect dithering --part "#hero" --wait 300 >"$outs/effect-$q.out" 2>&1; echo "$?" >"$outs/effect-$q.code")
  done
}

lane_recorded() {
  run slow-declared "$base/slow.html" --widths 1280 --ready "#ready" --steps "$here/fixtures/slow.walk.mjs"
  run slow-twice "$base/slow.html" --widths 1280 --ready "#ready" --steps "$here/fixtures/twice.walk.mjs" --shots "$work/twice"
  run after-inventory "$base/slow.html?after" --widths 1280 --ready "#ready" --steps "$here/fixtures/twice.walk.mjs" --inventory "$work/after.json"
  printf '{"widths":{}}' >"$work/empty.json"
  run compare-empty "$base/slow.html" --widths 1280 --ready "#ready" --compare "$work/empty.json"
  run compare-absent "$base/slow.html" --widths 1280 --compare "$work/absent.json"
  run har-unrecorded "$base/har.html" --widths 1280 --ready "#ready" --timeout 3
  record_har
  run har "$base/har.html" --widths 1280 --ready "#ready" --timeout 15 --har "$work/scenario.har"
}

# A recorded answer for har.html, written as Playwright's routeFromHAR reads it.
record_har() {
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
}

# Cumulative steps, kept per width, in one folder: a step that runs only on a wide screen is
# not missed on a narrow one; an assertion dropped is warned; a history that cannot be read
# starts afresh.
lane_history() {
  local dir="$work/history"
  mkdir -p "$dir"
  printf 'export default async ({ check, assert, width }) => {\n  await check("start");\n  if (width > 320) await check("wide only");\n  assert("title shown", true);\n};\n' >"$dir/walk.mjs"
  DIR=history run history-wide "$base/stepped.html" --widths 1280 --steps walk.mjs
  DIR=history run history-narrow "$base/stepped.html" --widths 320 --steps walk.mjs
  cp "$dir/.pomeranian/steps-history.json" "$outs/history-written.json" 2>/dev/null
  printf 'export default async ({ check }) => {\n  await check("start");\n  await check("wide only");\n};\n' >"$dir/walk.mjs"
  DIR=history run history-dropped "$base/stepped.html" --widths 1280 --steps walk.mjs
  echo "{ not json" >"$dir/.pomeranian/steps-history.json"
  DIR=history run history-corrupt "$base/stepped.html" --widths 1280 --steps walk.mjs
}

# A page that fails on a phone only: a recheck with no run before it is a full run, and
# after one it measures the phone alone.
lane_recheck() {
  DIR=recheck run recheck-first "$base/recheck.html" --widths 1280,390 --recheck
  DIR=recheck run recheck "$base/recheck.html" --widths 1280,390 --recheck
  cp "$work/recheck/.pomeranian/measure-last.json" "$outs/recheck-record.json" 2>/dev/null
  # With no flag at all, a run after a failing one measures what failed first and stops there;
  # once the page passes, the same command goes on to the full measure.
  DIR=first FULL= run first-fails "$base/recheck.html" --widths 1280,390
  DIR=first FULL= run first-again "$base/recheck.html" --widths 1280,390
  DIR=fixed FULL= run fixed-fails "$base/recheck.html" --widths 1280,390
  sed -i.bak 's|recheck.html|good.html|' "$work/fixed/.pomeranian/measure-last.json"
  DIR=fixed FULL= run fixed-passes "$base/good.html" --widths 1280,390
}

mkdir "$work/locked" && chmod 555 "$work/locked"
echo "not a recording" >"$work/bad.har"
spawn lane_loading
spawn lane_inventory
spawn lane_recorded
spawn lane_relations
spawn lane_effect
spawn run stage "$base/stage.html" --widths 1280
for q in clean dialogs badges sparkle typed help cut stripe boxes flash held; do
  u="$base/restraint.html"; [ "$q" = clean ] || u="$u?$q"
  spawn run "restraint-$q" "$u" --widths 1280
done
spawn run stage-stall "$base/stage.html?stall" --widths 1280
spawn run rel-walk "$base/relations.html" --widths 1280 --steps "$here/fixtures/relations.walk.mjs"
spawn run rel-wrong "$base/relations.html?wrong" --widths 1280 --steps "$here/fixtures/relations.walk.mjs"
spawn run rel-disabled "$base/relations.html?swap" --widths 1280 --steps "$here/fixtures/relations.walk.mjs"
spawn lane_history
spawn lane_recheck
spawn run bad "$base/bad.html" --widths 1280 --max 12
spawn run bad-scale "$base/bad.html" --widths 1280 --max 12 --scale 16,32
spawn run bad-ready "$base/bad.html" --widths 1280,390 --ready "body"
spawn run rules "$base/rules.html" --widths 390
spawn run form "$base/form.html" --widths 390 --steps "$here/fixtures/form.walk.mjs"
spawn run form-good "$base/form.html?good" --widths 390 --steps "$here/fixtures/form.walk.mjs"
spawn run typing "$base/form.html?good" --widths 390 --steps "$here/fixtures/typing.walk.mjs"
spawn run states "$base/states.html" --widths 390 --steps "$here/fixtures/states.walk.mjs"
spawn run states-good "$base/states.html?good" --widths 390 --steps "$here/fixtures/states.walk.mjs"
spawn run states-long "$base/states.html?good&long" --widths 390 --steps "$here/fixtures/states.walk.mjs"
spawn run states-calm "$base/states.html?good&calm" --widths 390 --steps "$here/fixtures/states.walk.mjs"
spawn run states-stray "$base/states.html?good&stray" --widths 390 --steps "$here/fixtures/states.walk.mjs"
spawn run drift "$base/drift.html" --widths 390 --steps "$here/fixtures/drift.walk.mjs"
spawn run drift-grey "$base/drift.html?good&grey" --widths 390 --steps "$here/fixtures/drift.walk.mjs"
spawn run drift-good "$base/drift.html?good" --widths 390 --steps "$here/fixtures/drift.walk.mjs"
spawn run drift-fake "$base/drift.html?good&fake" --widths 390 --steps "$here/fixtures/drift.agent.walk.mjs" --agent-walk
spawn run drift-agent-css "$base/drift.html?good" --widths 390 --steps "$here/fixtures/drift.walk.mjs" --agent-walk
spawn run states-agent "$base/states.html?good" --widths 390 --steps "$here/fixtures/states.walk.mjs" --agent-walk
spawn run drift-scripted "$base/drift.html?good" --widths 390 --steps "$here/fixtures/drift.scripted.walk.mjs"
for how in text eval context; do spawn run "order-$how" "$base/order.html" --widths 390 --steps "$here/fixtures/order.$how.walk.mjs" --agent-walk; done
spawn run order-good "$base/order.html?good" --widths 390 --steps "$here/fixtures/order.role.walk.mjs" --agent-walk
spawn run order-eval-human "$base/order.html?good" --widths 390 --steps "$here/fixtures/order.eval.walk.mjs"
spawn run announce "$base/announce.html" --widths 1280 --steps "$here/fixtures/announce.walk.mjs"
spawn run media "$base/media.html" --widths 1280
spawn run media-good "$base/media.html?good" --widths 1280,390
spawn run onpicture "$base/onpicture.html" --widths 1280
spawn run slowpress "$base/slowpress.html" --widths 1280 --steps "$here/fixtures/slowpress.walk.mjs"
spawn run drawing "$base/drawing.html" --widths 1280
spawn run drawing-ok "$base/drawing.html?ok" --widths 1280
spawn run onpicture-good "$base/onpicture.html?good" --widths 1280
spawn run behind-modal "$base/behind-modal.html" --widths 1280
spawn run behind-modal-closed "$base/behind-modal.html?closed" --widths 1280
spawn run behind-modal-covered "$base/behind-modal.html?closed,covered" --widths 1280
spawn run behind-modal-clear "$base/behind-modal.html?closed,clear" --widths 1280
spawn run sweep "$base/sweep.html" --widths 1280 --sweep
spawn run sweep-ok "$base/sweep.html?ok" --widths 1280 --sweep
spawn run scroll-faults "$base/scroll-faults.html" --widths 1280
spawn run scroll-faults-ok "$base/scroll-faults.html?ok" --widths 1280
spawn run jank "$base/jank.html" --widths 1280 --sweep
spawn run jank-ok "$base/jank.html?ok" --widths 1280 --sweep
spawn run film-pointer "$base/film.html" --widths 1280 --film pointer --shots "$work/film-pointer"
spawn run slow-paint "$base/slow-paint.html" --widths 390 --sweep
spawn run slow-paint-ok "$base/slow-paint.html?ok" --widths 390 --sweep
spawn run phone-nav "$base/phone-nav.html" --widths 1280,390
spawn run phone-nav-ok "$base/phone-nav.html?ok" --widths 390
spawn run phone-nav-tabs "$base/phone-nav.html?tabs" --widths 390
spawn run film "$base/film.html" --widths 1280 --film "text=Open" --shots "$work/film"
spawn run film-none "$base/film.html" --widths 1280 --film "#missing"
spawn run scrolled-pane "$base/scrolled-pane.html" --widths 1280
spawn run reach "$base/reach.html" --widths 1280,390 --summary "$work/reach.md"
spawn run reach-scalable "$base/reach.html?scalable" --widths 390 --summary "$work/reach.md"
run summary-locked "$base/good.html" --widths 1280 --summary "$work/no-such-folder/s.md"
spawn run reach-good "$base/reach.html?good" --widths 1280,390 --axe --summary "$work/reach-good.md"
# A stand-in for axe-core in the folder the run starts from: nothing is installed.
mkdir -p "$work/axe/node_modules/axe-core"
cat >"$work/axe/node_modules/axe-core/axe.min.js" <<'JS'
window.axe = { run: async () => ({ violations: [
  { id: "planted-serious", impact: "serious", help: "A planted serious finding", nodes: [{ target: ["h1"] }] },
  { id: "planted-minor", impact: "minor", help: "A planted minor finding", nodes: [{ target: ["p"] }] },
] }) };
JS
spawn run axe "$base/reach.html?good" --widths 1280 --axe
spawn run generic "$base/generic.html" --widths 1280 --page
spawn run borrowed "$base/borrowed.html" --widths 1280 --before
spawn run good-before "$base/good.html" --widths 1280 --before
spawn run crafted-page "$base/crafted.html" --widths 1280,390 --page
spawn run crafted "$base/crafted.html" --widths 1280
spawn run edge "$base/edge.html" --widths 390
spawn run modal "$base/modal.html" --widths 390 --sample github.com
spawn run modal-good "$base/modal.html?good" --widths 390 --sample github.com
spawn run modal-sheet "$base/modal.html?sheet" --widths 390
spawn run empty "$base/empty.html" --widths 1280
spawn run stepped "$base/stepped.html" --widths 1280
spawn run stepped-steps "$base/stepped.html" --widths 1280 --steps "$here/fixtures/steps.mjs"
spawn run stepped-budget "$base/stepped.html" --widths 1280 --steps "$here/fixtures/steps-budget.mjs"
spawn run stepped-dark "$base/stepped.html" --widths 1280 --dark
spawn run dark-light "$base/dark.html" --widths 1280
spawn run dark-dark "$base/dark.html" --widths 1280 --dark
spawn run stepped-reload "$base/stepped.html" --widths 1280 --steps "$here/fixtures/reload.walk.mjs"
spawn run flags "$base/stepped.html" --widths 1280 --decision --json --wait 0
spawn run label "$base/label.html" --widths 1280 --steps "$here/fixtures/label.walk.mjs"
# The answer the steps name: covered by a stamp the pointer passes through, below the phone's
# first view, then seen.
spawn run answer-covered "$base/answer.html" --widths 390 --steps "$here/fixtures/answer.walk.mjs"
spawn run answer-low "$base/answer.html?low" --widths 390 --steps "$here/fixtures/answer.walk.mjs"
spawn run answer-good "$base/answer.html?good" --widths 1280,390 --steps "$here/fixtures/answer.walk.mjs"
# The result of a press: off above a phone's view after a row far down the list is pressed,
# then kept in view.
spawn run seen-off "$base/seen.html" --widths 390 --steps "$here/fixtures/seen.walk.mjs"
spawn run seen-good "$base/seen.html?good" --widths 1280,390 --steps "$here/fixtures/seen.walk.mjs"
# Refused before a browser starts.
run width-abc "$base/good.html" --widths abc
run unknown-flag "$base/good.html" --step "$here/fixtures/steps.mjs"
for bad in 0 99999 abc; do run "timeout-$bad" "$base/good.html" --timeout "$bad"; done
run shots-locked "$base/good.html" --widths 1280 --shots "$work/locked"
run har-bad "$base/good.html" --widths 1280 --har "$work/bad.har"
run help --help
wait
# The time from a press to the first change is judged against 400 ms, so it runs alone.
run good "$base/good.html" --press "button.primary" --scale 16,32
chmod 755 "$work/locked"

# ---- what each run must show ---------------------------------------------------------------

# The matcher itself: a count of 10 must not pass for 0.
out="$log"
echo "10 failing check(s), 0 warning(s)" >"$out"
if has "0 failing check(s), 0 warning(s)"; then echo "selftest: 0 failing matched inside 10 failing"; status=1; fi

use bad
[ "$code" -eq 1 ] || { echo "bad.html did not exit 1"; status=1; }
count=0
for want in \
  "page has no lang" "page has no title" "no viewport meta" "page scrolls sideways" \
  "content above the top cannot be reached" "target under 24x24 px" "control has no accessible name" \
  "two hit areas overlap" "text contrast under WCAG AA" "image has no alt attribute" \
  "keyboard focus is not visible" "still moving under reduced motion" \
  "more than one loud button" "transition on all properties" "transition longer than 500 ms" \
  "ease-in on an interface transition" "animates from scale(0)" "enters or leaves through scale(0)" \
  "no prefers-reduced-motion rule" "no :active style" "text under 12 px" "layout shift over 0." \
  "FAIL text is cut off part way by its box" "text sits on other text" "WARN distinct type sizes on the page" "image without reserved size" \
  "- .tiny" "- .cta (800 ms)" "- p.clip" "span.over \"Text laid over\" and span.under"; do
  expect bad.html "$want"; count=$((count + 1))
done

use bad-scale
expect "bad.html --scale" "type size off the project's scale"
expect "bad.html --scale" "- 10px on small"
refuse "bad.html --scale" "- 16px on"

use width-abc
[ "$code" -eq 2 ] || { echo "a width that is not a number was accepted"; status=1; }
use unknown-flag
[ "$code" -eq 2 ] || { echo "an unknown flag was accepted"; status=1; }

use empty
expect empty.html "FAIL nothing rendered to measure"

use stepped
expect "stepped.html as loaded" "0 failing check(s), 0 warning(s)"
use stepped-steps
expect "stepped.html --steps" "== 1280 px · result shown =="
expect "stepped.html --steps" "p#result \"This result is too faint to read\" is"
expect "stepped.html --steps" "1 failing check(s)"
expect "stepped.html --steps" "INFO the walk to this state: 1 press,"
use stepped
expect "stepped.html unwalked" "Only the page as loaded was measured. 1 button(s)"
use stepped-budget
expect "stepped.html budget" "FAIL the walk to this state is over budget"
use stepped-dark
expect "stepped.html --dark" "0 failing check(s)"
# --dark measures the dark theme: a page that fails only there is clean without the flag.
use dark-light
expect "dark.html" "0 failing check(s)"
use dark-dark
expect "dark.html --dark" "FAIL text contrast under WCAG AA"
expect "dark.html --dark" "p#note"
use label
expect "label.html" "INFO the walk to this state: 1 press,"
use answer-covered
expect "answer.html" "FAIL the answer is covered by another element"
expect "answer.html" "p#zone \"Harbour North\" under span \"COVERED\""
refuse "answer.html" "the answer is outside the first view"
use answer-low
expect "answer.html?low" "FAIL the answer is outside the first view"
refuse "answer.html?low" "the answer is covered"
use answer-good
expect "answer.html?good" "0 failing check(s), 0 warning(s)"
refuse "answer.html?good" "FAIL the answer"
use seen-off
expect "seen.html" "FAIL the result of the press is outside the view"
expect "seen.html" "the view shows 0–844 px"
refuse "seen.html" "the result of the press is covered"
use seen-good
expect "seen.html?good" "0 failing check(s), 0 warning(s)"
refuse "seen.html?good" "FAIL the result"
# --json prints the report as JSON, --decision tightens the word budget, --wait sets the settle.
use flags
node -e 'const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); process.exit(r.fail === 0 && r.widths.length === 1 ? 0 : 1)' "$out" ||
  { echo "--json: the report is not JSON with no failures"; status=1; }
expect "--decision" "words of prose above the fold (budget 150)"
[ "$code" -eq 0 ] || { echo "--wait 0: a clean page settled for no time did not exit 0"; status=1; }

# A slow page: waited out when it answers in time, failed when it never does, and never
# passed half-loaded. A meter with a value is not loading.
use slow
expect "slow.html waited out" "0 failing check(s), 0 warning(s)"
use slow-never
expect "slow.html never answers" "FAIL still loading after"
grep -q '"midLoad": true' "$work/midload/shots.json" || { echo "slow.html never answers: its picture was not marked mid-load"; status=1; }
# A live indicator that never clears: failed once, then not waited on at every state.
use slow-live
[ "$(grep -c "^FAIL still loading after" "$out")" -eq 1 ] || { echo "slow.html?live: a sign that never clears was not failed exactly once"; status=1; }
expect "slow.html?live" "WARN a loading sign that never cleared at an earlier state is still on screen"
use slow-likely
expect "slow.html?likely" "WARN looks like loading by its class name"
expect "slow.html?likely" "0 failing check(s)"
use stuck-french
expect "slow.html stuck in French" "FAIL still loading after"
use stuck-own
expect "slow.html a project's word, no --config" "0 failing check(s)"
use stuck-config
expect "slow.html a project's word, --config" "FAIL still loading after"
use config-looser
[ "$code" -eq 2 ] || { echo "--config: a standard's limit made looser was accepted"; status=1; }
expect "--config looser" "pressMs can be made stricter than 400, not looser"
use config-absent
[ "$code" -eq 2 ] || { echo "--config: a file that is not there was accepted"; status=1; }
use slow-unready
[ "$code" -eq 1 ] || { echo "slow.html: a page that was never ready did not exit 1"; status=1; }
expect "slow.html --ready absent" "FAIL the page was not ready, so nothing at this width was measured"
[ -e "$work/unready.json" ] && { echo "slow.html: an inventory was written from a page that was never ready"; status=1; }
use slow-ready
expect "slow.html --ready" "0 failing check(s), 0 warning(s)"
refuse "slow.html --ready" "changed by whoever measured it"
for shot in 1280-as-loaded.png 390-as-loaded.png shots.json; do
  [ -s "$work/shots/$shot" ] || { echo "slow.html --shots: $shot was not written"; status=1; }
done
grep -q '"midLoad": true' "$work/shots/shots.json" && { echo "slow.html --shots: a picture was taken mid-load"; status=1; }
node -e 'const f = require(process.argv[1]).widths["1280"]["as loaded"].figures; process.exit(f.includes("11,154") && !f.some((x) => x.startsWith("11,154 ")) ? 0 : 1)' "$work/before.json" ||
  { echo "slow.html --inventory: the count 11,154 was not recorded alone (a word after a figure taken as its unit)"; status=1; }
use slow-declared
expect "slow.html declared loading" "INFO a loading state, as declared"
expect "slow.html declared loading" "0 failing check(s)"
for shot in 1280-answer-shown.png 1280-answer-shown-2.png; do
  [ -s "$work/twice/$shot" ] || { echo "two states with one file name: $shot was not written"; status=1; }
done
# The same page again: nothing went missing. The "redesign": what went missing is named,
# and what only moved, was restyled or merged into a longer label is not.
use compare-same
expect "slow.html --compare same" "INFO against the earlier inventory: nothing went missing"
expect "slow.html --compare same" "0 failing check(s), 0 warning(s)"
use compare-after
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
use effect-dither
expect "dither.html effect-check" "effect-check: dithering on #hero: yes"
[ "$code" = 0 ] || { echo "dither.html effect-check exited $code"; status=1; }
use effect-smooth
expect "dither.html?smooth effect-check" "not there"
[ "$code" = 1 ] || { echo "dither.html?smooth effect-check exited $code"; status=1; }
use effect-grain
expect "dither.html?grain effect-check" "grain or noise, not inks repeated"
use effect-text
expect "dither.html?text effect-check" "anti-aliased text or a photograph"
use effect-stripes
expect "dither.html?stripes effect-check" "its pattern runs one way"
use effect-cell
expect "dither.html?cell=4 effect-check" "effect-check: dithering on #hero: yes"
use stage
refuse "stage.html" "a pinned scroll stage stopped moving"
use stage-stall
expect "stage.html?stall" "WARN a pinned scroll stage stopped moving before its end"
use rel-moved
refuse "relations.html?moved --compare" "FAIL"
refuse "relations.html?moved --compare" "controls usable before and disabled now"
use rel-swap
expect "relations.html?swap --compare" "FAIL figures beside a different label since the earlier inventory"
expect "relations.html?swap --compare" "- recorded run / time: was 2.02, now 4.48"
expect "relations.html?swap --compare" "- first divergence: was 12.4, now 150.5"
expect "relations.html?swap --compare" "WARN controls usable before and disabled now"
expect "relations.html?swap --compare" "- Replay"
expect "relations.html?swap --compare" "WARN controls hidden since the earlier inventory"
expect "relations.html?swap --compare" "- Reset"
use rel-walk
refuse "relations.html walk" "FAIL"
refuse "relations.html walk" "asserts no outcome"
use rel-wrong
expect "relations.html?wrong walk" "FAIL a moment shows other values than the product's data"
expect "relations.html?wrong walk" "expected 4.48 s; shows \"Replay stood at 2.02 s\""
use rel-disabled
expect "relations.html?swap walk" "FAIL the steps pressed a control that is disabled"
expect "relations.html?swap walk" "FAIL a moment shows other values than the product's data"
# Recording what a state says must not change the page: the next state would show it.
use after-inventory
expect "slow.html?after --inventory" "0 failing check(s), 0 warning(s)"
use compare-empty
expect "slow.html --compare empty" "FAIL the earlier inventory is empty, so nothing was compared"
use compare-absent
[ "$code" -eq 2 ] || { echo "a missing --compare file was not an error"; status=1; }
for bad in 0 99999 abc; do
  use "timeout-$bad"
  [ "$code" -eq 2 ] || { echo "--timeout $bad was accepted"; status=1; }
done
use shots-locked
# Root writes anywhere, so a locked folder proves nothing there.
if [ "$(id -u)" -ne 0 ]; then
  [ "$code" -eq 2 ] || { echo "an unwritable --shots folder was not an error"; status=1; }
  expect "--shots unwritable" "cannot be written to"
fi
use har-bad
[ "$code" -eq 2 ] || { echo "a --har file that is not a recording was not an error"; status=1; }
expect "--har bad" "is not a HAR recording"

# A slow page (--ready) still gets its reduced-motion check, once.
use bad-ready
expect "bad.html --ready" "still moving under reduced motion"

# Presses are counted across two loads of the page.
use stepped-reload
expect "stepped.html across a reload" "FAIL the walk to this state is over budget"
expect "stepped.html across a reload" "2 presses"

# A recorded answer: without it the page never answers and the failed request says why;
# with it the page is measured.
use har-unrecorded
expect "har.html unrecorded" "FAIL the page was not ready"
expect "har.html unrecorded" "scenario.json (404)"
use har
expect "har.html --har" "0 failing check(s)"

use help
[ "$code" -eq 0 ] || { echo "--help did not exit 0"; status=1; }
expect "--help" "usage: node measure.mjs"

# The look: the template tells fire on a generic public page; a page that chose its face,
# its scale and its one accent raises nothing with --page, and only its scale and its slow
# entrance without it.
use generic
expect "generic.html --page" "typeface named but not served by the page"
expect "generic.html --page" "- Display Nowhere on h1"
expect "generic.html --page" "public page set in a system face"
expect "generic.html --page" "the generated gradient: violet into blue or pink (2)"
expect "generic.html --page" "controls in more than two accent hues"
expect "generic.html --page" "WARN color-scheme not set"
refuse "generic.html --page" "WARN transition longer than 500 ms"
# Borrowed parts are read only for a baseline.
# Restraint: each mark no one needs is raised on its own mode and on no other; the held
# loading state and the plain page raise none.
restraint_all="a dialog open over a dialog|an empty state flashed|the same badge on most rows|a sparkle icon|a decorative character|numbering padded with a zero|words joined by a separator|small spaced capitals|help text that says its label again|every field carries help text|text cut while there is room|a coloured side border|a bordered box inside two more"
restraint_only() { # <mode> <expected lines, |-separated, or none>
  use "restraint-$1"
  local IFS='|'
  for line in $restraint_all; do
    case "|$2|" in
      *"|$line|"*) expect "restraint.html?$1" "$line" ;;
      *) refuse "restraint.html?$1" "$line" ;;
    esac
  done
}
restraint_only clean none
restraint_only held none
restraint_only dialogs "a dialog open over a dialog"
restraint_only flash "an empty state flashed"
restraint_only badges "the same badge on most rows"
restraint_only sparkle "a sparkle icon"
restraint_only typed "a decorative character|numbering padded with a zero|words joined by a separator|small spaced capitals"
restraint_only help "help text that says its label again|every field carries help text"
restraint_only cut "text cut while there is room"
restraint_only stripe "a coloured side border"
restraint_only boxes "a bordered box inside two more"
for q in clean held; do use "restraint-$q"; [ "$code" -eq 0 ] || { echo "restraint.html?$q: a restrained page exits 0, not $code"; status=1; }; done
for q in dialogs flash; do use "restraint-$q"; [ "$code" -ne 0 ] || { echo "restraint.html?$q: must fail"; status=1; }; done
for q in badges sparkle typed help cut stripe boxes; do use "restraint-$q"; refuse "restraint.html?$q" "FAIL"; done
refuse "generic.html --page" "borrowed:"
use borrowed
[ "$code" -eq 0 ] || { echo "borrowed.html --before: a baseline exits 0, not $code"; status=1; }
expect "borrowed.html --before" "emoji standing in for icons (2)"
expect "borrowed.html --before" "a stock icon set (1): Lucide, 1 icon(s)"
expect "borrowed.html --before" "the first screen's only picture is a gradient"
expect "borrowed.html --before" "gradient text (1)"
expect "borrowed.html --before" "cards that differ only in their words (1): 3 × div.card"
expect "borrowed.html --before" "words any product could say (2)"
expect "borrowed.html --before" "- 3 icon(s): the objects of this product's day"
[ -f "$work/borrowed/.pomeranian/before/sheet.md" ] && [ -f "$work/borrowed/.pomeranian/before/inventory.json" ] || { echo "borrowed.html --before: the sheet or the inventory was not kept"; status=1; }
# The same reading after the work is compared with the baseline, and the proof is written.
(cd "$work/borrowed" && node "$here/measure.mjs" "$base/good.html" --widths 1280 --after >"$outs/after.out" 2>&1)
out="$outs/after.out"
expect "good.html --after" "borrowed parts 8 → 0"
expect "good.html --after" "The proof, to open or share: .pomeranian/after/proof.html"
[ -s "$work/borrowed/.pomeranian/after/proof.html" ] || { echo "--after: proof.html was not written"; status=1; }
use good-before
expect "good.html --before" "nothing borrowed was found"
use crafted-page
expect "crafted.html --page" "0 failing check(s), 0 warning(s)"
expect "crafted.html --page" "typefaces in use: Fixture Face, ui-monospace"
use crafted
expect "crafted.html" "WARN distinct type sizes on the page"
expect "crafted.html" "WARN transition longer than 500 ms"
refuse "crafted.html" "system face"

# Past the edge on a page that clips its overflow, and inside a strip that scrolls without
# showing it, and past the left edge from a right-to-left block; a strip with a name
# scrolls on purpose.
use edge
expect edge.html "FAIL text or a control runs past the edge of the screen"
# The offset depends on the machine's fonts: match the element and the message, not the pixels.
expect edge.html "- pre.rtl \"npm install"
expect edge.html "px, left of the screen"
expect edge.html "- pre \"npm install"
expect edge.html "FAIL text wider than a box that scrolls without showing it"
expect edge.html "- span.hid"
refuse edge.html "span.kept"
refuse edge.html "page scrolls sideways"

# The interface rules: each line of rules.html breaks one.
use rules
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
use form
for want in "FAIL focus fell to the page after a press removed or disabled its control" "- button#dismiss \"Dismiss tip\"" \
  "focus is on the first invalid field after the submit: focus is on button#send" \
  "form: every control in the first view serves a job: serves none: \"Dismiss tip\"" "amount \"7,40\" reads as meant: read as 740" "amount \"12..34\" reads as meant: read as 12;" \
  "amount \"99999999\" reads as meant: read as 9999999" "amount \"€ 180 EUR\" reads as meant: read as empty" \
  "FAIL a press changed the screen and nothing was announced" "- button#add \"Add\", then \"Hello, " \
  "== 390 px · name unbroken 40 at 320 px ==" "- span#who \"Wolfeschlegelsteinhausenbergerdo\" to "; do
  expect form.html "$want"; count=$((count + 1))
done
refuse form.html "amount \"1,250.50\" reads as meant"
# A modal left with focus behind it, and a sample's links to invented addresses; ?good fixes both.
use modal
expect modal.html "focus is outside the open modal"
expect modal.html "web-feat-checkout.invented-preview.dev"
expect modal.html "mailto:team@invented-preview.dev"
refuse modal.html "github.com\""
use modal-good
expect "modal.html?good" "0 failing check(s)"
refuse "modal.html?good" "outside the open modal"
use modal-sheet
expect "modal.html?sheet" "behind the open dialog"
count=$((count + 5))
use form-good
expect "form.html?good" "0 failing check(s), 0 warning(s)"
# The failure states a steps file never reaches, forced on the data requests: an empty answer
# that leaves nothing, a server error and a lost connection shown in the machine's words, a
# late answer that collapses the list. Put right, nothing is raised, and the failures forced
# on purpose are not reported as the page's own.
use states
for want in "orders: empty keeps its place: 0 of" "orders: empty says what happened in words: no new words in the region" \
  "orders: empty offers a next step: no control in the region" "orders: server error says what happened in words: shows \"status 500\"" \
  "orders: server error is said aloud: no status or alert region holds the words" "orders: slow keeps its place while waiting: 0 of" \
  "orders: offline says what happened in words: shows \"Failed to fetch\"" "orders: offline offers a next step: no control in the region"; do
  expect states.html "$want"; count=$((count + 1))
done
refuse states.html "failed requests"
refuse states.html "console errors"
use states-good
expect "states.html?good" "0 failing check(s), 0 warning(s)"
# A long list that becomes a short message keeps its place; an empty state that is good news
# needs no action when the walk says so; a real figure of 500 is not the machine talking; an
# error that has nothing to do with the forced requests is still the page's.
use states-long
expect "states.html?good&long" "0 failing check(s), 0 warning(s)"
use states-calm
expect "states.html?good&calm" "0 failing check(s), 0 warning(s)"
use states-stray
expect "states.html?good&stray" "FAIL console errors"
expect "states.html?good&stray" "- the weather widget could not start"
refuse "states.html?good&stray" "orders.json"
count=$((count + 1))
# One action, one look: a Save filled on one screen and outlined on the next is drift; a tab
# that changes look when selected is its state. Kept to one look, nothing is raised.
use drift
expect drift.html "WARN one action looks two ways across the walk (one action, one look)"
expect drift.html "filled, coloured → no fill, no border → a border, rounded corners → square corners (\"as loaded\" → \"billing\")"
refuse drift.html "\"profile\":"
# The main action turned grey on the second screen: the same kind of button, but quiet.
use drift-grey
expect "drift.html?good&grey" "\"save\": filled, coloured → filled, neutral (\"as loaded\" → \"billing\")"
use drift-good
expect "drift.html?good" "0 failing check(s), 0 warning(s)"
count=$((count + 1))
# A field that asks for typing and cannot take it; a walk by role and name passes, a walk by
# CSS stops under --agent-walk; a state reached by a fired event is named with its line.
use drift-fake
expect "drift.html?good&fake" "WARN a field invites typing and cannot be typed in"
expect "drift.html?good&fake" "0 failing check(s)"
use drift-agent-css
expect "--agent-walk with a CSS selector" "page.click is not a way an agent finds a control"
# A shared fragment reads the page underneath, so it runs under --agent-walk.
use states-agent
refuse "states.walk.mjs under --agent-walk" "--agent-walk:"
refuse "states.walk.mjs under --agent-walk" "the steps file stopped"
expect "states.walk.mjs under --agent-walk" "0 failing check(s)"
use drift-scripted
expect drift.scripted.walk.mjs "WARN the walk reached this state by a click no person made (a script's)"
# --agent-walk is judged by what the page saw, whatever code the steps used: a press on a
# div with no role fails, found by its text or through the page underneath; a click by
# script fails; a real button found by role and name passes. Outside --agent-walk a click
# by script is a warning.
use order-good
expect "order.html?good, by role" "0 failing check(s), 0 warning(s)"
for how in text context; do
  use "order-$how"
  expect "order.html, by $how" "FAIL a press landed on something with no role or no name, which an agent cannot find"
done
use order-eval
expect "order.html, by script" "FAIL the walk reached this state by a click no person made (a script's)"
use order-eval-human
expect "order.html?good, by script" "WARN the walk reached this state by a click no person made (a script's)"
expect "order.html?good, by script" "0 failing check(s)"
count=$((count + 1))
# New words after a press are fine when focus moves to them, the button says its own
# change, a status already there changes or an alert is shown; a label, a removed chip and
# a ticking clock are not new words. The silent ones fail: at once, after the loading
# state, gone before the check, behind a cleared status, before moving on, and on Enter.
# Zoom left to the person, focus never under a bar that stays put, and the two outputs a
# build asks for: a summary, and axe when the project has it.
# A film used as the picture: muted and inline, a poster, at rest under reduced motion, and
# not loaded three screens before it is seen. Put right, nothing is raised.
use media
expect media.html "FAIL a video that plays on its own is not muted and inline"
expect media.html "- video#loud \"Film loud\""
expect media.html "FAIL a video used as the picture has no poster"
expect media.html "- video#bare \"Film bare\""
expect media.html "- video#bare: a video plays on its own"
expect media.html "WARN a video far below the first screen loads with the page"
refuse media.html "- video#far \"Film far\" has no poster"
use media-good
expect "media.html?good" "0 failing check(s)"
refuse "media.html?good" "a video"

# Behind an open modal the page is inert: its caption and its loud button are not judged.
use behind-modal
refuse behind-modal.html "p#caption"
refuse behind-modal.html "more than one loud button"
use behind-modal-closed
expect behind-modal.html?closed "- p#caption"
expect behind-modal.html?closed "more than one loud button"

use behind-modal-covered
refuse "behind-modal.html?closed,covered" "p#caption"
use behind-modal-clear
expect "behind-modal.html?closed,clear" "- p#caption"

# Scrolled top to end: a picture over the words and pale words on a pale canvas, found
# only further down; set clear, nothing is raised.
use sweep
expect sweep.html "FAIL a picture is painted over text while scrolling"
expect sweep.html "- p \"These words sit under a picture"
expect sweep.html "FAIL text over a moving picture under WCAG AA while scrolling"
expect sweep.html "- p \"Pale words over a pale moving sky.\""
# With no flag at all, a page that scrolls is swept: a drawn scene that lets the pointer
# through still covers the heading, the page's words run through a clear bar's own, and a
# band of bare ground fills the screen. Set right, none is raised.
use scroll-faults
expect scroll-faults.html "FAIL a picture is painted over text while scrolling"
expect scroll-faults.html "- h2 \"Ask us for a price today\" under a picture (canvas)"
expect scroll-faults.html "FAIL text scrolls through the words of a bar that stays put"
expect scroll-faults.html "through \"Northwind Freight\""
expect scroll-faults.html "WARN an empty band fills most of a screen while scrolling"
use scroll-faults-ok
refuse "scroll-faults.html?ok" "painted over text while scrolling"
refuse "scroll-faults.html?ok" "a bar that stays put"
refuse "scroll-faults.html?ok" "an empty band"
use jank
expect jank.html "WARN frames dropped while scrolling"
expect jank.html "WARN frames dropped while the pointer moves"
use jank-ok
refuse "jank.html?ok" "frames dropped"
expect "jank.html?ok" "frames while scrolling"
use film-pointer
# Nothing on this page answers the pointer: a film of one picture repeated is no proof of motion.
expect "film.html pointer" "FAIL film: every frame is the same, so nothing moved"
use sweep-ok
refuse "sweep.html?ok" "painted over text while scrolling"
refuse "sweep.html?ok" "under WCAG AA while scrolling"
use slow-paint
expect slow-paint.html "FAIL the largest paint landed late (over 4 s) on a slow phone"
use slow-paint-ok
refuse "slow-paint.html?ok" "the largest paint landed"
use phone-nav
expect phone-nav.html "FAIL the navigation is gone on the phone, with no menu to open it"
use phone-nav-ok
refuse "phone-nav.html?ok" "the navigation is gone"
use phone-nav-tabs
refuse "phone-nav.html?tabs" "the navigation is gone"
use film
expect film.html "film-1280.png: 15 frames over 1167 ms"
# The movement itself was painted, not only the still before it.
grep -qE "film-1280.png: .*, ([2-9]|[1-9][0-9]+) painted" "$out" || { echo "film: the movement was not painted"; status=1; }
[ -s "$work/film/film-1280.png" ] || { echo "film: no contact sheet was written"; status=1; }
use film-none
expect "film.html #missing" "FAIL film: nothing to set moving"

# A pane scrolled to its latest line still reaches its first: nothing is lost above the top.
use scrolled-pane
refuse scrolled-pane.html "content above the top cannot be reached"

# Spaces typed into a text field are letters, not presses.
use typing
expect "form.html typing" "the walk to this state: 1 press"
refuse "form.html typing" "over budget"

# Text on a picture is judged against the pixels behind it, not the page's colour.
# Every press of the walk is timed: one answered after 900 ms is warned, one answered at once is not.
use slowpress
expect slowpress.html "WARN a press took over 400 ms to its first change (Doherty"
expect slowpress.html "- button#send"
refuse slowpress.html "- button#save"
# A named drawing too pale to make out fails; the same in ink, an icon and a decoration do not.
use drawing
expect drawing.html "FAIL a drawing too faint to read"
expect drawing.html "- svg#faint"
refuse drawing.html "- svg#clear"
refuse drawing.html "A small mark"
use drawing-ok
refuse "drawing.html?ok" "a drawing too faint to read"
use onpicture
expect onpicture.html "FAIL text on a picture under WCAG AA (read from the pixels behind it)"
expect onpicture.html "- p#on-photo"
expect onpicture.html "- p#on-canvas"
expect onpicture.html "- p#on-fog"
refuse onpicture.html "- p#on-stars"
expect onpicture.html "INFO text on a picture, read from its pixels: 4"
refuse onpicture.html "check contrast by eye"
use onpicture-good
expect "onpicture.html?good" "0 failing check(s)"
expect "onpicture.html?good" "INFO text on a picture, read from its pixels: 4"
use reach
expect reach.html "FAIL the viewport meta blocks zoom"
expect reach.html "FAIL keyboard focus lands under a bar that stays put"
expect reach.html "- a#covered \"Under the bar\" is under"
refuse reach.html "a#partly"
refuse reach.html "button#inbar"
refuse reach.html "a#clear"
use reach-scalable
expect "reach.html?scalable" "- width=device-width, initial-scale=1, user-scalable=no"
use summary-locked
[ "$code" -eq 2 ] || { echo "--summary to a folder that does not exist was accepted"; status=1; }
expect "--summary locked" "cannot be written to"
# Both runs wrote to one file: the second is added, not written over the first.
out="$work/reach.md"
[ "$(grep -c '^### Pomeranian measure' "$out")" -eq 2 ] || { echo "--summary did not append"; status=1; }
expect "reach.html --summary" "**3 failing check(s)"
expect "reach.html --summary" "| 390 | as loaded | the viewport meta blocks zoom"
use reach-good
expect "reach.html?good" "0 failing check(s)"
refuse "reach.html?good --axe, read from the skill's own copy" "axe was asked for and not run"
out="$work/reach-good.md"
expect "reach.html?good --summary" "No measurable law is broken at 1280 and 390 px."
use axe
expect "--axe" "FAIL axe: A planted serious finding (planted-serious)"
expect "--axe" "WARN axe: A planted minor finding (planted-minor)"
[ "$code" -eq 1 ] || { echo "--axe: a serious finding did not exit 1"; status=1; }

use announce
for id in silent dressed late clears toast then go; do expect announce.html "- button#$id \""; done
for id in moves expands says warns copy remove like; do refuse announce.html "- button#$id \""; done
refuse announce.html "console error"

use recheck-first
[ "$code" -eq 1 ] || { echo "recheck.html: the first run did not fail (exit $code)"; status=1; }
expect "recheck.html, no run before" "no earlier run of this page measured this way, so this is a full run"
expect "recheck.html, no run before" "(2 states at 1280, 390 px)"
use recheck
expect "recheck.html --recheck" "(1 states at 390 px; 1280 px passed last time and was not run)"
expect "recheck.html --recheck" "is 1.67:1, needs 4.5:1 [390 px: \"as loaded\"]"
use first-again
[ "$code" -eq 1 ] || { echo "recheck.html: the run after a failing one did not fail (exit $code)"; status=1; }
expect "recheck.html, run again" "(1 states at 390 px; 1280 px passed last time and was not run)"
use fixed-passes
[ "$code" -eq 0 ] || { echo "good.html after a failing run: exit $code"; status=1; }
expect "good.html after a failing run" "What failed in the run before now passes. The full measure follows."
expect "good.html after a failing run" "0 failing check(s)"
refuse "good.html after a failing run" "passed last time and was not run"
grep -q '"recheck": true' "$outs/recheck-record.json" || { echo "recheck: the record does not say it was one"; status=1; }

use history-narrow
[ "$code" -le 1 ] || { echo "steps history: the narrow run did not measure (exit $code)"; status=1; }
expect "steps history, narrow after wide" "== 320 px"
refuse "steps history, narrow after wide" "steps an earlier run had are gone"
[ -s "$outs/history-written.json" ] || { echo "steps history: not written under the folder measure ran from"; status=1; }
use history-dropped
expect "steps history, assertion dropped" "WARN steps an earlier run had are gone (steps files are cumulative)"
expect "steps history, assertion dropped" "- assert \"title shown\""
use history-corrupt
[ "$code" -eq 2 ] && { echo "steps history: a corrupt file stopped the run"; status=1; }
expect "steps history, corrupt" "WARN the steps history could not be read, so it was started afresh"

# The repository's shape: a clean tree passes; each planted fault is named.
out="$log"
node "$here/structure.mjs" >"$out" 2>&1 || { echo "structure: the repository has findings:"; grep "^FAIL" "$out"; status=1; }
# The planted copy needs the whole repository (the agents and the review skill beside this one).
if [ -f "$here/../../../.claude-plugin/plugin.json" ]; then
copy="$work/repo"; mkdir -p "$copy/skills"
cp -r "$here/../../../agents" "$copy/"; cp -r "$here/../../pomeranian-review" "$copy/skills/"
mkdir -p "$copy/skills/pomeranian/scripts"; (cd "$here/.." && cp -r SKILL.md references assets optional "$copy/skills/pomeranian/")
cp -r "$here/." "$copy/skills/pomeranian/scripts/"
node "$here/structure.mjs" "$copy" >"$out" 2>&1 || { echo "structure: the copy has findings before any is planted:"; grep "^FAIL" "$out"; status=1; }
r="$copy/skills/pomeranian/references"
echo "See \`references/gone.md\` and \`screens.md\` section 40." >> "$r/web-pages.md"
echo "This sentence is planted twice so the one home per rule check has something to find here." | tee -a "$r/look.md" >> "$r/delight.md"
echo "Ship the smallest step first. [Jane Doe]" >> "$r/screens.md"
echo "See \`run.md\` for the stages." >> "$r/customer.md"
# Naming another tool does not excuse a missing file, an unknown file's section is flagged,
# and the review skill's own references are read too.
echo "Taste reads \`references/missing.md\` and \`tool.md\` section 7." >> "$r/look.md"
echo "See \`references/absent.md\`. [John Roe]" >> "$copy/skills/pomeranian-review/references/full-pass.md"
echo "See \`my-project/references/elsewhere.md\`." >> "$r/customer.md"
yes "word" | head -1300 | tr '\n' ' ' >> "$copy/skills/pomeranian-review/SKILL.md"
# A description a strict YAML reader stops inside, and an agent with no description at all.
node -e 'const fs = require("fs"); const [judge, builder] = process.argv.slice(1);
  fs.writeFileSync(judge, fs.readFileSync(judge, "utf8").replace(/^description: .*$/m, "description: Reviews a screen: every state, at two widths."));
  fs.writeFileSync(builder, fs.readFileSync(builder, "utf8").replace(/^description: .*\n/m, ""));' "$copy/agents/pomeranian-judge.md" "$copy/agents/pomeranian-lead-taste.md"
if node "$here/structure.mjs" "$copy" >"$out" 2>&1; then echo "structure: planted faults passed"; status=1; fi
expect structure "names references/gone.md, which does not exist"
expect structure "cites screens.md section 40, which it does not have"
expect structure "this sentence is planted twice"
expect structure "skills/pomeranian-review/SKILL.md body is"
expect structure "it is frozen under 25,000, so cut a rule for each one added"
expect structure "cites a person, [Jane Doe]"
expect structure 'agents/pomeranian-judge.md frontmatter "description" needs quotes'
expect structure "agents/pomeranian-lead-taste.md frontmatter has no description"
expect structure "names run.md bare"
expect structure "names references/missing.md, which does not exist"
expect structure "cites a section of tool.md"
expect structure "full-pass.md names references/absent.md, which does not exist"
expect structure "full-pass.md cites a person, [John Roe]"
expect structure "names references/elsewhere.md, which does not exist"
else
  echo "selftest: this skill is installed on its own, so the repository-wide structure faults were not planted"
fi

# The review card: refused shapes, then a card that is not done until every step ran.
trace() { node "$here/trace.mjs" "$@" >"$out" 2>&1; }
for bad in "nonsense {}" 'review_step {"status":"timeout"}' 'review_step {"step":"shine","tool":"x","findings":0,"fixed":0}' 'review_step {"step":"scan","findings":0,"fixed":0}' 'review_step {"step":"scan","tool":"x","findings":1,"fixed":2}' 'review_step {"step":"scan","tool":"x","findings":2,"fixed":1}' 'review_step {"step":"scan","tool":"x","skipped":" "}'; do
  trace add "$work" rv ${bad%% *} "${bad#* }"
  [ "$?" -eq 2 ] || { echo "trace: \"$bad\" was not refused with exit 2"; status=1; }
done
trace add "$work" ../rv review_step '{}'
[ "$?" -eq 2 ] || { echo "trace: a run id with a path was not refused"; status=1; }
trace add "$work" rv review_step '{"step":"scan","tool":"detect","findings":2,"fixed":2}'
trace add "$work" rv review_step '{"step":"layout","tool":"layout","findings":3,"fixed":2,"left":["title edge"]}'
trace add "$work" rv review_step '{"step":"type","tool":"typeset","skipped":"not installed"}'
[ "$(wc -l < "$work/.pomeranian/runs/rv.jsonl")" -eq 3 ] || { echo "trace: not one line per step"; status=1; }
if trace card "$work" rv; then echo "trace card: an unfinished review exited 0"; status=1; fi
expect "trace card" "~ layout (layout): 3 found, 2 fixed; left to the owner: title edge"
expect "trace card" "? type (typeset): skipped, not installed"
expect "trace card" "review not done: 4 required step(s) never ran or did not complete"
for step in critique polish finish verdict; do trace add "$work" rv review_step "{\"step\":\"$step\",\"tool\":\"t\",\"findings\":0,\"fixed\":0}"; done
trace add "$work" rc review_step '{"step":"scan","tool":"detect","findings":0,"fixed":0}'
trace add "$work" rc review_step '{"step":"finish","tool":"checklist","findings":1,"fixed":1}'
if trace card "$work" rc component; then echo "trace card: a component review without its verdict exited 0"; status=1; fi
expect "trace card" "review not done: 1 required step(s) never ran or did not complete"
refuse "trace card" "layout"
trace add "$work" rc review_step '{"step":"verdict","tool":"reviewer","findings":0,"fixed":0}'
trace card "$work" rc component || { echo "trace card: a finished component review did not exit 0"; status=1; }
trace card "$work" rc page
[ "$?" -eq 2 ] || { echo "trace card: an unknown scope was not refused"; status=1; }
trace card "$work" rv || { echo "trace card: a finished review did not exit 0"; status=1; }
expect "trace card" "review done, 1 step(s) skipped"
refuse "trace card" "motion"
# A step that failed is never a pass, and a waiver is shown even when the counts match.
trace add "$work" rf review_step '{"status":"failed","step":"scan","tool":"detect","findings":0,"fixed":0}'
trace add "$work" rf review_step '{"step":"finish","tool":"checklist","findings":2,"fixed":2,"left":["kept: the wide table"]}'
trace add "$work" rf review_step '{"step":"verdict","tool":"reviewer","findings":0,"fixed":0}'
if trace card "$work" rf component; then echo "trace card: a failed step passed the review"; status=1; fi
expect "trace card" "✗ scan (detect): failed, not completed"
expect "trace card" "~ finish (checklist): 2 found, 2 fixed; left to the owner: kept: the wide table"
# A review whose verdict was skipped is not done, and left is a list.
for step in scan finish verdict; do trace add "$work" rs review_step "{\"step\":\"$step\",\"tool\":\"t\",\"skipped\":\"not installed\"}"; done
if trace card "$work" rs component; then echo "trace card: a review with every step skipped passed"; status=1; fi
expect "trace card" "✗ verdict (t): skipped, not installed; a review needs its verdict"
trace add "$work" rs review_step '{"step":"scan","tool":"t","findings":1,"fixed":1,"left":"x"}'
[ "$?" -eq 2 ] || { echo "trace: a left that is not a list was not refused"; status=1; }
# One address, and flags with two dashes: anything else is refused, never ignored.
for bad in "-steps walk.mjs" "extra-word"; do
  node "$here/measure.mjs" "$base/good.html" $bad >"$out" 2>&1
  [ "$?" -eq 2 ] || { echo "measure: \"$bad\" was not refused with exit 2"; status=1; }
done
echo null >"$work/null.json"
check_null() { if node "$here/$1" "${@:2}" >"$out" 2>&1 || grep -q "TypeError" "$out"; then echo "$1: a file holding null was not refused cleanly"; status=1; fi; }
check_null result-check.mjs "$work/null.json"
check_null selection-eval.mjs "$work/null.json" "$work/null.json"
check_null measure.mjs "$base/good.html" --widths 1280 --compare "$work/null.json"

# The agent's JSON result: a good one passes, a planted bad one names each problem, and the
# example in agents/pomeranian.md stays valid against the schema.
check_result() { node "$here/result-check.mjs" "$@" >"$out" 2>&1; }
check_result "$here/fixtures/result-good.json" || { echo "result-check: the good result did not exit 0"; status=1; }
check_result "$here/fixtures/result-bad.json"
[ "$?" -eq 1 ] || { echo "result-check: the bad result did not exit 1"; status=1; }
for want in "result has no self_reviewed" "result.verdict is \"maybe\"" "result.blockers has more than 3 items" \
  "result.open_decisions[0] has no undo" "result.measure_exit is string, not integer" "result.rounds is over 3" \
  "result has an unknown field mood"; do
  expect "result bad" "$want"
done
sed -n '/^   ```json/,/^   ```$/p' "$here/../../../agents/pomeranian.md" | sed '1d;$d' >"$work/agent-result.json"
# Valid fields that contradict one another are refused, and an eval with nothing scored fails.
sed 's/"verdict": "not yet"/"verdict": "ship"/' "$here/fixtures/result-good.json" >"$work/result-contradiction.json"
check_result "$work/result-contradiction.json"
[ "$?" -eq 1 ] || { echo "result-check: ship with blockers open did not exit 1"; status=1; }
expect "result contradiction" "result says ship with blockers open"
# An evaluation is its own status, never verified.
sed -e 's/"stopped_by": "round limit"/"stopped_by": "evaluated", "mode": "evaluate"/' "$here/fixtures/result-good.json" >"$work/result-evaluated.json"
check_result "$work/result-evaluated.json" || { echo "result-check: a valid evaluation did not exit 0"; status=1; }
expect "result evaluated" "result: valid, evaluated"
# Not measured is allowed only with the reason given.
sed -e 's/"measure_exit": 1/"measure_exit": null/' -e 's/"not_verified": \[[^]]*\]/"not_verified": []/' "$here/fixtures/result-good.json" >"$work/result-unmeasured.json"
check_result "$work/result-unmeasured.json"
expect "result unmeasured" "result was not measured, and not_verified does not say why"
sed 's/"measure_exit": 1/"measure_exit": null/' "$here/fixtures/result-good.json" >"$work/result-unmeasured-said.json"
check_result "$work/result-unmeasured-said.json" || { echo "result-check: not measured, with the reason, did not pass"; status=1; }
# Receipts: a result that names the measure's run record is held to it. The states run ended
# with exit 1, so a result claiming 1 passes, one claiming 0 is caught, and a judge report
# that does not exist is named.
record="$work/states/.pomeranian/measure-last.json"
[ -f "$record" ] || { echo "measure: no run record written"; status=1; }
sed "s|\"stopped_by\": \"round limit\"|\"stopped_by\": \"round limit\", \"receipts\": {\"measure\": \"$record\"}|" "$here/fixtures/result-good.json" >"$work/result-backed.json"
check_result "$work/result-backed.json" || { echo "result-check: a result its run record backs did not pass"; cat "$out"; status=1; }
sed 's/"measure_exit": 1/"measure_exit": 0/' "$work/result-backed.json" >"$work/result-unbacked.json"
check_result "$work/result-unbacked.json"
[ "$?" -eq 1 ] && grep -q "the run record says 1" "$out" || { echo "result-check: a claim its run record contradicts was not caught"; status=1; }
sed "s|\"receipts\": {|\"receipts\": {\"judges\": [\"$work/no-such-judge.md\"], |" "$work/result-backed.json" >"$work/result-nojudge.json"
check_result "$work/result-nojudge.json"
[ "$?" -eq 1 ] && grep -q "no-such-judge.md does not exist" "$out" || { echo "result-check: a missing judge report was not caught"; status=1; }
sed "s|\"receipts\": {|\"receipts\": {\"judges\": [\".\"], |" "$work/result-backed.json" >"$work/result-folderjudge.json"
check_result "$work/result-folderjudge.json"
[ "$?" -eq 1 ] && grep -q "receipts.judges . does not exist" "$out" || { echo "result-check: a folder passed as a judge report"; status=1; }
# Each valid result gets a status a caller can require: not yet is blocked, so requiring
# verified exits 1; a journey the run record did not walk is named.
check_result "$work/result-backed.json"
grep -q "result: valid, blocked" "$out" || { echo "result-check: a not-yet result was not blocked"; status=1; }
check_result "$work/result-backed.json" --require verified
[ "$?" -eq 1 ] || { echo "result-check: --require verified let a blocked result pass"; status=1; }
check_result "$work/result-backed.json" --journey "$here/fixtures/result-good.json"
[ "$?" -eq 1 ] && grep -q "did not walk the journey" "$out" || { echo "result-check: a journey the measure did not walk was not caught"; status=1; }
check_result "$work/result-backed.json" --require blocked
[ "$?" -eq 2 ] || { echo "result-check: --require blocked was not a usage error"; status=1; }
grep -q "^Next: " "$outs/states.out" || { echo "measure: no Next line"; status=1; }
# Two runs failing the same checks on the same page say there was no progress.
DIR=noprogress run noprogress-1 "$base/bad.html" --widths 390
DIR=noprogress run noprogress-2 "$base/bad.html" --widths 390
grep -q "^Next: fix " "$outs/noprogress-1.out" || { echo "measure: the first failing run did not name a fix"; status=1; }
grep -q "(no progress)" "$outs/noprogress-2.out" || { echo "measure: a second identical failing run did not say no progress"; status=1; }
# Another width is another measurement, never "no progress"; a run that stops on its command
# replaces the record with exit 2, so an older record never stands in for it.
DIR=noprogress run noprogress-3 "$base/bad.html" --widths 1280
grep -q "(no progress)" "$outs/noprogress-3.out" && { echo "measure: a run at another width said no progress"; status=1; }
# The report as printed is kept whole beside the record and named on the last line, so a
# reader who cut the output short reads the file and does not measure again.
tail -1 "$outs/noprogress-3.out" | grep -q "This report, whole: .pomeranian/measure-last.txt" || { echo "measure: the last line did not name the kept report"; status=1; }
grep -q "^FAIL " "$work/noprogress/.pomeranian/measure-last.txt" || { echo "measure: the kept report does not hold the findings"; status=1; }
DIR=noprogress run noprogress-4 "$base/bad.html" --steps "$work/no-such-steps.mjs"
grep -q '"exit": 2' "$work/noprogress/.pomeranian/measure-last.json" || { echo "measure: a stopped run left the older record in place"; status=1; }
echo '{"cases": []}' >"$work/no-cases.json"; echo '{}' >"$work/no-picks.json"
if node "$here/selection-eval.mjs" "$work/no-cases.json" "$work/no-picks.json" >"$out" 2>&1; then echo "selection-eval: an empty eval passed"; status=1; fi
# Checked where a passing walk left its record, which the example names as its receipt; then
# a file changed in the project after the measure takes "verified" away.
DIR=example run example "$base/answer.html?good" --widths 1280 --steps "$here/fixtures/answer.walk.mjs"
echo "Verdict: ship" >"$work/example/.pomeranian/judge-walk.md"
# The run gate's proof beside the result: every claim proven, so the example can be verified;
# a stop released unproven keeps it provisional.
proof='"proof": [{"skill": "impeccable", "proven": true}]'
echo "{$proof}" >"$work/tool-use.json"
(cd "$work/example" && check_result "$work/agent-result.json" --require verified) || { echo "result-check: the example in agents/pomeranian.md is not verified"; cat "$out"; status=1; }
echo "{\"released_unproven\": \"two holds\", $proof}" >"$work/tool-use.json"
(cd "$work/example" && check_result "$work/agent-result.json" --require verified) && { echo "result-check: a run released unproven was verified"; status=1; }
echo '{"proof": [{"skill": "animate", "proven": true}]}' >"$work/tool-use.json"
(cd "$work/example" && check_result "$work/agent-result.json" --require verified) && { echo "result-check: a proof without the tool that ran was verified"; status=1; }
echo "{$proof}" >"$work/tool-use.json"
echo "changed" >"$work/example/app.css"
(cd "$work/example" && check_result "$work/agent-result.json" --require verified)
[ "$?" -eq 1 ] && grep -q "files changed after the measure" "$out" || { echo "result-check: a file changed after the measure stayed verified"; cat "$out"; status=1; }
# Called through a symlink (as /tmp is on some systems), it still checks.
ln -s "$here" "$work/scripts-link"
node "$work/scripts-link/result-check.mjs" "$here/fixtures/result-bad.json" >"$out" 2>&1
[ "$?" -eq 1 ] || { echo "result-check: through a symlink, the bad result did not exit 1"; status=1; }

# Tool routing and the ledger, against a fixture folder of installed tools so the machine's own
# never count: Taste directs the public page and its app run advises the app screen, a missing tool "not installed"; a ledger that ran
# every routed tool passes with its summary, one skipped for time or left out is named, and
# every check left a line that report.mjs reads.
tools_env="POMERANIAN_TOOLS_DIR=$here/fixtures/tools"
# Routing writes the lead's brief beside the brief: the briefs are routed from copies.
mkdir -p "$work/briefs" && cp "$here"/fixtures/brief-*.md "$work/briefs/"
env "$tools_env" node "$here/route.mjs" "$work/briefs/brief-public.md" >"$out" 2>&1 || { echo "route: the public brief did not exit 0"; status=1; }
expect "route public" "design-taste-frontend"
expect "route public" "not installed: every finish, after make-interfaces-feel-better"
env "$tools_env" node "$here/route.mjs" "$work/briefs/brief-app.md" >"$out" 2>&1
expect "route app" "its app run advises beside Impeccable"
expect "route app" "hostile content: break-ui"
refuse "route app" "around a model"
env "$tools_env" node "$here/route.mjs" "$work/briefs/brief-loose.md" >"$out" 2>&1
expect "route loose" "route: visited, job see now"
expect "route loose" "(needs guessed from the brief's words; fill the Needs line)"
# Started through a symlinked folder whose name has a space, a script still runs its main code
# (a URL compared as a string missed this, and the script silently did nothing).
mkdir -p "$work/linked dir/gate/.pomeranian" && ln -sfn "$here" "$work/linked dir/scripts" && : >"$work/linked dir/gate/t.jsonl"
node "$work/linked dir/scripts/tune.mjs" 2>&1 | grep -q "^usage: tune.mjs" || { echo "tune.mjs did nothing when started through a symlinked path with a space"; status=1; }
printf '{"transcript_path":"%s","cwd":"%s"}' "$work/linked dir/gate/t.jsonl" "$work/linked dir/gate" | node "$work/linked dir/scripts/run-gate.mjs" >/dev/null 2>&1
[ -f "$work/linked dir/gate/.pomeranian/tool-use.json" ] || { echo "run-gate.mjs did nothing when started through a symlinked path with a space"; status=1; }
node "$here/tune.mjs" "$base/tune.html" --dial cell=4,16 --clip 0,0,200,150 --width 600 --height 400 --wait 200 --out "$work/tune.png" >"$out" 2>&1
expect "tune" "tune: 2 combinations in $work/tune.png"
[ -s "$work/tune.png" ] || { echo "tune: no sheet was written"; status=1; }
echo "the tool's report" >"$work/receipt.txt"
for step in scan layout type critique polish finish verdict; do
  node "$here/trace.mjs" add "$work" ledger review_step "{\"step\":\"$step\",\"tool\":\"t\",\"findings\":1,\"fixed\":1}"
done
env "$tools_env" node "$here/route.mjs" "$here/fixtures/brief-app.md" --json \
  | node -e 'const r = JSON.parse(require("fs").readFileSync(0, "utf8")); const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
g.tools = r.tools.map((t) => ({ tool: t.options ? t.options[0] : t.tool, part: t.part, why: t.why, ran: t.installed, ...(t.installed ? { receipt: "receipt.txt", ...(t.commands && { commands: t.commands }) } : { skipped_why: "not installed" }) }));
g.coverage = { walked: 4, of: 4, unit: "states" };
g.receipts = { review: process.argv[2] };
Object.assign(g, { measure_exit: null, not_verified: ["the ledger alone is checked here"] });
console.log(JSON.stringify(g, null, 1));' "$here/fixtures/result-good.json" "$work/.pomeranian/runs/ledger.jsonl" >"$work/result-tools.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-tools.json" --brief "$here/fixtures/brief-app.md" >"$out" 2>&1 || { echo "result-check: a ledger that ran every routed tool did not pass"; cat "$out"; status=1; }
expect "ledger" "tools 8/9 ran (skipped: emil-design-eng — not installed)"
node -e 'const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); const c = g.tools.find((t) => t.part === "components"); Object.assign(c, { tool: "Zdog", receipt: "gone.png" }); g.tools[0].receipt = "gone.txt"; console.log(JSON.stringify(g));' "$work/result-tools.json" >"$work/result-pick.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-pick.json" --brief "$here/fixtures/brief-app.md" >"$out" 2>&1
[ "$?" -eq 1 ] || { echo "result-check: a pick outside its part's options and a missing receipt did not exit 1"; status=1; }
expect "pick" "components: Zdog is not one of its options here (shadcn, base-ui)"
expect "pick" "receipt gone.txt does not exist"
node -e 'const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); const c = g.tools.find((t) => t.part === "components"); Object.assign(c, { ran: false, skipped_why: "floor: native inputs with the tokens do it" }); delete c.receipt; console.log(JSON.stringify(g));' "$work/result-tools.json" >"$work/result-floor.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-floor.json" --brief "$here/fixtures/brief-app.md" >"$out" 2>&1 || { echo "result-check: a part met by the floor with its reason did not pass"; cat "$out"; status=1; }
node -e 'const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); delete g.coverage; console.log(JSON.stringify(g));' "$work/result-tools.json" >"$work/result-uncovered.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-uncovered.json" --brief "$here/fixtures/brief-app.md" >"$out" 2>&1
[ "$?" -eq 1 ] || { echo "result-check: a result that does not say what it walked did not exit 1"; status=1; }
expect "no coverage" "result.coverage is missing"
node -e 'const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); delete g.receipts.review; console.log(JSON.stringify(g));' "$work/result-tools.json" >"$work/result-unreviewed.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-unreviewed.json" --brief "$here/fixtures/brief-app.md" >"$out" 2>&1
[ "$?" -eq 1 ] || { echo "result-check: a build with a brief and no review did not exit 1"; status=1; }
expect "no review" "the end-of-build review never ran"
node "$here/trace.mjs" add "$work" half review_step '{"step":"scan","tool":"t","findings":0,"fixed":0}'
node -e 'const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); g.receipts.review = process.argv[2]; console.log(JSON.stringify(g));' "$work/result-tools.json" "$work/.pomeranian/runs/half.jsonl" >"$work/result-halfreview.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-halfreview.json" --brief "$here/fixtures/brief-app.md" >"$out" 2>&1
expect "half review" "review: critique: never ran"
node -e 'const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); const a = g.tools.findIndex((t) => t.tool === "make-interfaces-feel-better"); g.tools[a] = { ...g.tools[a], ran: false, skipped_why: "for time" }; g.tools.splice(g.tools.findIndex((t) => t.tool === "design-taste-frontend"), 1); console.log(JSON.stringify(g));' "$work/result-tools.json" >"$work/result-skipped.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-skipped.json" --brief "$here/fixtures/brief-app.md" >"$out" 2>&1
[ "$?" -eq 1 ] || { echo "result-check: a routed tool skipped for time did not exit 1"; status=1; }
expect "ledger skipped" "routed tool make-interfaces-feel-better not run: every finish: alignment, radii, wrapping, hit areas (skipped_why \"for time\" is not accepted at standard effort"
expect "ledger skipped" "routed tool design-taste-frontend not run: "
env "$tools_env" node "$here/result-check.mjs" "$work/result-skipped.json" >"$out" 2>&1
refuse "ledger without a brief" "not in the ledger"
expect "ledger without a brief" "tool make-interfaces-feel-better not run"
node -e 'const g = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); Object.assign(g, { verdict: "not yet", stopped_by: "round limit", blockers: ["J-11 (art judge): the picture is clip-art", "J-6: text cut at 320"] }); console.log(JSON.stringify(g));' "$work/result-tools.json" >"$work/result-blocked.json"
env "$tools_env" node "$here/result-check.mjs" "$work/result-blocked.json" >/dev/null 2>&1
node "$here/report.mjs" "$work/.pomeranian/runs.jsonl" >"$out" 2>&1 || { echo "report: the runs this selftest checked could not be read"; status=1; }
expect "report" "accessibility                "
expect "report" "for time ("
expect "report" "J-11 (1), J-6 (1)"

# Tool selection: the owner's cases score the good picks clean; planted over-selection fails.
select_eval() { node "$here/selection-eval.mjs" "$here/../assets/routing-cases.json" "$@" >"$out" 2>&1; }
select_eval "$here/fixtures/picks-good.json" || { echo "selection-eval: the good picks did not exit 0"; status=1; }
expect "selection good" "over-selection 0"
refuse "selection good" "  miss "
expect "selection good" "(proposed, awaiting a label: not scored)"
select_eval "$here/fixtures/picks-over.json"
[ "$?" -eq 1 ] || { echo "selection-eval: planted over-selection did not exit 1"; status=1; }
expect "selection over" "over-selection 4"
expect "selection over" "over  signature: transitions-dev is in the case's not list"
expect "selection over" "over  motion: GSAP is in the case's not list"
expect "selection over" "over  type: Utopia, a part this case does not need"
refuse "selection over" "  miss "
expect "selection over" "over  system: Taste, a part this case does not need"
select_eval "$here/fixtures/picks-good.json" --min 1.5
[ "$?" -eq 2 ] || { echo "selection-eval: a --min above 1 was not refused"; status=1; }
echo '{"no-such-case": {}}' >"$work/picks-unknown.json"
select_eval "$work/picks-unknown.json"
[ "$?" -eq 2 ] || { echo "selection-eval: an unknown case was not refused"; status=1; }

# A drawn sheet is cut into its objects, and an edge is read for its colour.
# A folder is served by the command itself, and improve.mjs carries a product from its
# baseline to a hand-over written from the files.
site="$work/site"
mkdir -p "$site" && cp "$here/fixtures/borrowed.html" "$site/index.html"
pack="$(cd "$work" && node "$here/improve.mjs" "$site" 2>&1)"
grep -q "^Before: http://127.0.0.1:[0-9]*/index.html" "$site/.pomeranian/baseline.txt" || { echo "improve: the folder was not served and read"; status=1; }
[ -s "$site/.pomeranian/rules.md" ] || { echo "improve: the rules that apply were not written"; status=1; }
[ "$(echo "$pack" | wc -l)" -lt 60 ] || { echo "improve: the first answer is long enough to be read in part"; status=1; }
echo "$pack" | grep -q "improve.mjs $site --done" || { echo "improve: the steps do not name the closing command"; status=1; }
[ -f "$site/.pomeranian/before/sheet.md" ] || { echo "improve: the baseline was not kept in the project"; status=1; }
[ -f "$site/.pomeranian/reader.md" ] || { echo "improve: the reader's brief was not written"; status=1; }
(cd "$work" && node "$here/improve.mjs" "$site" --check >"$outs/improve-check.out" 2>&1)
grep -q "^Pictures: [1-9][0-9]* in .pomeranian/shots/" "$outs/improve-check.out" && [ -f "$site/.pomeranian/check.txt" ] && ls "$site/.pomeranian/shots" | grep -q "png$" || { echo "improve --check: the check, its record or its pictures are missing"; status=1; }
# A page that cannot be reached is not a measured page: the hand-over says so and the command fails.
dead="$(cd "$site" && node "$here/improve.mjs" http://127.0.0.1:9/ --done 2>&1; echo "exit $?")"
echo "$dead" | grep -q "The final page was NOT measured" && echo "$dead" | grep -q "^exit 1" || { echo "improve --done: an unreachable page was handed over as measured"; status=1; }
# A session that stops without a hand-over is closed by the hook, once.
printf '%s\n' "{\"message\":{\"content\":[{\"type\":\"tool_use\",\"id\":\"1\",\"name\":\"Bash\",\"input\":{\"command\":\"node improve.mjs $site\"}}]}}" >"$work/session.jsonl"
rm -f "$site/.pomeranian/handover.md"
echo "{\"transcript_path\":\"$work/session.jsonl\",\"cwd\":\"$work\"}" | node "$here/improve.mjs" --hook | grep -q '"decision":"block"' && [ -f "$site/.pomeranian/handover.md" ] || { echo "improve --hook: a session without a hand-over was not closed"; status=1; }
[ -z "$(echo "{\"transcript_path\":\"$work/session.jsonl\",\"cwd\":\"$work\"}" | node "$here/improve.mjs" --hook)" ] || { echo "improve --hook: a closed session was closed again"; status=1; }
closing="$(cd "$work" && node "$here/improve.mjs" "$site" --done 2>&1)"
echo "$closing" | grep -q "^# Hand-over" || { echo "improve --done: no hand-over was printed"; status=1; }
echo "$closing" | grep -q "no independent reader read it" || { echo "improve --done: a missing reader was not said"; status=1; }
[ -f "$site/.pomeranian/handover.md" ] && [ -f "$site/.pomeranian/after/proof.html" ] || { echo "improve --done: the hand-over or the proof was not written"; status=1; }

cut="$(node "$here/pictures.mjs" split "$here/fixtures/sheet.png" "$work/cut" --names a,b,c,d,e,f 2>&1)"
[ "$(printf '%s\n' "$cut" | grep -c '\.webp$')" -eq 6 ] && [ -s "$work/cut/f.webp" ] || { echo "pictures split: 6 objects were not cut from sheet.png: $cut"; status=1; }
node "$here/pictures.mjs" edge "$here/fixtures/sheet.png" 2>&1 | grep -q "flat: set the page" || { echo "pictures edge: a flat edge was not read as flat"; status=1; }

use good
if [ "$code" -eq 0 ]; then
  grep -q "^WARN" "$out" && { echo "good.html raised a warning:"; grep "^WARN" "$out"; status=1; }
else
  echo "good.html failed:"; grep "^FAIL" "$out"; status=1
fi

# The README says how many faults are planted: a fault added or removed here is counted there too.
[ "$count" -eq 70 ] || { echo "selftest: $count named lines are planted, and the README says 70: change both together"; status=1; }
[ "$status" -eq 0 ] && echo "selftest: bad.html, rules.html and form.html trip $count named lines, the scale, empty-page, stepped-state, walk-budget, dark, answer, seen, look, edge, ready, loading, picture, inventory, recording, steps-history, flags, config, media, pixels, failure-states, one-look, fake-input, agent-walk, scripted-walk, reach, summary, axe, trace, receipts, result status, tool ledger, no-progress and selection checks fire, good.html raises nothing"
exit "$status"
