# Pomeranian

### Give your coding agent a product designer.

[![CI](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml/badge.svg)](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Pomeranian is a product design skill for coding agents.**

It identifies what people need to do in your app and helps your agent design the interface around that task. For example, someone booking equipment can see the next available time and reserve it without filling out a form first.

Pomeranian works with design skills such as Taste and Impeccable. It tests the interface in a browser at desktop and phone widths and flags problems such as overlapping dialogs and repeated labels. If your coding agent supports subagents, a second agent reviews the result independently.

It is open source and works with Claude Code, Codex, Cursor and any coding agent that reads skills.

<p align="center"><img src="assets/pomeranian.png" alt="A small, fluffy orange Pomeranian, smiling" width="160"></p>

<p align="center"><a href="assets/before-after.mp4"><img src="assets/before-after.jpg" alt="Two landing pages for the same bike repair service: the one a plain agent made from one prompt, behind, and the one built with Pomeranian from a full brief, in front" width="820"></a></p>

<p align="center"><b>One bike repair service, two builds.</b> Behind: a plain agent, given one line. In front: Pomeranian, given a detailed design brief.</p>

<p align="center"><a href="assets/before-after.mp4"><b>Watch the 20-second film</b></a> · <a href="#install">Install</a> · <a href="#ask-for-what-you-want">Examples</a> · <a href="#how-it-works">How it works</a> · <a href="#results">Results</a></p>

## Why we changed the equipment booking form

We gave two coding agents the same one-line request for an equipment booking page. The version built with an early version of Pomeranian passed every automated check across 12 interface states. The version built without it failed five checks involving target size, contrast and keyboard focus.

Yet it was easier to book equipment on the second page. You could see the next available time and select **Book** immediately. On our page, you had to complete a three-step form just to find out when the equipment was free.

We changed Pomeranian to identify what users need to know before they can act. On the next run, the page showed the next available time, the location and a countdown alongside **Book**. Booking took one click, and the page passed the checks in both light and dark mode at desktop and phone widths.

The automated checks caught accessibility issues, but they didn’t tell us how much work it took to make a reservation. [See the experiment](EVALS.md#one-line-in-a-page-out).

## Already using a design skill? Keep it.

Pomeranian tells design skills such as Taste, Impeccable and frontend-design who will use the page and what they need to do. It then checks whether users can complete that task in the finished interface.

| Your design tools bring | What Pomeranian adds |
|---|---|
| Typography, colour, composition and motion | **A design direction based on the people using the product** |
| Screen and component design | **What users see first, based on who uses each screen and how often** |
| Specialist skills for each part | **The right tool for each part, with the reason** |
| Visual refinement | **Browser measurements across the whole journey** |
| A polished first draft | **The clutter no one needs, found and removed** |
| Their own critique | **An independent review, when your agent supports subagents** |
| Generated interfaces | **A structured result your CI can verify** |

## Install

**Claude Code**

```
/plugin marketplace add yannickYamo/pomeranian
/plugin install pomeranian@pomeranian
```

**Codex, Cursor, Gemini CLI and other agents**

```bash
git clone https://github.com/yannickYamo/pomeranian
node pomeranian/skills/pomeranian/scripts/install.mjs --to ~/.agents
```

Use `--to ~/.codex` for Codex only, or `--to ~/.claude` for Claude Code. Run it again after `git pull` to update.

**Turn on browser measurement.** With Node 22 or later and Chrome, run `npm install` once in the installed `skills/pomeranian` folder. There is no account, and it never connects a service or uses a paid tool unless you ask.

**Optional: use it for every front-end task.** Add two lines to your project's `CLAUDE.md` (Claude Code) or `AGENTS.md` (other agents):

```markdown
- Any change people will see (a screen, a page, a component, its motion): use the pomeranian skill before writing code, and let it drive.
- To judge a front end that already exists, ask pomeranian to evaluate it: it reports and changes nothing.
```

### Your first request: a review

Point it at something you already have. **It changes nothing**, so you see how it judges before it writes a line:

> Use Pomeranian to review our homepage as a first-time customer. Tell me the three changes that matter most. Don't change anything yet.

## Ask for what you want

Talk to your agent the way you would talk to a designer. **Say what is wrong, and let it find the fix.**

| You want to | Ask |
|---|---|
| **Calm a busy dashboard** | "Our support team can't see which customers need attention. Redesign the dashboard without losing any information." |
| **Fix a checkout people abandon** | "Half our customers abandon checkout. Find what is in their way and make it easier to finish." |
| **Build something unmistakably yours** | "Build a running app for people training for their first marathon, phone first. Give it an identity of its own." |
| **Start from nothing** | "Build a booking app for a team that shares expensive equipment. Make finding the next free slot effortless." |
| **Find what is wrong first** | "Walk through our app at https://example.com as a first-time customer. Where do you get stuck, and what would you fix first? Don't change anything." |

After making changes, Pomeranian explains how to undo them and lists any assumptions or decisions it needs you to confirm.

## What the people using your product get

- **Key information at a glance.** For example, a billing page shows “You owe €78” and a transit app shows “Arrives 9:46.”
- **One clear action per screen.** What they rarely need is folded away, never deleted.
- **No blank start and no tour.** They see their data, or a ready example they can change.
- **Immediate feedback.** Controls respond visibly when pressed, and the layout stays in place as data loads.
- **Layouts for common problems.** The design accounts for empty results, slow connections, errors, long names and small screens.
- **Checked for accessibility.** Contrast, target sizes and keyboard focus are checked against WCAG 2.2 AA.
- **A product that looks like itself.** Cover the logo and it's still yours. The tenth screen follows the first.
- **Usable by agents too.** Every main action has a route in code, and an agent can reach every state by role and name.
- **Feedback on changes.** Users can see when a value changes and undo actions such as deleting an item.

## Why your agent needs a designer

Asking an agent for a “clean, modern” interface leaves an important question open. Should someone booking equipment see a form first, or should they see when the equipment is available?

What makes a product good is a set of decisions nobody writes down: what comes first for this customer, what the product decides on their behalf, and when to stop adding. The teams people love make them on purpose. Linear asks before you close an issue you have just started. Wise shows the money arriving. Square tuned one animation until servers in a busy restaurant stopped hesitating before their next tap.

**Pomeranian makes those decisions before anything is drawn**, then hands the look to the tools that do it best.

## How it works

You see the finished front end. Behind it:

1. **The customer.** Who it's for, what hurts, what they came to do, how you will know they got value. Each question comes with a suggested answer; press Enter and it stands.
2. **The screens.** Each screen's jobs are ranked by who comes and how often. That decides what users see first, what stays within reach and what can go.
3. **The look, by a design lead.** Impeccable for a product screen, Taste for a public page, started as its own agent with the customer and the journey. It runs its whole process: its own alternatives, the direction and the build. Pomeranian checks that the journey it built is the one decided, with the main action always in view.
4. **Built from exact pieces.** Your components first. For each effect, motion or face, Pomeranian names the piece inside the tools that makes it: a React Bits component, a transitions.dev recipe, a Fontshare typeface, with the line that brings it in.
5. **Measured in a browser.** The journey at desktop and phone width, state by state, and the presses and seconds to the outcome. Each moment proves it shows what the product's data says, not only that something appeared. On a redesign, no figure, word, test hook or working control may go missing, and no figure may end up beside another label.
6. **Reviewed.** The design tools' own critics polish the built screens. Then a fresh agent gives the verdict: ship, or not yet with at most three blockers.
7. **Handed over.** What it changed and how to undo each change, what it assumed, and the decisions that still need your input. Each new screen's patterns go into your `DESIGN.md`, so the next feature starts from them.

A one-line fix gets the fix, the measure and the review, not the whole path. Ask for `quick` on a prototype, `standard` for a new screen (the default) or `thorough` before a release.

### Who does what

**You bring what only you know. Pomeranian drives the rest:** the journey, where every feature goes, which design lead and tools run, the measure and the review. An agent that builds the page itself and calls Pomeranian only at the end gets a review, but not the design.

- **What it is for and who uses it,** rather than build steps.
- **What must stay:** your design system, brand, components or `DESIGN.md`.
- **Your real assets:** the words, the logo, the photos, a 3D model. It places, lights and moves them. Without them, or an image generator, the art is drawn in code, and it shows.
- **The bar:** two or three sites at the level you want.
- **Permission up front** to install packages, download and generate images. A run started by another agent cannot stop to ask.

What your product says (a figure, a status, a claim) stays yours. It never removes or rewords one without asking.

## The tools it briefs

| The job | The tool it reaches for |
|---|---|
| Your controls | Your own components first; else shadcn on Base UI and the kit's blocks |
| A product screen's direction and polish | [Impeccable](https://github.com/pbakaus/impeccable) |
| A public page's direction | [Taste](https://github.com/Leonxlnx/taste-skill) |
| Type | [Fontshare](https://www.fontshare.com) and Google Fonts, the exact face named with its licence |
| Motion | [Motion skills](https://github.com/emilkowalski/skills), [Motion](https://motion.dev), [GSAP](https://github.com/greensock/gsap-skills), only where motion helps the person |
| A signature moment | Paper Shaders, React Three Fiber, GSAP scroll scenes, [Meng To's effect recipes](https://github.com/MengTo/Skills) found by what the moment needs; [GetLayers](https://www.getlayers.ai) and [HorizonX](https://horizonx.so) when you connect them |
| The scroll moment of a showcase | [Scrolltide AI Studio](https://github.com/scrolltide/ai-studio-skill): the one pattern or shipped build the journey's moment needs, in your direction |
| How something works | [Visualize](https://github.com/Aaryan1524/Visualize): a what-if to try or a guided lesson, on a running model with its sources |
| A teaser of one screen | [UI Wireframe Reveal](https://github.com/willdphan/willphan-skills): the screen's wireframe draws itself, its pieces rise as glass, and it ends on the real UI |
| A launch or explainer film | [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar): the style that agrees with your world, your product's story |
| A name or an idea left open | [antialgorithm](https://github.com/mankidev/antialgorithm): away from the first pick, for a reason from your customer |
| Charts that move with the data | [Evil Charts](https://evilcharts.com): animated Recharts in your shadcn theme, the form still chosen by the dataviz guide |
| A screen where an agent works | [affect UI](https://www.affectui.com)'s free agent pieces (a tool call, an approval, what changed) and [libraries.dev](https://libraries.dev)'s model waits |
| A React Native or Expo app | [beUI Native](https://beui.dev/react-native) touch components, with motion decided by the Expo animation skill |
| How the browser does it now | [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance), before each dialog, menu, form or scroll effect |
| The last 10% | make-interfaces-feel-better; Vercel's [Web Interface Guidelines](https://github.com/vercel-labs/agent-skills) read against the changed files, and its React rules on a React build; on a screen people work in, Grant Evans's [deslop-ui](https://github.com/gwevans/skills) list: delete what no one needs in order to act |
| Proof | `measure.mjs` in a real browser, scrolled like a visitor, first load timed on a slow phone, the usual marks of a generated screen counted |

Charts, illustrations and product films too. It installs nothing from outside your project unless you allow it. Every tool, with when to use it and when not to, is in [`tools.md`](skills/pomeranian/references/tools.md).

**Your words pick the tools.** The more precisely you describe what you want to see, the more of the right tools it calls:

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

**The reviewer still said not yet, and said why:** the bike crosses the headline mid-scroll, and the page promises text messages while it only asks for an email. The next round starts from those two fixes. `route.mjs --effects` lists every effect it knows by name.

Use `route.mjs --find` to search for a component or effect by description.

```
$ route.mjs --find dithering animation on text
react-bits: React Bits DitherVeil
    use: npx shadcn@4.24.1 add https://reactbits.dev/r/DitherVeil-TS-TW
    is: A 1-bit dithered photo the cursor burns through to full colour, knitting back cell by cell.
paper-shaders: effect: dithering
    not: under small text
```

## Measure any page

The measure works on its own, on any stack:

```bash
git clone https://github.com/yannickYamo/pomeranian
cd pomeranian/skills/pomeranian && npm install
node scripts/measure.mjs https://your-site.example
```

It checks the page at desktop and phone width, exits with status 1 if a check fails, and ends with the one thing to do next. `--steps <file>` walks a journey state by state; `--agent-walk` proves an agent can use it by role and name alone. To run it on every pull request, see [`ci.md`](skills/pomeranian/optional/ci.md).

**The kit.** 20 proven React pieces on top of the basic controls: a figure that rolls, a submit that shows progress then a check, an undo with a draining ring, a streaming AI reply, a tool approval, a data table, a settings page that survives a dropped connection. Each has every state designed and is measured in CI in light and dark. See the [kit's README](kit/README.md).

**Calling it from a pipeline or another agent?** It takes a seven-line hand-off, never waits on a person, and returns a verdict with receipts your system can check: [`integrate.md`](skills/pomeranian/optional/integrate.md).

## Results

**A live monitoring dashboard, rebuilt in 51 minutes.** Nine states at desktop and phone width, **zero failures** in the final measure. It asked the owner nothing and listed eleven assumptions instead. **The independent reviewer found nine defects the builder had missed**, among them rows that reordered during live updates and a retry that lengthened its own wait. All nine were fixed.

**One press to book.** After the change to how it decides the first screen, a fresh agent with only the skill and a one-line request opened on the next free slot. Booking took one press.

**All 70 planted faults caught.** The measure's self-test breaks pages in 70 named ways. It catches every one and raises nothing on a clean page.

**Picked blind on 5 of 6 pages.** One person used pairs of working apps, sides shuffled and unnamed, built from the same one-line request with and without Pomeranian. Pomeranian was picked on 5 of 6 single pages and on most products people work in all day. Against Taste working alone it won both consumer phone apps, for simplicity and identity, and lost a landing page and an order desk on the art. **That is why it now briefs the design tools instead of drawing the art itself.**

Every number, how it was taken, who judged and what is not yet established is in [EVALS](EVALS.md). **Compare it yourself:** run the same request with and without it, or beside another skill. Each run leaves its measure and verdict on disk ([how](skills/pomeranian/optional/evals.md)).

## Why we built it

We built Pomeranian after seeing how often a polished interface made a routine task harder than it needed to be.

A form can hide the information someone needs to make a decision. A button that gives no feedback can leave them wondering whether to press it again. We wrote down how we review those interactions and gave coding agents a way to test them in a browser.

**Pomeranian gives AI product design judgment**, on a new product or on one that already exists.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING](CONTRIBUTING.md) says where things are and which checks a change has to pass.

## License

MIT. See [LICENSE](LICENSE). The Pomeranian picture is from [Thiings](https://www.thiings.co/things/pomeranian) and is not covered by the MIT License.
