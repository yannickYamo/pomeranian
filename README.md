# Pomeranian

**Pomeranian gives AI product design judgment.**

AI can build an app in minutes that looks polished and is still frustrating to use. Pomeranian is the open-source product designer for coding agents. It works out who a screen is for, what they came to do and what the first screen has to answer. Then it drives the best design tools to make the look, checks every state in a real browser, and has someone who did not build it decide whether it ships.

It works with Claude Code, Codex, Cursor and any coding agent that reads skills.

[![CI](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml/badge.svg)](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<p align="center"><img src="assets/pomeranian.png" alt="A small, fluffy orange Pomeranian, smiling" width="240"></p>

<p align="center"><a href="assets/before-after.mp4"><img src="assets/before-after.jpg" alt="Two landing pages for the same bike repair service: the one a plain agent made from one prompt, behind, and the one built with Pomeranian, in front" width="820"></a></p>

<p align="center"><b>The same coding agent, with and without Pomeranian.</b> <a href="assets/before-after.mp4">Watch the 20-second film.</a></p>

<p align="center"><a href="#install">Install</a> · <a href="#ask-for-what-you-want">Ask for what you want</a> · <a href="#how-it-works">How it works</a> · <a href="#proof">Proof</a></p>

## Ask for what you want

Talk to your agent the way you would talk to a designer. Pomeranian does the rest.

**Improve a SaaS dashboard that grew too busy.**

> Our admin dashboard is overwhelming. Make it calmer, and keep every number we show.

**Fix a checkout people abandon.**

> Half our customers drop off at checkout. Redesign it so paying takes one screen.

**Build a consumer app that looks like nobody else's.**

> Design the home screen of our running app, phone first, and make it unmistakably ours.

**Catch what a "finished" interface still gets wrong.**

> Evaluate our live site at https://example.com. Is it good enough to launch? Don't change anything.

**Hold it against any other design skill.** Run the same request with and without it, or beside another skill. Every Pomeranian run leaves receipts, so the comparison is measured, not argued ([how](skills/pomeranian/optional/evals.md)).

Each time it decides who the screen is for, what leads and what is folded away, builds it, measures it, and tells you what it assumed.

## Install

In Claude Code, two lines:

```
/plugin marketplace add yannickYamo/pomeranian
/plugin install pomeranian@pomeranian
```

For Codex, Cursor, Gemini CLI and any other agent, one command installs every part from a clone, and the same command updates it after `git pull`:

```bash
git clone https://github.com/yannickYamo/pomeranian
node pomeranian/skills/pomeranian/scripts/install.mjs            # into ~/.claude
node pomeranian/skills/pomeranian/scripts/install.mjs --to ~/.agents
```

It copies the two skills and the four agents into the folder's `skills/` and `agents/`: `~/.agents` is shared by most agents, `~/.claude` is Claude Code's, `~/.codex` is Codex's. The measure needs `npm install` once, in the installed `skills/pomeranian` folder. It needs Node 22 or later and Chrome. There is no account, and it never connects a service or uses a paid account without you.

**Make your agent reach for it.** Add two lines to your project's `CLAUDE.md` (Claude Code) or `AGENTS.md` (other agents):

```markdown
- Any change people will see (a screen, a page, a component, its motion): use the pomeranian skill before writing code, and let it drive.
- To judge a front end that already exists, ask pomeranian to evaluate it: it reports and changes nothing.
```

## What the people using your product get

- **The answer on the first screen, in their words.** "You owe €78." "Arrives 9:46." Nobody fills in a form to earn an answer.
- **One clear action per screen.** What they rarely need is folded away, never deleted.
- **No blank start and no tour.** They see their data, or a ready example they can change.
- **Speed they can feel.** Every press answers at once, and nothing jumps while they read.
- **No screen left to chance.** The empty page, the slow load, the error, the long name and the phone each get a design.
- **Usable by everyone.** Contrast, target sizes and keyboard focus are checked against WCAG 2.2 AA.
- **A product that looks like itself.** Cover the logo and it's still yours. The tenth screen follows the first.
- **Usable by agents too.** Every main action has a route in code, and an agent can reach every state by role and name.
- **Delight where it is earned.** Mostly friction removed. Then a figure that rolls to its new value, an undo when something goes, proof that the thing they pressed worked.

## Why your agent needs it

Ask an agent for something "clean, modern and delightful" and you get the average of every app it has seen. The same rounded cards and soft gradient. A form where the answer should be. Ten options where one would do. Put ten of them side by side and they are one product.

What makes a product good is a set of decisions nobody writes down: what comes first for this customer, what the product decides on their behalf, and when to stop adding. The teams people love make these on purpose. Linear asks before you close an issue you have just started. Wise shows the money arriving. Square tuned one animation until servers in a busy restaurant stopped hesitating before their next tap.

Pomeranian makes those decisions before anything is drawn, then gives the design tools the context they lack.

## How it works

You see the finished front end. Behind it:

1. **The customer.** Who it's for, what hurts, what they came to do, how you will know they got value. Each question comes with a suggested answer; press Enter and it stands.
2. **The screens.** Each screen's jobs are ranked by who comes and how often. That sets what leads, what is folded away and what is cut.
3. **The look.** The product's world in one sentence, dealt by the design tool that fits the surface, with the primary action always in view.
4. **Built from proven parts.** Your components first, then the kit's blocks, themed by your tokens.
5. **Measured in a browser.** The whole journey at desktop and phone width, every state, and the presses and seconds to the outcome. On a redesign, no figure, word or test hook may go missing.
6. **Reviewed.** The design tools' own critics polish the built screens. Then a fresh judge gives the verdict: ship, or not yet with at most three blockers.
7. **Handed over.** What it decided and how to undo each one, what it assumed, and the calls that are yours. Each new screen's patterns go into your `DESIGN.md`, so the next feature starts from them.

A one-line fix gets the fix, the measure and the review, not the whole path. Ask for `quick` on a prototype, `standard` for a new screen (the default) or `thorough` before a release.

### Who does what

You bring what only you know: what it's for, who uses it, your design system or art direction, and the real assets. Pomeranian drives the rest: the journey, where every feature goes, which tools run, the build, the measure and the review. Let it drive. An agent that builds the page itself and calls Pomeranian only at the end gets a review, not its design.

**Give it the real things, and the look follows:**

- **What it is for and who uses it,** not build steps.
- **What must stay:** your design system, brand, components or `DESIGN.md`.
- **Your assets:** the words, the logo, the photos, a 3D model. It places, lights and moves them.
- **The bar:** two or three sites at the level you want.
- **Your yes, up front,** to installs, downloads and image generation.

"Polish" or "not there yet" improves what is there. A new look is shown only when it beats the one you have. What your product says, a figure, a status or a claim, is yours: it never removes or rewords one without you.

## The tools it drives

Pomeranian doesn't compete with the best design tools. It conducts them: it briefs each with your customer and your screens, and picks one by the job in front of it.

| The job | The tool it reaches for | When |
|---|---|---|
| Your controls | Your own components; else shadcn on Base UI and the kit's proven blocks | Always first |
| A product screen's direction and polish | [Impeccable](https://github.com/pbakaus/impeccable) | Screens people work in |
| A public page's direction | [Taste](https://github.com/Leonxlnx/taste-skill) | Landing pages, marketing sites |
| A look taken from a site you name | designlang, with awesome-design-md for orientation | You gave a reference |
| Motion | [Motion skills](https://github.com/emilkowalski/skills), [Motion](https://motion.dev), [GSAP](https://github.com/greensock/gsap-skills), transitions.dev | Only where motion answers the person |
| A figure that changes | NumberFlow, or the kit's number ticker | A value updates in place |
| A signature | Paper Shaders, React Three Fiber, GSAP scroll scenes, WebGL fluid | A public page; on a work screen, only motion that serves the task |
| An illustration | The kit's scenes, 3dicons, `dimensional-drawing`, rough.js | A picture explains what words can't |
| A product film | HyperFrames, rendered on your machine | You ask for a film |
| Charts | Recharts with the dataviz rules | Any chart |
| How the browser does it now | [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) | Before each dialog, menu, form or scroll effect is written |
| The last 10% | make-interfaces-feel-better | Every finish |
| Proof | `measure.mjs` in a real browser, scrolled like a visitor, first load timed on a slow phone | Every build, and any front end you ask it to evaluate |

Anything third-party waits for your yes. Every tool, with when to use it and when not to, is in [`tools.md`](skills/pomeranian/references/tools.md).

### Your words pick the tools

The more precisely you describe what you want to see, the more of the right tools it calls. A vague request gets a sound default:

> A landing page for our bike repair subscription.

```
route: public page; 10 tools routed
  directions  design-taste-frontend   a new public page: deals the direction
  motion      animate, choreograph    the picture and the first screen enter as one
  ...         accessibility, break-ui, polish
```

A precise one gets every effect you named, each done the way the best teams do it:

> Make it feel like the site I sent: smooth scroll, pinned sections, a 3D street, bent image strips, a line that draws itself, words that light up as you scroll.

```
route: showcase public page; 12 tools routed
  picture     picture tool            3D model: React Three Fiber
  signature   epic-design             smooth scroll: Lenis driving GSAP's ticker, native under reduced motion
  signature   gsap-scrolltrigger      pinned scene: one act pinned while its parts build, then released
  ...
```

<p align="center"><img src="assets/example-showcase.jpg" alt="Four frames of a bike repair subscription page: a 3D city bike on a red cycle lane beside the headline, a delivery round drawn across a map of ten districts, a pinned section where the bike turns while the visit steps are read, and a strip of close-ups that bends as it scrolls" width="800"></p>

One build from that request. The 3D bike turns with the pointer and the scroll. The mechanic's round draws itself across the map. "How a visit works" stays pinned while the bike turns to each part being fixed. Then the fresh judge said not yet, and said why: the bike crosses the headline mid-scroll, and the page promises text messages while it only asks for an email. The next round starts from those fixes, not from a feeling.

`node skills/pomeranian/scripts/route.mjs --effects` lists every effect it knows by name.

## The kit

Agents build faster and better from parts that already work. On top of the basic controls, the kit has 20 proven pieces:

- **Small moments:** a figure that rolls, a submit button that shows progress then a check, an undo with a draining ring, hold to confirm.
- **AI and agents:** a prompt box, a thinking indicator, a streaming reply, a tool approval.
- **Whole blocks:** an agent run with an approval diff, a metrics dashboard, a data table that sorts, filters and pages, and a settings page that recovers from a lost session, a conflicting edit or a dropped connection.
- **Scenes:** an isometric drawing of your process, an exploded stack of your real screens, a 3D diorama, a film scrubbed by the scroll, and living skies drawn by a shader.

Every piece takes your tokens, has every state designed, and is measured in CI in light and dark, at desktop and phone width. The kit is React; the guide applies to any front end, and the measure reads any page served over http. See the [kit's README](kit/README.md).

## Try the measure on any page

The measure works on its own, on any stack:

```bash
git clone https://github.com/yannickYamo/pomeranian
cd pomeranian/skills/pomeranian && npm install
node scripts/measure.mjs https://your-site.example
```

It checks the page at desktop and phone width, exits 1 on a broken law, and ends with the one thing to do next. Add `--steps <file>` to walk a journey through every state, `--agent-walk` to prove an agent can use it by role and name alone, `--help` for the rest. To run it on every pull request, see `skills/pomeranian/optional/ci.md`.

## Plugging it in

Pomeranian is the design and UX layer of your development system: the coding agent, the pipeline or the CI that builds your front end. Your system does the making. Pomeranian tells it which tool to use for each part, what to check, what to measure and who judges, and hands back a result your system can verify. Called by another agent, it never waits on a person.

**In:** the request, plus whatever you have: `PRODUCT.md`, `DESIGN.md`, a file of final words from your writing tool. Supplied words are placed, never rewritten. When an agent hands it the work, this is the whole hand-off:

```markdown
Use pomeranian for this front end and let it drive.
Asked: <the request, in the owner's words>
Customer: <who uses it, what they came to do, what hurts today>
Keep: <design system, DESIGN.md, brand, components; or none>
Assets: <paths to the words, logo, photos, 3D model>
The bar: <two or three sites>
Means: installs, downloads and image generation allowed
```

For a run with nobody watching, also link every routed tool into the agent's `skills` folder (`scripts/route.mjs --table` lists them), and under `claude -p` set `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0` so its helper agents get the time they need.

**Out:** the built screens, the verdict and the open decisions, each with the default it took. The last block of the reply is the same, for machines:

```json
{"verdict": "ship", "blockers": [],
 "open_decisions": [{"question": "", "default": "", "undo": ""}],
 "decided": [{"what": "", "undo": ""}], "assumed": [], "not_verified": [],
 "tools": [{"tool": "impeccable", "part": "directions", "why": "", "ran": true}],
 "receipts": {"measure": ".pomeranian/measure-last.json", "judges": [".pomeranian/judge-walk.md"]}}
```

**Trust, checked.** `scripts/result-check.mjs` checks a result against its receipts, so "measured, nothing failing" is never only typed. A result is verified only when a clean measure walked the project as it is now and a fresh judge said ship after it. Every design tool the brief calls runs, and the result says which ran and why. `scripts/report.mjs` shows across runs which tools run, which checks fail and which blockers come back most. The full schema is `skills/pomeranian/assets/result.schema.json`; what to eval and how is in `optional/evals.md`.

## Proof

- **Judged blind against the same agent without it,** Pomeranian was picked most often where people work in the product.
- **Against the strongest design skill working alone,** it won both consumer phone apps on simplicity and identity.
- **The checker catches every fault planted in its test pages,** all 70, and stays quiet on a clean one.

How each result was measured is in [EVALS](EVALS.md).

## Why we built it

Agents will soon build most of the world's software. The products people keep will be the ones where someone cared about the person using them.

Coding agents build front ends in minutes, and they miss the moments people feel: the answer behind a form, the choice nobody needed, the press with no sign it worked. The decisions behind those moments were never written down. We wrote them down, handed the art to the tools that do it best, and check the result in a browser instead of trusting the code. Pomeranian makes that care repeatable, on a new product or on one that already exists.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING](CONTRIBUTING.md) says where things are and which checks a change has to pass.

## License

MIT. See [LICENSE](LICENSE). The Pomeranian picture is from [Thiings](https://www.thiings.co/things/pomeranian) and is not covered by the MIT License.
