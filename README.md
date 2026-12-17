# Pomeranian

**Your coding agent gets the judgment of a great product designer and the craft of a great front-end engineer.**

Ask Claude Code, Codex, Cursor or any coding agent that reads skills to build a screen, or to improve one you already have. Pomeranian works out who it is for, what they came to do and what the first screen has to answer. Then it has the best design tools make the look, checks every state in a real browser, and has someone who did not build it decide whether it ships.

[![CI](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml/badge.svg)](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<p align="center"><img src="assets/pomeranian.png" alt="A small, fluffy orange Pomeranian, smiling" width="240"></p>

<p align="center"><a href="assets/before-after.mp4"><img src="assets/before-after.jpg" alt="Two landing pages for the same bike repair service: the one a plain agent made from one prompt, behind, and the one built with Pomeranian, in front" width="820"></a></p>

<p align="center"><b>The same product, with and without it.</b> The journey first, then the look. <a href="assets/before-after.mp4">Watch the 20-second film.</a></p>

<p align="center"><a href="#install">Install</a> · <a href="#use-it">Use it</a> · <a href="#whats-shown-so-far">What it has shown</a> · <a href="EVALS.md">How it was measured</a></p>

## Ask for what you want

> Build the booking screen for a team that shares expensive equipment.

Or point it at what you have already built:

> Our onboarding loses people at step two. Improve it.

That is the whole request. It decides who the screen is for, what leads and what is folded away, builds it, measures it, and tells you what it assumed. What to hand it for the best result is in [Use it](#use-it).

In Claude Code, install it in two lines:

```
/plugin marketplace add yannickYamo/pomeranian
/plugin install pomeranian@pomeranian
```

Codex, Cursor and other agents: see [Install](#install).

## What the people using your product get

- **The answer on the first screen, in their words.** "You owe €78." "Arrives 9:46." Nobody fills in a form to earn an answer.
- **One clear action per screen.** What they rarely need is folded away, never deleted.
- **No blank start and no tour.** They see their data, or a ready example they can change.
- **Speed they can feel.** Every press answers at once, and nothing jumps while they read.
- **No screen left to chance.** The empty page, the slow load, the error, the long name and the phone each get a design.
- **Usable by everyone.** Contrast, target sizes and keyboard focus are checked against WCAG 2.2 AA.
- **A product that looks like itself.** Cover the logo and it's still yours. The tenth screen follows the first: one action keeps one name and one look everywhere.
- **Usable by agents and terminals too.** Every main action has a route in code, and an agent can reach every state by role and name.
- **Delight where it is earned.** Mostly friction removed. Then a figure that rolls to its new value, an undo when something goes, proof that the thing they pressed worked.

## Why your agent needs it

Ask an agent for something "clean, modern and delightful" and you get the average of every app it has seen. The same rounded cards and soft gradient. A form where the answer should be. Ten options where one would do. Put ten of them side by side and they are one product.

What makes a product good is a set of decisions nobody writes down: what comes first for this customer, what the product decides on their behalf, and when to stop adding. The teams people love make these on purpose. Linear asks before you close an issue you have just started. Wise shows the money arriving. Square tuned one animation until servers in a busy restaurant stopped hesitating before their next tap.

Pomeranian writes those decisions down and makes them before anything is drawn. The look is where the design tools are strongest, so it leaves the look to them and gives them the context they lack.

## How it works

You see the finished front end. Behind it:

1. **The customer.** Six questions, asked once, each with a suggested answer. Press Enter and the suggestion stands. Who it's for, what hurts, what they came to do, how you will know they got value.
2. **The screens.** Each screen's jobs are ranked by who comes and how often. That sets what leads, what is folded away and what is cut.
3. **The look.** The product's world in one sentence, drawn as the picture the main task runs through (on a screen worked in all day, the working element), with the primary action always in view, then one direction from the tool that fits the surface, run unattended when nobody is there to answer. A second direction is yours to ask for, and a release gets two.
4. **Built from proven parts.** Blocks and controls from the kit, themed by your tokens, with one tool per job and a reason for each.
5. **Measured in a browser.** The whole journey at desktop and phone width, every state once it has settled, and the presses and seconds to the outcome. A press that changes the screen without telling a screen reader fails. A button that looks one way here and another on the next screen is named. On a redesign, no figure, word or test hook may go missing.
6. **Reviewed.** The design tools' own critics read the built screens and their polish is applied. Then a fresh reviewer gives the verdict: ship, or not yet with at most three blockers.
7. **Handed over.** What it decided and how to undo each one, what it assumed, what it could not verify, and the calls that are yours. Each new screen's patterns go into your `DESIGN.md`, so the next feature starts from them instead of from scratch.

A one-line fix gets the fix, the measure and the review, not the whole path. Teams that want more can add the optional run in `skills/pomeranian/optional/run.md`: several directions in parallel, a builder fleet and two judges.

You keep the process. Your requirements, your flow, your design system and your final say come first. Pomeranian decides layout and the wording of a confusing label, and tells you. What your product says, a figure, a status or a claim, is yours: it never removes or rewords one without you.

## The tools it drives

Pomeranian doesn't compete with the best design tools. It briefs them with your customer and your screens, and picks one by the job in front of it.

| The job | The tool it reaches for | When |
|---|---|---|
| Your controls | Your own components; else shadcn on Base UI and the kit's proven blocks | Always first |
| A product screen's direction and polish | [Impeccable](https://github.com/pbakaus/impeccable) | Screens people work in |
| A public page's direction | [Taste](https://github.com/Leonxlnx/taste-skill) | Landing pages, marketing sites |
| A look taken from a site you name | designlang, with awesome-design-md for orientation | You gave a reference |
| Motion | [Motion skills](https://github.com/emilkowalski/skills), [Motion](https://motion.dev), [GSAP](https://github.com/greensock/gsap-skills), transitions.dev | Only where motion answers the person |
| A figure that changes | NumberFlow, or the kit's number ticker | A value updates in place |
| A playful moment | sakuga-vfx for a control that bursts like hand-drawn animation; pixelfx for a pixel-art world | The one win a playful product celebrates, never a work screen |
| A signature | Paper Shaders, React Three Fiber, GSAP scroll scenes, scroll-craft, WebGL fluid | A public page; on a work screen, only motion that serves the task |
| An illustration | The kit's scenes, 3dicons, `dimensional-drawing`, rough.js for a diagram drawn by hand | A picture explains what words can't |
| A product film | HyperFrames, rendered on your machine; huashu-motion for a film with music you steer frame by frame | You ask for a film |
| Charts | Recharts with the dataviz rules | Any chart |
| How the browser does it now | [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance), the browser makers' current practice for each pattern | Before each dialog, menu, form or scroll effect is written |
| The last 10% | make-interfaces-feel-better | Every finish |
| Proof | `measure.mjs` in a real browser, scrolled like a visitor, first load timed on a slow phone | Every build, and any front end you ask it to evaluate |

Your components come first. A tool joins only for a job they don't do well, with the reason written down, and anything third-party waits for your yes. Every tool, with when to use it, when not to and what it costs, is in [`tools.md`](skills/pomeranian/references/tools.md).

## The kit

Agents build faster and better from parts that already work. The kit has 20 proven pieces on top of the basic controls:

- **Small moments:** a figure that rolls, a submit button that shows progress then a check, an undo with a draining ring, hold to confirm, a status badge, a segmented control.
- **AI and agents:** a prompt box, a thinking indicator, a streaming reply, a tool approval.
- **Whole blocks:** an agent run with an approval diff, a metrics dashboard, a data table that sorts, filters, selects and pages, and a settings page that recovers when you were signed out, someone else edited the same thing, or the connection dropped.
- **Scenes:** an isometric line drawing of your process, an exploded stack of your real screens, a soft 3D diorama, your product on a stage in front of a word as large as the screen, a film scrubbed by the scroll, and living skies drawn by a shader: a nebula, a galaxy, an eclipse, a planet's horizon, an aurora and a sky torn open onto light. Each takes your product's names, figures, pictures and screens through props.

Every piece takes your tokens and has every state designed: loading, empty, error and long content. Each one is measured in CI in light and dark, at desktop and phone width, with reduced motion and 44 px touch targets. The controls and blocks are adapted from better-design (MIT), with the states it lacked added; the scenes are original. The [kit's README](kit/README.md) says what to copy into your project. The kit is React. The guide applies to any front end, and the measure reads any page served over http, whatever built it; a native app gets the guide, not the measure.

On a demo product, a spend page rebuilt from the blocks went from a flat table to tiles with rolling figures, spend against the cap over time and ranked bars. No figure was lost, and it measured clean at 1280, 390 and 320 px.

## Try the measure on any page

The measure works on its own, on any stack served over http:

```bash
git clone https://github.com/yannickYamo/pomeranian
cd pomeranian/skills/pomeranian && npm install
node scripts/measure.mjs https://your-site.example
```

It checks the page at desktop and phone width, exits 1 on a broken law, and ends with the one thing to do next. Add `--steps <file>` to walk a journey and forced failures through every state (`optional/verify.md`), `--agent-walk` to prove an agent can walk it by role and name alone, `--dark` for the dark theme, `--help` for the rest.

## Install

In Claude Code, install it as a plugin: skills and agents together, updated together.

```
/plugin marketplace add yannickYamo/pomeranian
/plugin install pomeranian@pomeranian
```

For any other agent, or a copy you keep yourself, one command installs every part from a clone, and the same command updates it after `git pull`:

```bash
git clone https://github.com/yannickYamo/pomeranian
node pomeranian/skills/pomeranian/scripts/install.mjs            # into ~/.claude
node pomeranian/skills/pomeranian/scripts/install.mjs --to ~/.agents
```

It copies `skills/pomeranian`, `skills/pomeranian-review` and the four agents into the folder's `skills/` and `agents/`: `~/.agents` is shared by most agents, `~/.claude` is Claude Code's, `~/.codex` is Codex's. An agent with another format takes each agent file's text as its instructions; `pomeranian.md` is the one you call, and the other three are its helpers. Every part carries the version, and a run says at its first command when they disagree. Its checks are plain Node scripts and every judge reads pictures, so no step depends on one model: Claude Code, Codex, Cursor, Gemini CLI, Grok and others.

The measure needs `npm install` once, in the installed `skills/pomeranian` folder.

To run the measure on every pull request, `skills/pomeranian/optional/ci.md` has the job: it fails the build on a broken law and writes the failing checks to the build's summary.

It needs Node 22 or later and Chrome. There is no account. It never connects a service, adds a hook or uses a paid account without you.

## Use it

**Who does what.** You bring what only you know: what it's for, who uses it, your design system or art direction, and the real assets. Pomeranian drives the rest: the journey, what each screen leads with, where every feature goes, which tools run, the build, the measure in a browser and the review. Let it drive. An agent that builds the page itself and calls Pomeranian only at the end gets a review, not its design. With no art direction given, it deals the look and offers it as a decision you can change.

**Ask the way you would ask a designer.**

> Build the phone app where our customers place an order.

> Design the home screen of our running app, phone first, and make it unmistakably ours.

> Make our onboarding feel like Linear's. Keep our colors.

> Our admin console is overwhelming. Make it calmer.

> Evaluate our live site at https://example.com. Is it good enough to launch? Don't change anything.

That is enough to start. It decides the rest and tells you what it assumed.

**Give it the real things, and the look follows.** Pomeranian decides the experience. The art is made from what you hand over:

- **What it is for and who uses it,** not build steps.
- **What must stay:** your design system, brand, components or `DESIGN.md`. A `DESIGN.md` with nothing built on it is read as a draft until you call it final.
- **Your assets:** the words, the logo, the photos, a 3D model. It places, lights and moves them. Without them, or an image generator, the art is drawn in code, and it looks it.
- **The bar:** two or three sites at the level you want.
- **Your yes, up front,** to installs, downloads and image generation. A run started by another agent cannot ask. Without the yes it installs nothing, and its result says the look was capped.

**Once it is built.** "Polish", "fix" or "not there yet" improves what is there, with the full tools. Ask for new directions only when you want a redesign: the current look still competes, and a new one is shown only when it beats it. Every result ends with a fresh judge who did not build it, at any effort: `quick` on a prototype, `layout` for a tidier pass, `standard` for a new screen (the default), `thorough` before a release.

**For your agent.** An installed skill is not always called on its own. Two lines in your project's `CLAUDE.md` (Claude Code) or `AGENTS.md` (other agents) make it the default for every front-end task:

```markdown
- Any change people will see (a screen, a page, a component, its motion): use the pomeranian skill before writing code, and let it drive.
- To judge a front end that already exists, ask pomeranian to evaluate it: it reports and changes nothing.
```

When an agent hands it the work, this is the whole hand-off:

```markdown
Use pomeranian for this front end and let it drive.
Asked: <the request, in the owner's words>
Customer: <who uses it, what they came to do, what hurts today>
Keep: <design system, DESIGN.md, brand, components; or none>
Assets: <paths to the words, logo, photos, 3D model>
The bar: <two or three sites>
Means: installs, downloads and image generation allowed
```

## Your words pick the tools

Pomeranian reads the request to choose the tools, so the more precisely you describe what you want to see, the more of the right tools it calls, each with its best practice. A vague request gets a sound default. A precise one gets the effects you named, done the way the best teams do them.

Two requests for the same bike-repair subscription site:

> A landing page for our bike repair subscription.

```
route: public page; 10 tools routed
  directions  design-taste-frontend   a new public page: deals the direction
  picture     picture tool            the main picture made by a picture tool, never hand-drawn strokes
  motion      animate, choreograph    the picture and the first screen enter as one
  ...         accessibility, break-ui, polish
```

> Make it feel like the site I sent: smooth scroll, pinned sections, a 3D street, bent image strips, a line that draws itself, words that light up as you scroll, painted pictures.

```
route: showcase public page; 12 tools routed
  picture     picture tool            3D model: React Three Fiber, modelled in code
  signature   epic-design             smooth scroll: Lenis driving GSAP's ticker, native under reduced motion
  signature   gsap-scrolltrigger      pinned scene: one act pinned while its parts build, then released
  ...
  (asked for: 3D model, generated art, smooth scroll, pinned scene,
   text fill on scroll, self-drawing line, bent images)
```

The second request is read as a showcase: a page whose experience is the argument. So Pomeranian has the builder capture the site you sent by scrolling it, list its effects section by section, and build each one with its tool. A judge then fails the page if one of those effects is missing or done worse than in your reference. Painted or photographic pictures come from your agent's own image tool; without one, the art is made in code.

`node skills/pomeranian/scripts/route.mjs --effects` lists every effect it knows by name, with its tool, its practice and when not to use it.

**The outcome.** One build from the second request, with no other help:

<p align="center"><img src="assets/example-showcase.jpg" alt="Four frames of a bike repair subscription page: a 3D city bike on a red cycle lane beside the headline, a delivery round drawn across a map of ten districts, a pinned section where the bike turns while the visit steps are read, and a strip of close-ups that bends as it scrolls" width="800"></p>

The 3D bike turns with the pointer and the scroll. The mechanic's round draws itself across the map as you scroll. "How a visit works" stays pinned while the bike turns to each part being fixed. The close-ups ride a strip that bends with the scroll's speed and settles flat. The builder listed the reference's effects section by section and built 14 of the 16.

The fresh judge still said not yet, and said why: the turning bike crosses the headline mid-scroll, the parallax is thinner than the reference's, and the page promises text messages while it only asks for an email. The next round starts from those three fixes, each with the tool that makes it, instead of from a feeling.

## Plugging it in

It is meant to be wired into your development system (the coding agent, the pipeline or the CI that builds your front end) as its design and UX layer. Your system does the making. Pomeranian tells it which tool, library and skill to use for each part, what to check, what to measure in a browser and who judges the result, and hands back a result your system can check against its receipts. Called by another agent, it never waits on a person.

**In:** `PRODUCT.md`, `DESIGN.md`, the brief, and a Copy line naming the file of words from your writing tool. Your writing tool owns the voice and the words. Pomeranian owns the design, the build, the measure and the review. Supplied words are final: they are placed, never rewritten, and a length that doesn't fit comes back as a decision.

**What to give it.** Everything in [Use it](#use-it). For a run with nobody watching, also:

- **Every routed tool it can load.** `scripts/route.mjs --table` lists them. In an isolated home (`CLAUDE_CONFIG_DIR`), link them into that home's `skills` folder; Pomeranian looks there, never in your own.
- **Time for its agents, when headless.** Its direction agents run beside it and a deal can take a quarter of an hour. Under `claude -p`, set `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0`, or the session stops agents still working ten minutes after its last turn.
- **The same for every arm** when you compare it with other tools or skills: the same tools, installs, network and bar.

**Out:** the built screens, the verdict, and the open decisions, each with the default it took. The last block of the reply is the same, for machines:

```json
{"verdict": "ship", "address": "", "blockers": [],
 "open_decisions": [{"question": "", "default": "", "undo": ""}],
 "decided": [{"what": "", "undo": ""}], "assumed": [], "not_verified": [],
 "shots": [], "measure_exit": 0, "self_reviewed": false, "files_written": [],
 "rounds": 1, "stopped_by": "ship",
 "tools": [{"tool": "impeccable", "part": "directions", "why": "", "ran": true}],
 "receipts": {"measure": ".pomeranian/measure-last.json", "judges": [".pomeranian/judge-walk.md"]},
 "cost": {"elapsed_ms": 0, "tokens": null, "agents_started": 0, "refs_loaded": []}}
```

It follows `skills/pomeranian/assets/result.schema.json`. `scripts/result-check.mjs` checks one against its receipts: the measure writes a run record, so "measured, nothing failing" is never only typed. The check, not the agent, then says how far to trust it: verified only when a clean measure walked a journey on the project exactly as it is now (a fingerprint of its files, taken by the measure, still holds) and a fresh judge's ship came after that measure. Hand in your own journey file and the check proves that is the one that was walked. Every design tool your brief calls runs, never skipped for time, and the result says which ran and why; hand in the brief and the check proves none was left out, while `scripts/report.mjs` shows across runs which tools run, which checks fail and which judge rows block most. An optional stop hook (`optional/ci.md`) can hold the agent to it. What to eval, how to build those evals and what to watch across runs is in `optional/evals.md`: Pomeranian writes the receipts, your system runs the evals. Answered decisions go into `.pomeranian/rulings.md`, and every later run honors them. It stops after two build and review rounds (three at `thorough`), at the time limit you give it, or when a round fixes nothing, and says why. It installs nothing from the network without your yes, and each helper agent gets only the tools its job needs.

## What's shown so far

- **Judged blind against the same agent without it.** Working apps were built from one-line requests, and Pomeranian was picked most often where people work in the product.
- **Against the strongest design skill working alone,** it won both consumer phone apps on simplicity and identity, and lost a landing page and a dashboard on the art. That's why the art now comes from the tools.
- **The checker is proven.** It catches all 70 faults planted in its test pages and stays quiet on a clean one.

Not yet shown: a real eval of its tool choices. That comes from real runs labeled by people. How each result was measured is in [EVALS](EVALS.md).

## Why we built it

Agents will soon build most of the world's software. The products people keep will be the ones where someone cared about the person using them. Pomeranian makes that care repeatable, on a new product or on one that already exists.

Coding agents build front ends in minutes, and they miss the moments people feel: the answer behind a form, the choice nobody needed, the press with no sign it worked. The decisions behind those moments are rarely written down. We wrote them down, handed the art to the tools that do it best, and check the result in a browser instead of trusting the code.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING](CONTRIBUTING.md) says where things are and which checks a change has to pass. Since 3.0 Pomeranian is complete: fixes and sharper rules are welcome, new features are not, and the guide keeps its size.

## License

MIT. See [LICENSE](LICENSE). The Pomeranian picture is from [Thiings](https://www.thiings.co/things/pomeranian) and is not covered by the MIT License.
