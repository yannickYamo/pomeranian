// Tool routing from the brief, the ledger result-check holds a run to, and the report across runs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { contradictions, toolLedger, toolProblems, toolSummary, unbacked } from "../measure/result-rules.mjs";
import { contextOf, EFFECTS, namedEffects, registryTool, route, TABLE, toolDirs } from "../measure/routing.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => path.join(here, "../fixtures", name);
const tools = [fixture("tools")];
const publicBrief = readFileSync(fixture("brief-public.md"), "utf8");
const appBrief = readFileSync(fixture("brief-app.md"), "utf8");
const good = JSON.parse(readFileSync(fixture("result-good.json"), "utf8"));
const names = (routing) => routing.tools.map((t) => t.tool);
const entry = (tool, fields = {}) => ({ tool, part: "p", why: "w", ran: true, ...fields });
// Every routed tool in the ledger, run: the clean case each test breaks one way.
// A part chosen from the registry is met by its first option; every run has its receipt.
const ranAll = (routing) =>
  routing.tools.map((t) =>
    t.installed
      ? entry(t.options ? t.options[0] : t.tool, { part: t.part, receipt: "r.txt", ...(t.commands && { commands: t.commands }) })
      : entry(t.tool, { ran: false, skipped_why: "not installed" }),
  );

test("every tool in the routing table is named in references/tools.md", () => {
  const guide = readFileSync(path.join(here, "../../references/tools.md"), "utf8");
  for (const row of TABLE) for (const name of [row.label, row.tool]) assert.ok(guide.includes(name), `${name} is not in tools.md`);
});

test("Taste directs a public page and advises an app screen through its app run", () => {
  const pub = route(publicBrief, tools);
  const app = route(appBrief, tools);
  assert.equal(pub.surface, "public page");
  assert.equal(app.surface, "app screen");
  assert.ok(names(pub).includes("design-taste-frontend"));
  const taste = app.tools.find((t) => t.tool === "design-taste-frontend");
  assert.equal(taste.part, "critique");
  assert.deepEqual(taste.commands, ["app"]);
  assert.ok(names(app).includes("impeccable"));
  assert.equal(app.tools.find((t) => t.tool === "impeccable").part, "directions");
});

test("a tool that is not installed is listed as such, never an error", () => {
  const emil = route(appBrief, tools).tools.find((t) => t.tool === "emil-design-eng");
  assert.equal(emil.installed, false);
  assert.equal(
    route(appBrief, ["/no/such/folder"])
      .tools.filter((t) => !t.options && (!t.card || t.card.kind === "skill"))
      .every((t) => !t.installed),
    true,
  );
});

test("motion is routed when the Needs line names motion or a picture, not on a quiet work screen", () => {
  const pub = route(publicBrief, tools);
  assert.ok(["emil-design-eng", "choreograph", "transitions-dev"].every((t) => names(pub).includes(t)));
  assert.match(pub.tools.find((t) => t.tool === "emil-design-eng").why, /kiln glows/);
  assert.ok(!names(route(appBrief, tools)).some((t) => ["improve-animations", "choreograph"].includes(t)));
  assert.doesNotMatch(route(appBrief, tools).tools.find((t) => t.tool === "emil-design-eng").why, /animation/);
});

test("choreograph enters a public page or a visited screen, and on a screen worked in all day only swaps views", () => {
  const chosen = (text) => route(text, tools).tools.find((t) => t.tool === "choreograph");
  assert.match(chosen(publicBrief).why, /enter as one/);
  assert.equal(chosen(appBrief.replace("Needs:** forms", "Needs:** forms, picture")), undefined);
  for (const needs of ["picture, motion", "gestures"]) {
    const app = chosen(appBrief.replace("Needs:** forms", `Needs:** forms, ${needs}`));
    assert.match(app.why, /view swaps and sheets/);
    assert.doesNotMatch(app.why, /enter as one/);
  }
  const visited = appBrief.replace(/^- \*\*Register:.*$/m, "- **Register:** visited");
  assert.equal(route(visited, tools).surface, "visited");
  assert.match(chosen(visited.replace("Needs:** forms", "Needs:** forms, picture, motion")).why, /enter as one/);
  assert.equal(chosen(visited.replace("Needs:** forms", "Needs:** forms, picture")), undefined);
  const unknown = appBrief.replace(/^- \*\*Register:.*$/m, "").replace("Needs:** forms", "Needs:** forms, picture");
  assert.equal(route(unknown, tools).surface, "unknown");
  assert.equal(chosen(unknown), undefined);
});

test("a brief that needs a picture routes a picture tool that any tool meets, with a receipt", () => {
  const withPicture = appBrief.replace("Needs:** forms", "Needs:** forms, picture");
  const routing = route(withPicture, tools);
  const pic = routing.tools.find((t) => t.tool === "picture");
  assert.equal(pic.part, "picture");
  assert.equal(pic.installed, true);
  assert.match(pic.why, /working element/);
  assert.match(route(publicBrief, tools).tools.find((t) => t.tool === "picture").why, /never hand-drawn/);
  assert.equal(names(route(appBrief, tools)).includes("picture"), false);
  const others = ranAll(routing).filter((t) => t.part !== "picture");
  const run = (picture) => toolProblems({ ...good, tools: [...others, ...picture] }, routing, withPicture);
  assert.deepEqual(run([entry("hairline", { part: "picture", receipt: "picture.md" })]), []);
  assert.match(run([entry("hairline", { part: "picture" })]).join(), /picture tool hairline has no receipt/);
  assert.match(run([]).join(), /routed tool picture not run/);
  assert.ok(
    toolLedger({ ...good, tools: [...others, entry("hairline", { part: "picture", receipt: "p" })] }, routing).some(
      (t) => t.tool === "hairline",
    ),
  );
});

test("every effect in the catalogue names a known tool, a kind, a practice, and words no other effect claims", () => {
  const guide = ["tools.md", "effects-and-trends.md"].map((f) => readFileSync(path.join(here, "../../references", f), "utf8")).join("\n");
  const kinds = ["picture", "surface", "motion", "type", "pointer", "layout", "film"];
  const claimed = new Map();
  for (const e of EFFECTS) {
    assert.ok(kinds.includes(e.kind), `${e.name}: kind ${e.kind}`);
    assert.ok(e.practice && e.not && e.words.length, `${e.name}: practice, not and words`);
    if (e.tool !== "floor") assert.ok(guide.includes(e.tool), `${e.name}: ${e.tool} is not in tools.md or effects-and-trends.md`);
    for (const w of e.words) {
      assert.ok(!claimed.has(w), `"${w}" is claimed by ${claimed.get(w)} and ${e.name}`);
      claimed.set(w, e.name);
    }
  }
});

test("an effect the user names routes its tool and practice; a picture effect joins the picture tool", () => {
  const asked = route(appBrief, tools, "frosted glass on the nav, an exploded view of the parcel, a rolling number");
  assert.deepEqual(asked.asked, ["exploded view", "glassmorphism", "rolling number"]);
  const glass = asked.tools.find((t) => t.tool === "glassmorphism");
  assert.equal(glass.part, "asked");
  assert.match(glass.why, /look\.md section 7/);
  assert.match(asked.tools.find((t) => t.tool === "picture").why, /asked for exploded view: kit's scenes/);
  assert.equal(asked.tools.find((t) => t.tool === "NumberFlow").installed, true);
  const scroll = route(appBrief, ["/no/such/folder"], "a scroll story").tools.find((t) => t.tool === "epic-design");
  assert.equal(scroll.installed, false);
  assert.match(scroll.why, /not a product screen/);
});

test("effects are read from the user's words and the brief's look lines, never from customer lines", () => {
  const customer = appBrief.replace(/^- \*\*Job:/m, "- **Who and the moment before:** a baker who sells toast and drags crates\n- **Job:");
  assert.deepEqual(route(customer, tools).asked, []);
  assert.deepEqual(route(customer, tools).briefed, []);
  const look = appBrief.replace(/^- \*\*Job:/m, "- **Direction:** a holographic badge on the plan\n- **Job:");
  // The brief's own words are routed but never credited to the person.
  const fromBrief = route(look, tools);
  assert.deepEqual(fromBrief.asked, []);
  assert.deepEqual(fromBrief.briefed, ["holographic"]);
  assert.match(fromBrief.tools.find((t) => t.why.includes("holographic")).why, /the brief names holographic/);
  assert.deepEqual(route(look, tools, "make it holographic").asked, ["holographic"]);
  const rejected = appBrief.replace(
    /^- \*\*Job:/m,
    "- **Direction:** a holographic badge on the plan; an exploded view (not taken)\n- **Job:",
  );
  assert.deepEqual(route(rejected, tools).briefed, ["holographic"]);
  assert.deepEqual(
    namedEffects("parallax, 3D and grain")
      .map((e) => e.name)
      .sort(),
    ["3D model", "grain", "parallax"],
  );
  assert.deepEqual(namedEffects("a grainy photo; 3dprinted"), []);
  assert.deepEqual(
    namedEffects("it feels alive, with real illustrations, not icons").map((e) => e.name),
    ["illustration", "alive"],
  );
});

test("a label without bold or a list marker reads the same", () => {
  const loose = route(readFileSync(fixture("brief-loose.md"), "utf8"), tools);
  assert.equal(loose.surface, "visited");
  assert.equal(loose.job, "see now");
  assert.match(loose.tools.find((t) => t.tool === "emil-design-eng").why, /each animation decided in order/);
  assert.equal(route("Register: public page\nJob: learn\nNeeds: none\n", tools).surface, "public page");
});

test("a work screen that mentions chat as a channel routes no model tools when Needs leaves the model out", () => {
  const app = route(appBrief, tools);
  assert.equal(app.guessed, false);
  assert.ok(!names(app).includes("transitions-dev"));
  assert.doesNotMatch(JSON.stringify(app), /model|streamed/);
  const model = route(appBrief.replace("Needs:** forms", "Needs:** forms, a model"), tools);
  assert.match(model.tools.find((t) => t.tool === "transitions-dev").why, /around a model/);
});

test("without a Needs line the needs are guessed, and said to be", () => {
  const guessed = route(appBrief.replace(/^- \*\*Needs:.*$/m, ""), tools);
  assert.equal(guessed.guessed, true);
  assert.ok(names(guessed).includes("transitions-dev"));
  const result = { ...good, tools: ranAll(guessed) };
  assert.match(toolSummary(toolLedger(result, guessed), guessed.guessed), /^tools, guessed routing, \d+\/\d+ ran/);
});

test("Needs none routes only the tools every build calls", () => {
  const none = (register) => names(route(`- **Register:** ${register}\n- **Delight moment:** a check settles\n- **Needs:** none\n`, tools));
  assert.deepEqual(none("worked in all day"), [
    "impeccable",
    "design-taste-frontend",
    "modern-web-guidance",
    "make-interfaces-feel-better",
    "emil-design-eng",
    "icons",
  ]);
  assert.deepEqual(none("public page"), [
    "impeccable",
    "design-taste-frontend",
    "modern-web-guidance",
    "make-interfaces-feel-better",
    "emil-design-eng",
    "type",
    "icons",
    "chrome-devtools",
  ]);
});

test("a form routes hostile content and accessibility", () => {
  assert.ok(["break-ui", "accessibility"].every((t) => names(route(appBrief, tools)).includes(t)));
});

test("with a brief, a routed and installed tool left out of the ledger is named with why it was routed", () => {
  const routing = route(appBrief, tools);
  const result = { ...good, tools: ranAll(routing).filter((t) => t.tool !== "make-interfaces-feel-better") };
  assert.deepEqual(toolProblems(result, routing, appBrief), [
    "routed tool make-interfaces-feel-better not run: every finish: alignment, radii, wrapping, hit areas (not in the ledger)",
  ]);
  assert.deepEqual(toolProblems({ ...good, tools: ranAll(routing) }, routing, appBrief), []);
  // A tool outside the look's core, left out below thorough, is not asked for.
  assert.deepEqual(toolProblems({ ...good, tools: ranAll(routing).filter((t) => t.tool !== "break-ui") }, routing, appBrief), []);
});

test("for time or budget is refused at standard and thorough, taken at quick", () => {
  const routing = route(appBrief, tools);
  const skipped = (why, effort) => ({
    ...good,
    effort,
    tools: ranAll(routing).map((t) => (t.tool === "make-interfaces-feel-better" ? { ...t, ran: false, skipped_why: why } : t)),
  });
  assert.match(
    toolProblems(skipped("for time", undefined), routing, appBrief).join(),
    /routed tool make-interfaces-feel-better not run: .*"for time" is not accepted at standard/,
  );
  assert.match(toolProblems(skipped("budget", "thorough"), routing, appBrief).join(), /not accepted at thorough/);
  assert.deepEqual(toolProblems(skipped("for time", "quick"), routing, `${appBrief}\n- **Effort:** quick\n`), []);
  assert.match(toolProblems(skipped("for time", "quick"), routing, appBrief).join(), /not accepted at quick/);
  assert.match(toolProblems(skipped("brief: the queue"), routing, appBrief).join(), /at least four/);
  assert.match(toolProblems(skipped("for time"), null).join(), /tool make-interfaces-feel-better not run/);
  assert.deepEqual(toolProblems(skipped("needs a person: no unattended path"), routing, appBrief), []);
});

test("not installed must be true, and a brief: reason must quote the brief", () => {
  const routing = route(appBrief, tools);
  const skipped = (why) => ({
    ...good,
    tools: ranAll(routing).map((t) => (t.tool === "make-interfaces-feel-better" ? { ...t, ran: false, skipped_why: why } : t)),
  });
  assert.match(toolProblems(skipped("not installed"), routing, appBrief).join(), /it is installed/);
  assert.deepEqual(toolProblems(skipped("brief: the queue, a ticket with its reply form"), routing, appBrief), []);
  assert.match(toolProblems(skipped("brief: the owner said no"), routing, appBrief).join(), /the brief does not say/);
});

test("a skip without a reason and a receipt that does not exist are named", () => {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "pomeranian-ledger-")));
  writeFileSync(path.join(dir, "detect.txt"), "clean");
  const result = {
    ...good,
    tools: [entry("impeccable", { receipt: "detect.txt" }), entry("animate", { receipt: "gone.txt" }), entry("x", { ran: false })],
  };
  const file = path.join(dir, "result.json");
  assert.match(contradictions(result).join(), /result.tools\[2\] \(x\) did not run and skipped_why does not say why/);
  assert.deepEqual(unbacked(result, file), ["the receipt of animate, gone.txt, does not exist"]);
});

test("without a brief only the ledger's own rules apply, and the summary counts it", () => {
  const result = {
    ...good,
    tools: [entry("impeccable"), entry("Taste"), entry("emil-design-eng", { ran: false, skipped_why: "not installed" })],
  };
  assert.deepEqual(toolProblems(result, null), []);
  const ledger = toolLedger(result, null);
  assert.equal(ledger[1].tool, "design-taste-frontend");
  assert.equal(toolSummary(ledger), "tools 2/3 ran (skipped: emil-design-eng — not installed)");
  assert.equal(toolSummary(toolLedger(good, null)), "no tool ledger");
  const routed = toolLedger(good, route(appBrief, tools));
  assert.ok(routed.some((t) => t.tool === "emil-design-eng" && t.skipped_why === "not installed"));
  assert.ok(routed.some((t) => t.tool === "break-ui" && t.skipped_why === "not in the ledger"));
});

test("the report counts runs, tool run rates, skip reasons and failing checks", () => {
  const out = execFileSync(process.execPath, [path.join(here, "../report.mjs"), fixture("runs.jsonl")], { encoding: "utf8" });
  assert.match(out, /^runs: 3; blocked \(1\), invalid \(1\), verified \(1\); 1 unreadable lines$/m);
  assert.match(out, /^animate\s+1\/2\s+50%\s+for time \(1\)$/m);
  assert.match(out, /^emil-design-eng\s+0\/2\s+0%\s+not installed \(2\)$/m);
  assert.match(out, /^impeccable\s+2\/2\s+100%$/m);
  assert.match(out, /^failing checks \(3 run records\): contrast \(2\), tap target \(1\)$/m);
  assert.match(out, /^cost: 10\.0 min, 1000 tokens in all; 1000 tokens per ship$/m);
  assert.match(out, /^blocked by: J-11 \(2\), J-6 \(1\)$/m);
});

test("a showcase routes the scroll and 3D tools and a picture; a page that converts does not", () => {
  const show = route("Register: showcase\nJob: learn who he is\nNeeds: none\n", tools);
  assert.equal(show.surface, "public page");
  assert.equal(show.showcase, true);
  const names = show.tools.map((t) => t.tool);
  for (const t of ["epic-design", "gsap-scrolltrigger", "picture", "design-taste-frontend"])
    assert.ok(names.includes(t), `${t} not routed`);
  assert.match(show.tools.find((t) => t.tool === "epic-design").why, /effects\.md/);
  const plain = route("Register: public page\nJob: sign up\nNeeds: none\n", tools).tools.map((t) => t.tool);
  assert.ok(!plain.includes("gsap-scrolltrigger") && !plain.includes("epic-design"));
});

test("a detailed ask in plain words names every effect it describes", () => {
  const ask =
    "make it feel like the site I sent: smooth scroll, pinned sections, a 3D street, bent image strips, a line that draws itself, words that light up as you scroll, painted pictures";
  assert.deepEqual(
    namedEffects(ask)
      .map((e) => e.name)
      .sort(),
    ["3D model", "bent images", "generated art", "pinned scene", "self-drawing line", "smooth scroll", "text fill on scroll"],
  );
});

test("a reference the user gave is the direction: Taste only advises", () => {
  const taste = (brief) => route(brief, tools).tools.find((t) => t.tool === "design-taste-frontend");
  assert.equal(taste("Register: showcase\nJob: learn\nNeeds: none\nReference: none\n").part, "directions");
  const ref = taste("Register: showcase\nJob: learn\nNeeds: none\nReference: the site the user sent\n");
  assert.equal(ref.part, "critique");
  assert.match(ref.why, /reference is the direction/);
});

test("the register is the line's value, not an aside in brackets", () => {
  const r = route("Register: public page (a launch, but not a showcase)\nJob: sign up\nNeeds: none\n", tools);
  assert.equal(r.surface, "public page");
  assert.equal(r.showcase, false);
});

test("installed tools are looked for in every agent's skills folder, in the home and the project", () => {
  const dirs = toolDirs({}).map((d) => d.split(path.sep).slice(-2).join("/"));
  for (const agent of [".agents", ".claude", ".codex", ".cursor", ".gemini", ".grok"]) assert.ok(dirs.includes(`${agent}/skills`), agent);
  assert.ok(toolDirs({}).some((d) => d.startsWith(process.cwd())));
  assert.deepEqual(toolDirs({ POMERANIAN_TOOLS_DIR: "/a" }), ["/a"]);
});

test("the brief's Asked line routes the user's named effects without --ask, so the check replays them", () => {
  const brief = "- **Asked:** a page with a dithered hero\n- **Register:** public page\n- **Needs:** picture\n";
  assert.deepEqual(
    route(brief).asked,
    route("- **Register:** public page\n- **Needs:** picture\n", undefined, "a page with a dithered hero").asked,
  );
  assert.ok(route(brief).asked.length > 0);
});

test("a hero of soft 3D shapes routes React Three Fiber with the physics tool and the kit's scene, never on a work screen", () => {
  const brief =
    "- **Asked:** a hero of soft 3D shapes that react to the cursor\n- **Register:** public page\n- **Job:** sign up\n- **Needs:** none\n";
  const routing = route(brief, tools);
  assert.ok(routing.asked.includes("physics shapes"), routing.asked.join());
  // Naming the effect is what calls for a picture: the Needs line asked for none.
  const picture = routing.tools.find((t) => t.tool === "picture");
  assert.match(picture.why, /asked for physics shapes: React Three Fiber \(or @react-three\/rapier for the bodies; the kit's shapes scene/);
  for (const value of ["zero gravity", "damping", "kinematic", "sleep", "pixel ratio capped at 2", "reduced motion", "WebGL fails"])
    assert.ok(picture.why.includes(value), `the practice leaves out ${value}`);
  for (const id of ["react-three-fiber", "kit-scenes"]) assert.ok(picture.options.includes(id), `${id} is not an option for the picture`);
  // The physics tool comes with React Three Fiber's tree, under the name the effect gives it.
  assert.ok(picture.optionTrees["react-three-fiber"].reaches.includes("r3f-rapier"));
  assert.equal(registryTool("@react-three/rapier").id, "r3f-rapier");
  assert.match(registryTool("r3f-rapier").practice, /never waking a sleeping one/);
  // Each phrase a person might use names it.
  for (const words of ["floating shapes behind the headline", "a physics playground", "pastel shapes that collide", "bouncing shapes"])
    assert.ok(
      namedEffects(words).some((e) => e.name === "physics shapes"),
      words,
    );
  // As a signature piece it is offered on a showcase, and never on a screen people work in.
  const offered = (text) => route(text, tools).tools.some((t) => t.options?.includes("r3f-rapier"));
  assert.equal(offered("Register: showcase\nJob: learn who he is\nNeeds: none\n"), true);
  assert.equal(
    offered(appBrief.replace("Needs:** forms", "Needs:** forms, picture, motion") + "- **Delight moment:** the first parcel sent\n"),
    false,
  );
});

test("with its own home (CLAUDE_CONFIG_DIR), Claude Code's skills are looked for there, never in the user's", () => {
  const dirs = toolDirs({ CLAUDE_CONFIG_DIR: "/arm/home" });
  assert.equal(dirs[0], path.join("/arm/home", "skills"));
  assert.ok(!dirs.some((d) => d.startsWith(homedir()) && !d.startsWith(process.cwd())));
});

test("two routed tools that clash are named with what to do; tools that are not both routed are not", () => {
  const brief = `${appBrief}\n- **Needs:** forms, motion\n- **Delight moment:** the reply lands\n`;
  const clashes = route(brief, tools).clashes;
  assert.ok(clashes.every((c) => c.a && c.b && c.why.split(" ").length >= 8));
  assert.deepEqual(
    route(appBrief, tools).clashes.filter((c) => c.a === "lenis"),
    [],
  );
});

test("a named pattern is drawn on the floor, with the connected pattern tool as the other way", () => {
  const [effect] = namedEffects("a hero over a flow field");
  assert.equal(effect.name, "flow field");
  assert.equal(effect.tool, "floor");
  assert.match(effect.also, /Book of Shapes/);
});

test("the router's answer stays short: it is read again on every turn after it", () => {
  const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "../route.mjs");
  // Routing writes the lead's brief beside the brief: a copy keeps the fixtures clean.
  const dir = mkdtempSync(path.join(tmpdir(), "route-"));
  copyFileSync(fixture("brief-app.md"), path.join(dir, "brief-app.md"));
  const out = execFileSync(process.execPath, [script, path.join(dir, "brief-app.md")], {
    encoding: "utf8",
    env: { ...process.env, POMERANIAN_TOOLS: tools[0] },
  });
  assert.ok(out.split(/\s+/).length < 450, `${out.split(/\s+/).length} words`);
  assert.match(out, /^Required \(\d+\)/m);
  assert.match(out, /^THE LOOK: /m);
  assert.ok(existsSync(path.join(dir, ".pomeranian", "lead.md")) || /No design lead is installed/.test(out));
  assert.match(out, /^ {2}read now: references\/customer\.md, references\/screens\.md, references\/look\.md/m);
  assert.match(out, /read when you reach it: .*tools\.md/);
  // What the last check holds the run to is said here, at the start, with the command that drafts the record.
  assert.match(out, /^Done when this says valid: node \/\S*scripts\/result-check\.mjs \/\S*\.pomeranian\/result\.json --draft --brief \//m);
  assert.match(out, /the review ran after the last change/);
  // A part chosen from the registry names its options by id: no line carries their cards.
  assert.ok(Math.max(...out.split("\n").map((line) => line.length)) < 700);
});

// An existing product's baseline: a finding calls a tool, and a guess from the brief's words gives way to it.
const baseline = (counts, findings = []) => ({ counts: { fail: 0, warn: 0, borrowed: 0, slots: 0, ...counts }, findings });
const loose = readFileSync(fixture("brief-loose.md"), "utf8");

test("a baseline makes the work an existing product, so a public page is not dealt a new direction", () => {
  const routing = route(publicBrief, tools, "", baseline({ slots: 2 }));
  assert.equal(routing.context.existing, true);
  assert.equal(routing.context.newPublic, false);
  assert.match(routing.baseline, /2 picture slot\(s\).*call: picture/);
});

test("a need only guessed from the brief's words gives way to the baseline", () => {
  const guessed = route(loose, tools);
  assert.equal(guessed.guessed, true);
  const quiet = route(loose, tools, "", baseline({}));
  assert.equal(quiet.context.picture, false);
  assert.equal(quiet.context.motion, false);
  assert.equal(quiet.guessed, false);
  assert.ok(names(quiet).length <= names(guessed).length);
  assert.match(quiet.baseline, /call: no picture, form or motion tool/);
});

test("a finding calls its tool: slots the pictures, a field the forms, a transition the motion", () => {
  const routing = route(
    loose,
    tools,
    "",
    baseline({ slots: 3, fail: 2 }, ["a field invites typing and cannot be typed in", "transition longer than 500 ms"]),
  );
  assert.equal(routing.context.picture, true);
  assert.equal(routing.context.forms, true);
  assert.equal(routing.context.motion, true);
});

test("a need the brief's Needs line names stands with a baseline that found none", () => {
  assert.equal(route(appBrief, tools, "", baseline({})).context.forms, true);
});

test("with no Needs line, a delight moment without movement asks for no motion, and a World of none for no picture", () => {
  const brief = [
    "- **Register:** worked in all day",
    "- **Job:** act: reassign a route",
    "- **Delight moment:** the best driver is already chosen",
    "- **World:** none: the working element, the queue",
  ].join("\n");
  const context = contextOf(brief);
  assert.equal(context.motion, false);
  assert.equal(context.picture, false);
});

test("a skill reserved for a person's own command is, to a run, not installed", async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { installedSkill } = await import("../measure/routing.mjs");
  const dir = mkdtempSync(path.join(tmpdir(), "pm-skills-"));
  for (const [name, flag] of [
    ["open-skill", ""],
    ["person-only", "disable-model-invocation: true\n"],
  ]) {
    mkdirSync(path.join(dir, name));
    writeFileSync(path.join(dir, name, "SKILL.md"), `---\nname: ${name}\n${flag}---\n\n# ${name}\n`);
  }
  assert.equal(installedSkill("open-skill", [dir]), true);
  assert.equal(installedSkill("person-only", [dir]), false);
});

test("an explainer is asked for, never guessed from a work screen's what-if; a direction guide works under the lead", async () => {
  const { allInstalled } = await import("../measure/registry.mjs");
  const { team } = await import("../measure/lead.mjs");
  const dir = allInstalled();
  const has = (routing, id) => routing.tools.some((t) => t.tool === id || (t.options ?? []).includes(id));
  const work = route("- **Register:** worked in all day\n- **Job:** run what-if scenarios on the budget; they know how it works\n", [dir]);
  assert.equal(has(work, "visualize"), false);
  const asked = route("- **Register:** public page\n- **Job:** see how the pump works\n- **Needs:** an explainer\n", [dir]);
  assert.equal(has(asked, "visualize"), true);
  const page = route("- **Register:** public page\n- **Job:** book a table\n- **Needs:** picture\n", [dir]);
  const crew = team(page.tools, "public page");
  assert.equal(crew.lead.tool, "design-taste-frontend");
  assert.ok(crew.contributors.some((row) => row.tool === "antialgorithm"));
});

test("each tool comes in with the work that needs it, beside the ones it works with, and a missing one is named", async () => {
  const { allInstalled } = await import("../measure/registry.mjs");
  const { reachedIds } = await import("../measure/routing.mjs");
  const dir = allInstalled();
  const ids = (brief) => reachedIds(route(brief, [dir]));
  const agents = route(
    "- **Register:** worked in all day\n- **Job:** act: approve what the agent did\n- **Needs:** a model, dialogs or tables\n",
    [dir],
  );
  for (const id of ["affect-ui", "libraries-dev", "shadcn"]) assert.ok(reachedIds(agents).has(id), id);
  assert.ok(agents.clashes.some((c) => [c.a, c.b].includes("affect-ui")));
  const charts = ids("- **Register:** worked in all day\n- **Job:** analyse\n- **Needs:** charts\n");
  for (const id of ["evil-charts", "recharts", "dataviz"]) assert.ok(charts.has(id), id);
  const native = ids("- **Register:** visited\n- **Job:** log a set\n- **Needs:** a native app, gestures, forms\n");
  for (const id of ["beui-native", "animate-expo"]) assert.ok(native.has(id), id);
  for (const id of ["shadcn", "modern-web-guidance", "web-design-guidelines"]) assert.equal(native.has(id), false, id);
  const web = ids("- **Register:** worked in all day\n- **Job:** fill\n- **Needs:** forms\n");
  for (const id of ["shadcn", "web-design-guidelines", "react-best-practices"]) assert.ok(web.has(id), id);
  assert.equal(web.has("beui-native"), false);
  // With nothing installed, the explainer's skill is named with its part instead of vanishing.
  const bare = route("- **Register:** public page\n- **Job:** learn\n- **Needs:** an explainer\n", [
    mkdtempSync(path.join(tmpdir(), "none-")),
  ]);
  assert.ok(bare.notInstalled.some((t) => t.tool === "visualize" && t.part === "explainer"));
  assert.deepEqual(route("- **Register:** public page\n- **Job:** learn\n- **Needs:** an explainer\n", [dir]).notInstalled, []);
});

test("an effect turned down is not asked for, and the start says what the record will hold the run to", async () => {
  const { namedEffects } = await import("../measure/routing.mjs");
  const names = (text) => namedEffects(text).map((e) => e.name);
  assert.deepEqual(names("no dithering please"), []);
  assert.deepEqual(names("without any dithering or glow"), []);
  assert.ok(names("the hero with a dithering effect").includes("dithering"));
  assert.ok(names("dithering on the hero; no glassmorphism").includes("dithering"));
  const routing = route(
    "- **Asked:** the hero picture done with a dithering effect\n- **Register:** public page\n- **Job:** order\n",
    tools,
  );
  assert.deepEqual(routing.askedInBrief, ["dithering"]);
  const spoken = route("- **Register:** public page\n- **Job:** order\n", tools, "make the hero dithered");
  assert.ok(spoken.asked.includes("dithering"));
  assert.deepEqual(spoken.askedInBrief, []);
});

test("a UI reveal clip is a film option and Meng To's recipes a signature piece, never on a work screen", async () => {
  const { allInstalled } = await import("../measure/registry.mjs");
  const { reachedIds } = await import("../measure/routing.mjs");
  const dir = allInstalled();
  const ids = (brief) => reachedIds(route(brief, [dir]));
  const film = route("- **Register:** public page\n- **Job:** choose to start\n- **Needs:** a film\n", [dir]);
  const filmRow = film.tools.find((t) => t.part === "film");
  for (const id of ["ui-wireframe-reveal", "lemo-opuscar"]) assert.ok(filmRow.options.includes(id), id);
  assert.ok(ids("- **Register:** showcase\n- **Job:** explore\n- **Needs:** picture\n").has("mengto-skills"));
  assert.equal(ids("- **Register:** worked in all day\n- **Job:** act\n- **Needs:** forms\n").has("mengto-skills"), false);
});

test("restraint is read on a work screen and never on a showcase; a brand's real mark comes with the icon set", async () => {
  const { allInstalled } = await import("../measure/registry.mjs");
  const { reachedIds } = await import("../measure/routing.mjs");
  const dir = allInstalled();
  const ids = (brief) => reachedIds(route(brief, [dir]));
  const work = ids("- **Register:** worked in all day\n- **Job:** act\n- **Needs:** forms\n");
  assert.ok(work.has("deslop-ui"));
  assert.ok(work.has("simple-icons"));
  assert.equal(ids("- **Register:** showcase\n- **Job:** explore\n- **Needs:** picture\n").has("deslop-ui"), false);
  assert.equal(ids("- **Register:** worked in all day\n- **Job:** act\n- **Needs:** a native app\n").has("deslop-ui"), false);
});

test("a ledger entry under a name a tool had before meets the tool it became", async () => {
  const { sameTool } = await import("../measure/routing.mjs");
  assert.equal(sameTool("animate", { tool: "emil-design-eng", label: "Motion skills" }), true);
  assert.equal(sameTool("review-animations", { tool: "improve-animations", label: "improve-animations" }), true);
  assert.equal(sameTool("animate", { tool: "impeccable", label: "Impeccable" }), false);
  assert.equal(sameTool("no-such-tool", { tool: "impeccable", label: "Impeccable" }), false);
  assert.equal(sameTool("no-such-tool", { tool: "another-unknown", label: "Unknown" }), false);
});

test("the lead's brief names every option of a part with a choice, never the first alone", async () => {
  const { leadBrief } = await import("../measure/lead.mjs");
  const brief = leadBrief("/p", "impeccable", {
    brief: "/p/BRIEF.md",
    contributors: [
      { part: "signature piece", tool: "signature piece", why: "one of: pixelfx (x) | paper (y)", options: ["pixelfx", "paper-shaders"] },
      { part: "platform", tool: "modern-web-guidance", why: "the platform's own way | more" },
    ],
  });
  assert.match(brief, /- signature piece: one of pixelfx, paper-shaders, /);
  assert.match(brief, /- platform: modern-web-guidance \(the platform's own way\)/);
});

test("a card fits the layout of the installed copy: a step is named by the file that copy has", async () => {
  const { fitted, REGISTRY_FILE } = await import("../measure/routing.mjs");
  const { mkdirSync } = await import("node:fs");
  const card = REGISTRY_FILE.tools.find((t) => t.id === "design-taste-frontend");
  const copy = (files) => {
    const folder = mkdtempSync(path.join(tmpdir(), "taste-"));
    for (const file of files) {
      mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
      writeFileSync(path.join(folder, file), "");
    }
    return folder;
  };
  const deal = (folder) => fitted(card, folder).commands.find((c) => c.name === "draw");
  assert.match(deal(copy(["scripts/style.mjs", "scripts/look.mjs"])).practice, /style\.mjs/);
  assert.match(deal(copy(["scripts/draw.mjs", "scripts/lint.mjs"])).practice, /draw\.mjs/);
  // Not installed: the current layout stands, each step once.
  const none = fitted(card, null);
  assert.match(none.commands.find((c) => c.name === "draw").practice, /style\.mjs/);
  assert.equal(new Set(none.commands.map((c) => c.name)).size, none.commands.length);
  assert.equal(new Set(none.sections.map((x) => x.name)).size, none.sections.length);
  // A copy with neither file has no such step: nothing points at a file that is not there.
  assert.equal(deal(copy(["SKILL.md"])), undefined);
  // Either layout proves the step: a result made with one copy is read on a machine with the other, or none.
  assert.match("node scripts/draw.mjs", new RegExp(none.commands.find((c) => c.name === "draw").proof.command));
  // A card with no such steps is the card itself.
  const plain = REGISTRY_FILE.tools.find((t) => t.id === "impeccable");
  assert.equal(fitted(plain, null), plain);
});
