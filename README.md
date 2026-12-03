# Pomeranian

Pomeranian is an art director and product designer for your coding agent, with the best design tools as its studio. Taste, Impeccable, the `animate`, `choreograph` and `gestures` skills, GSAP, shadcn and the rest each make one part of the art better than anything else. What none of them knows is your product: who the customer is, what they came to do, what the first screen must answer, which feature goes where. Pomeranian works that out, briefs each tool with it, and judges what comes back against the best products in your category.

The result is apps, websites and dashboards, for phone and desktop, that look like your product and nothing else, and work like the products people love: the answer on the first screen, few choices, every state designed, delight where the customer earned it. It checks everything in a real browser, has judges who didn't build it decide whether it ships, and hands you the finished front end.

Use it on its own, or plug it into a software factory as the agent that owns the front end: one line in, a ship verdict out.

[![CI](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml/badge.svg)](https://github.com/yannickYamo/pomeranian/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<p align="center"><img src="assets/pomeranian.png" alt="A small, fluffy orange Pomeranian, smiling" width="240"></p>

## Install

```bash
git clone https://github.com/yannickYamo/pomeranian
cd pomeranian/skills/pomeranian && npm install
```

Then put `skills/pomeranian` where your coding agent looks for skills, for example `~/.claude/skills/` for Claude Code or `~/.codex/skills/` for Codex. An agent that doesn't read `SKILL.md` skills can be told to read `skills/pomeranian/SKILL.md` before any front-end work.

To run it as its own agent, use `agents/pomeranian.md`: copy it to `~/.claude/agents/` in Claude Code, or give its text to your orchestrator as the front-end agent's instructions. For the optional fleet, copy the other three agents too (`pomeranian-direction`, `pomeranian-builder`, `pomeranian-judge`); the session running the skill starts them.

Needs Node 20 or later and Chrome. No account. It fetches a library or a skill only when a build needs it, and never connects a service, adds a hook or uses a paid account without you.

## Use it

Talk to your agent the way you would talk to a designer:

> Build the phone app where our customers place an order.

> Design the home screen of our running app, phone first, and make it unmistakably ours.

> Make our onboarding feel like Linear's. Keep our colours.

> Our admin console is overwhelming. Make it calmer.

That's all. It decides the rest and tells you what it assumed. Layout and the wording of a confusing label are its calls, so it fixes them instead of asking. What your product says (a figure, a status, a claim) is yours: it never removes or rewords one without you.

## Plugging Pomeranian in

Another system can drive it: an orchestrator, a software factory, a coding agent.

**Inputs**
- `PRODUCT.md`: who the product is for, what they come to do, the words they use.
- `DESIGN.md`: the design system or brand, if there is one.
- The brief's fields (`skills/pomeranian/assets/BRIEF.md`), as many as the caller knows. What is missing is inferred and listed as assumed.
- Copy and voice from the project's writing tool, if it has one, named on the brief's Copy line. Supplied words are final: Pomeranian places them and never rewrites them; a length that does not fit comes back as an open decision.

**Outputs**
- The built screens, with pictures at the widths they are used at.
- The review result: each step run, what it fixed and what it left, then ship or not yet.
- Open decisions, each with the default it took.
- What it decided, what it assumed, and what it could not verify.
- The same, machine-readable: the last block of the reply is JSON (`verdict`, `blockers`, `open_decisions` with `question`, `default` and `undo`, `assumed`, `not_verified`, `shots`, `measure_exit`).

An answered decision goes into `.pomeranian/rulings.md` in the project, and every later run honours it.

**Called by an agent, it never waits on a person.** It builds on the defaults and returns the decisions; the caller chooses whether to ask its human. Ask for `quick` on a prototype, `layout` for a tidier pass on an existing screen, `standard` (the default) for a new screen, or `thorough` before a release.

## What good looks like

These are the ideas Pomeranian builds on. Each one comes from a team whose product people love, and each one is judged or measured on every app it builds.

- **The best tool for every part, briefed with the context it lacks.** A tool told "make it beautiful" falls back on its defaults. Told who the customer is, what the screen must answer, what leads and what follows, and the one sentence of the product's world, it makes something only your product could have.
- **A world, not a theme.** One idea per product, found in the customer's life: the object in their hands, the place, the craft of their field. The idea carries the answer: the jar's level is the money left until Sunday. On a screen people work in all day, the world stays quiet: the type, the key figure, one mark.
- **Never the first idea.** The first idea is everyone's idea, and the category's own look is ruled out before anything is drawn. The direction kept is the one that carries the world and the answer.
- **Delight planned, not sprinkled.** From what the customer needs done and how they want to feel: mostly friction removed and needs anticipated, a few moments that do both, and a celebration only for something earned. Each is checked for being welcome in every situation, including a bad day.
- **Craft in the small things.** Menus that forgive a pointer moving diagonally, inputs that accept "next fri", edits that save themselves, a key for every frequent action, the whole journey walked with real data before it ships.

- **Start from the customer, not the screen.** Who arrives, from where, wanting what, and what could stop them. An occasional customer wants one press and reassurance. Someone working under pressure wants the next task and the facts behind it. Someone managing money wants totals that add up. The answer sets what comes first, how dense the screen is, and how it feels.
- **The answer first, in their words.** The first screen shows what they came for: "You owe €78", "Your order arrives 9:46", "£2,775 still to come in". When it needs their input, it starts from a sensible guess and updates as they change it. Nobody fills in a form to earn an answer.
- **The product absorbs the complexity.** Like reordering a favourite: one press, and everything the product could decide is already decided. What's left on screen is only what the customer alone can choose. Then it shows progress in their terms ("Arrives in 3 min"), not the system's.
- **Fewer choices, not less information.** One recommended action, with the facts that make it trustworthy beside it. At most three options in view. Each fact once per screen. Everything else is one press away.
- **Detail that earns trust.** Motion where it proves something happened (the money arriving), keeps their work safe (a draft kept, an undo), answers a press at once, or marks a moment they earned. Everything else stays still.
- **Brand before screens.** It builds in your design system and still gives the product a world inside it. With none, the chosen direction becomes a small identity first: a name and mark, the type pair, the world's palette, and the device only your product has.
- **Only ship what you'd ship.** Nothing broken, the answer on the first screen, one clear action, nothing that looks generated. A judge who didn't build it checks it against the best in its category, one named pass/fail check at a time, each answered from evidence; any blocking fail and it goes back.

## What your customers get

- **A first screen that answers.** No blank starts and no tour of tooltips. On their next visit, they're right where they left off.
- **Speed they can feel.** Every press answers at once, nothing jumps while they read, and their data never waits behind a spinner.
- **No screen left to chance.** The empty page, the slow load, the error and the phone each get a design.
- **Usable by everyone.** Contrast, target sizes and keyboard focus are checked against the accessibility standard (WCAG 2.2 AA).
- **A product that looks like itself.** Cover the logo and it's still recognisably yours. From an example, it takes how the page works, never the other company's look.

## How it works

You see the finished front end. Behind it, by default:

1. **The customer.** Six questions, asked once, each with a suggested answer; no answer keeps the suggestion. Who it is for, what hurts, what they came to do, how value is measured.
2. **The screens.** Each screen's jobs ranked by who comes and how often: what leads with no press, what is folded away, what is cut.
3. **The look.** The product's world in one sentence, and a direction from the tool that fits the surface ([Impeccable](https://github.com/pbakaus/impeccable) for a product screen, [Taste](https://github.com/Leonxlnx/taste-skill) for a public page). A second direction is yours to ask for.
4. **Built from proven parts.** Blocks and controls from the kit, measured in every state and themed by the product's tokens; motion from [Motion skills](https://github.com/emilkowalski/skills), [Motion](https://motion.dev) or [GSAP](https://github.com/greensock/gsap-skills) only where it earns its place. One tool per job, each with its reason.
5. **Measured in a browser.** The whole journey at desktop and phone width, every state once it has settled, the presses and seconds to the outcome. On a redesign, no figure, word or test hook may be lost.
6. **Reviewed.** The design tools' own critics read the built screens, their polish is applied, and someone who did not build it gives the verdict: ship, or not yet with at most three blockers.
7. **Handed over.** What it decided and how to undo it, what it assumed, what it could not verify, and the calls that are yours.

Teams that want more can add the optional run (`skills/pomeranian/optional/run.md`): directions from several tools in parallel, a builder fleet and two judges.

## Why not just ask the agent

Ask for "clean, modern and delightful" and you get the average of every app the model has seen: the same rounded cards, the same soft gradient, a form where the answer should be, ten options where one would do, motion everywhere or nowhere, a look nobody chose. Put ten of them side by side and they are one product. What makes a product good is a set of decisions nobody writes down. What comes first for this customer. What the product decides for them. Which moments need proof that something happened. When to stop adding. The best design tools fix the look, but only for the context they are given. Pomeranian makes those decisions, gives them to the tools that make the art, and checks the result in a browser instead of trusting the code.

## What's shown so far

- **Judged blind against the same agent without it.** Working apps were built from one-line requests: a job board, a support inbox, a monthly money view, booking, ordering, shared expenses. Pomeranian was picked most often where people work in the product. Against the strongest design skill working alone, it won both consumer phone apps on simplicity and identity, and lost a landing page and a work-in dashboard on the art. That is why the art now comes from the tools.
- **The answer comes first.** Asked for a page where an operator can see and book the next free slot, it opened on the answer: what, where, in how long, with one button to book it.
- **Correct without being asked.** Its reviewer finds the bugs a customer would hit before you see the app: a job sent twice, a total that left out the tip, an address dropped at checkout.
- **The checker is proven.** It catches all 30 defects planted in its test page and stays quiet on a clean one.

How each was measured, and what isn't established yet, is in [EVALS](EVALS.md).

## Why it exists

Most products lose people in small moments. A customer fills in a form before they see an answer, chooses between options they never needed, or presses pay without being sure what it will cost. After they press, nothing tells them it worked, so they check again or write to support.

The teams people love handle these moments on purpose. Linear asks before you close an issue you have just started, because losing it would feel worse than the interruption. Wise shows the money arriving, because customers didn't know their transfer was instant until they could see it. Square tuned one animation until servers in a busy restaurant stopped hesitating before their next tap.

Coding agents now build front ends in minutes, and they miss these moments, because the decisions behind them are rarely written down. Pomeranian writes them down and checks them in a browser, so an agent starts from what those teams learned. It runs as one small agent with one job, so a software factory can trust it with the front end.

## License

MIT. See [LICENSE](LICENSE). The Pomeranian picture is from [Thiings](https://www.thiings.co/things/pomeranian) and is not covered by the MIT License.
