# Pomeranian

### Give your coding agent a product designer.

[![CI](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml/badge.svg)](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**AI can build an app in minutes that looks polished and is still frustrating to use.**

Pomeranian works out what your users came to do, puts the answer on the first screen and cuts the steps in between. Then it has your coding agent build an interface that feels obvious and looks like nobody else's.

It **directs the design tools you already trust**, Taste, Impeccable, Motion and the rest, instead of replacing them. It **tests the result in a real browser**, at desktop and phone width, in every state it walks. And it has **a second agent that did not build it** decide whether it ships, wherever your agent can start one.

Open source. Works with Claude Code, Codex, Cursor and any coding agent that reads skills.

<p align="center"><img src="assets/pomeranian.png" alt="A small, fluffy orange Pomeranian, smiling" width="180"></p>

<p align="center"><a href="assets/before-after.mp4"><img src="assets/before-after.jpg" alt="Two landing pages for the same bike repair service: the one a plain agent made from one prompt, behind, and the one built with Pomeranian from a full brief, in front" width="820"></a></p>

<p align="center"><b>One bike repair service, two builds.</b> Behind: a plain agent, one line. In front: Pomeranian, given the brief and the bar. <a href="assets/before-after.mp4">Watch the 20-second film.</a></p>

<p align="center"><a href="#try-it-in-two-minutes">Install</a> · <a href="#ask-for-what-you-want">Ask for what you want</a> · <a href="#how-it-works">How it works</a> · <a href="#what-weve-measured">What we've measured</a></p>

## Passing every check is not good design

We learned this the hard way.

Two agents got the same one-line request: let an operations team see and book the next free slot on shared equipment. One had no design skill. One had an early Pomeranian.

**The plain agent got the first screen right** (the next free slot and a Book button) and failed five checks: tiny targets, a contrast failure, fields with no visible focus.

**Ours failed nothing.** Zero failures across twelve states. And it buried the answer two steps deep, behind a three-step form.

Every check green. The job harder. So we changed how Pomeranian decides what belongs on the first screen: from the user's job, before anything is drawn. The next run opened on the answer, the slot, where, the countdown and one Book button. **Booking took one press.** Zero failures, in light and dark, at desktop and phone width.

That is the whole idea. Measure everything, and never let the measure stand in for the person. ([The experiment](EVALS.md#one-line-in-a-page-out))

## Try it in two minutes

**Claude Code:**

```
/plugin marketplace add yannickYamo/pomeranian
/plugin install pomeranian@pomeranian
```

**Codex, Cursor, Gemini CLI and other agents:**

```bash
git clone https://github.com/yannickYamo/pomeranian
node pomeranian/skills/pomeranian/scripts/install.mjs --to ~/.agents
```

Use `--to ~/.codex` for Codex only, or leave `--to` off to install into `~/.claude`. Run the same command again after `git pull` to update.

**Turn on browser measurement** (Node 22 or later and Chrome): run `npm install` once in the installed `skills/pomeranian` folder. No account, no service connected, nothing paid without your yes.

**Then ask for a review first.** It changes nothing, so you can judge its judgment before it writes a line:

> Use Pomeranian to review our homepage as a first-time customer. Tell me the three changes that matter most. Don't change anything yet.

**Optional: make your agent reach for it every time.** Add two lines to your project's `CLAUDE.md` (Claude Code) or `AGENTS.md` (other agents):

```markdown
- Any change people will see (a screen, a page, a component, its motion): use the pomeranian skill before writing code, and let it drive.
- To judge a front end that already exists, ask pomeranian to evaluate it: it reports and changes nothing.
```

## Ask for what you want

Talk to your agent the way you would talk to a designer. Describe the problem, not the fix.

**Simplify a dashboard that grew too busy.**

> Our support team can't see which customers need attention. Redesign the dashboard without losing any information.

**Fix a checkout people abandon.**

> Half our customers abandon checkout. Find what's in their way and make it easier to finish.

**Build something that looks like nobody else's.**

> Build a running app for people training for their first marathon, phone first. Give it an identity of its own.

**Build from scratch.**

> Build a booking app for a team that shares expensive equipment. Make finding the next free slot effortless.

**Find out what's wrong before you touch it.**

> Walk through our app at https://example.com as a first-time customer. Where do you get stuck, and what would you fix first? Don't change anything.

Every answer ends the same way: what it decided and how to undo each one, what it assumed, and the calls that are still yours.

## What the people using your product get

- **The answer on the first screen, in their words.** "You owe €78." "Arrives 9:46." Nobody fills in a form to earn an answer.
- **One clear action per screen.** What they rarely need is folded away, never deleted.
- **No blank start and no tour.** They see their data, or a ready example they can change.
- **Speed they can feel.** Every press answers at once, and nothing jumps while they read.
- **No screen left to chance.** The empty page, the slow load, the error, the long name and the phone each get a design.
- **Usable by everyone.** Contrast, target sizes and keyboard focus checked against WCAG 2.2 AA.
- **A product that looks like itself.** Cover the logo and it's still yours. The tenth screen follows the first.
- **Usable by agents too.** Every main action has a route in code, and an agent can reach every state by role and name.
- **Delight where it is earned.** Mostly friction removed. Then a figure that rolls to its new value, an undo when something goes, proof that the press worked.

## Why your agent needs a designer

Ask an agent for something "clean, modern and delightful" and you get the average of every app it has seen. The same rounded cards. The same soft gradient. A form where the answer should be. Ten options where one would do. Put ten of them side by side and they are one product.

What makes a product good is a set of decisions nobody writes down: what comes first for this customer, what the product decides on their behalf, and when to stop adding. The teams people love make them on purpose. Linear asks before you close an issue you have just started. Wise shows the money arriving. Square tuned one animation until servers in a busy restaurant stopped hesitating before their next tap.

**Pomeranian makes those decisions before anything is drawn.** Then it hands the drawing to the tools that draw best.

## Keep the design tools you love

Already using Taste or Impeccable? Keep them. **They make the look. Pomeranian decides what the look is for.**

| The design tools bring | Pomeranian adds |
|---|---|
| The look: type, colour, composition, polish | Who the screen is for and what they came to do, decided before anything is drawn |
| A direction for the page in front of them | What leads the first screen, what is folded away, what is cut |
| Their own checks on their own work | Every state walked at desktop and phone width, in a real browser |
| | The right tool for each part, routed by the job, with why |
| | A verdict from a second agent that did not build it |
| | Receipts your CI can check |

It briefs each tool with your customer and your screens, and picks one by the job in front of it:

| The job | The tool it reaches for |
|---|---|
| Your controls | Your own components first; else shadcn on Base UI and the kit's proven blocks |
| A product screen's direction and polish | [Impeccable](https://github.com/pbakaus/impeccable) |
| A public page's direction | [Taste](https://github.com/Leonxlnx/taste-skill) |
| Motion | [Motion skills](https://github.com/emilkowalski/skills), [Motion](https://motion.dev), [GSAP](https://github.com/greensock/gsap-skills), only where motion answers the person |
| How the browser does it now | [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance), before each dialog, menu, form or scroll effect is written |
| Proof | `measure.mjs` in a real browser, scrolled like a visitor, first load timed on a slow phone |

Shaders, 3D, illustrations, charts and product films too. Anything third-party waits for your yes. Every tool, with when to use it and when not to, is in [`tools.md`](skills/pomeranian/references/tools.md).

### Your words pick the tools

Say more about what you want to see, and more of the right tools run. A vague request gets a sound default. A precise one gets every effect you named, each done the way the best teams do it:

> Make it feel like the site I sent: smooth scroll, pinned sections, a 3D street, bent image strips, a line that draws itself, words that light up as you scroll.

```
route: showcase public page; 12 tools routed
  picture     picture tool            3D model: React Three Fiber
  signature   epic-design             smooth scroll: Lenis driving GSAP's ticker, native under reduced motion
  signature   gsap-scrolltrigger      pinned scene: one act pinned while its parts build, then released
  ...
```

<p align="center"><img src="assets/example-showcase.jpg" alt="Four frames of a bike repair subscription page: a 3D city bike on a red cycle lane beside the headline, a delivery round drawn across a map of ten districts, a pinned section where the bike turns while the visit steps are read, and a strip of close-ups that bends as it scrolls" width="800"></p>

One build from that request. The 3D bike turns with the pointer and the scroll. The mechanic's round draws itself across the map. "How a visit works" stays pinned while the bike turns to each part being fixed.

**Then the reviewer said not yet, and said why:** the bike crosses the headline mid-scroll, and the page promises text messages while it only asks for an email. The next round starts from those fixes, not from a feeling.

## How it works

You see the finished front end. Behind it:

1. **The customer.** Who it's for, what hurts, what they came to do, how you will know they got value. Each question comes with a suggested answer; press Enter and it stands.
2. **The screens.** Each screen's jobs are ranked by who comes and how often. That sets what leads, what is folded away and what is cut.
3. **The look.** The product's world in one sentence, dealt by the design tool that fits the surface, with the primary action always in view.
4. **Built from proven parts.** Your components first, then the kit's blocks, themed by your tokens.
5. **Measured in a browser.** The journey at desktop and phone width, state by state, and the presses and seconds to the outcome. On a redesign, no figure, word or test hook may go missing.
6. **Reviewed.** The design tools' own critics polish the built screens. Then a fresh agent gives the verdict: ship, or not yet with at most three blockers.
7. **Handed over.** What it decided and how to undo each one, what it assumed, and the calls that are yours. Each new screen's patterns go into your `DESIGN.md`, so the next feature starts from them.

A one-line fix gets the fix, the measure and the review, not the whole path. Ask for `quick` on a prototype, `standard` for a new screen (the default) or `thorough` before a release.

**You bring what only you know:** what it's for, who uses it, your design system, your real words, logo and photos, two or three sites at the level you want, and your yes to installs and image generation. **Pomeranian drives the rest.** Let it drive: an agent that builds the page itself and calls Pomeranian at the end gets a review, not a design.

What your product says, a figure, a status, a claim, is yours. It never removes or rewords one without you.

## The kit

Agents build faster and better from parts that already work. On top of the basic controls, the kit has 20 proven pieces: a figure that rolls, a submit that shows progress then a check, an undo with a draining ring, a streaming AI reply, a tool approval, a data table, a settings page that survives a dropped connection, an exploded stack of your real screens, a shader sky. Every piece takes your tokens, has every state designed, and is measured in CI in light and dark, at desktop and phone width. [The kit](kit/README.md).

## Measure any page, today

The measure works on its own, on any stack:

```bash
git clone https://github.com/yannickYamo/pomeranian
cd pomeranian/skills/pomeranian && npm install
node scripts/measure.mjs https://your-site.example
```

It checks the page at desktop and phone width, exits 1 on a broken law, and ends with the one thing to do next. `--steps <file>` walks a journey state by state, `--agent-walk` proves an agent can use it by role and name alone. To run it on every pull request, see [`ci.md`](skills/pomeranian/optional/ci.md).

**Plugging it into a pipeline or another agent?** It takes a seven-line hand-off, never waits on a person, and returns a verdict with receipts your system can check. See [`integrate.md`](skills/pomeranian/optional/integrate.md).

## What we've measured

**A live monitoring dashboard, rebuilt in 51 minutes.** Nine states, desktop and phone, zero failures in the final measure. No question asked of the owner; eleven assumptions listed instead. The independent reviewer found nine defects the builder missed, including rows that reordered while live and a retry that lengthened its own wait. All nine fixed.

**One press to book.** After we changed how it decides the first screen, a fresh agent with only the skill and one line opened on the next free slot. Booking took one press. ([The story above.](#passing-every-check-is-not-good-design))

**Picked blind, 5 of 6.** One person used pairs of working apps, sides shuffled and unnamed: the same agent with and without Pomeranian, from the same one-line request. Pomeranian was picked on 5 of 6 single pages, and on most products people work in all day. Consumer apps were its weakest, until it started from the category's conventions and its own brand: then 2 of 2.

**Against Taste working alone, a split, and a lesson.** The same judge picked Pomeranian on both consumer phone apps, for simplicity and identity, and Taste on a landing page and an order desk. Our own art was generic on one and too loud on the other. So we stopped competing with the best design tools and started directing them.

**70 of 70.** The measure's self-test plants 70 named faults in broken pages. It catches every one and stays quiet on a clean page.

One judge's eye is a limit of these tests, and we say so. Every number, how it was taken and what is not yet established is in [EVALS](EVALS.md). Run the same request with and without it, or beside another skill: every run leaves receipts, so the comparison is measured, not argued ([how](skills/pomeranian/optional/evals.md)).

## Why we built it

Agents will soon build most of the world's software. The products people keep will be the ones where someone cared about the person using them.

Coding agents build front ends in minutes, and they miss the moments people feel: the answer behind a form, the choice nobody needed, the press with no sign it worked. The decisions behind those moments were never written down. **We wrote them down**, handed the art to the tools that do it best, and check the result in a browser instead of trusting the code. Pomeranian makes that care repeatable, on a new product or on one that already exists.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING](CONTRIBUTING.md) says where things are and which checks a change has to pass.

## License

MIT. See [LICENSE](LICENSE). The Pomeranian picture is from [Thiings](https://www.thiings.co/things/pomeranian) and is not covered by the MIT License.
