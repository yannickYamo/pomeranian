# Pomeranian

Pomeranian is how good product teams design, written down so a coding agent can follow it. It starts from your customer, puts the answer they came for on the first screen, keeps the choices few, and earns their trust in the details. Then it checks the result in a real browser, has someone who didn't build it decide whether it ships, and hands you a finished app.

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

To run it as its own agent, use `agents/pomeranian.md`: copy it to `~/.claude/agents/` in Claude Code, or give its text to your orchestrator as the front-end agent's instructions.

Needs Node 20 or later and Chrome. No account and no network calls of its own.

## Use it

Talk to your agent the way you would talk to a designer:

> Build the phone app where our customers place an order.

> Make our onboarding feel like Linear's. Keep our colours.

> Our admin console is overwhelming. Make it calmer.

That's all. It decides the rest and tells you what it assumed. Layout and the wording of a confusing label are its calls, so it fixes them instead of asking. What your product says (a figure, a status, a claim) is yours: it never removes or rewords one without you.

**From another agent.** Give it the request and the project folder. It never stops to ask a person. It returns, in this order:

- a ship verdict, from a reviewer that didn't build the app;
- desktop and phone screenshots;
- what the customer now gets;
- the few decisions only an owner can make (your brand, your product's real name, the words you use with customers), each already built on a sensible default;
- what it decided for you, each easy to undo;
- anything it could not verify, and why;
- what it assumed.

The calling agent decides whether to ask its human. A new app takes about 20 minutes. Ask for `quick` on a prototype, `layout` for a calmer, tidier pass on a screen you already have, or `thorough` before a release.

## What good looks like

These are the ideas Pomeranian builds on. Each one comes from a team whose product people love, and each one is checked on every app it builds.

- **Start from the customer, not the screen.** Who arrives, from where, wanting what, and what could stop them. An occasional customer wants one press and reassurance. Someone working under pressure wants the next task and the facts behind it. Someone managing money wants totals that add up. The answer sets what comes first, how dense the screen is, and how it feels.
- **The answer first, in their words.** The first screen shows what they came for: "You owe €78", "Your order arrives 9:46", "£2,775 still to come in". When it needs their input, it starts from a sensible guess and updates as they change it. Nobody fills in a form to earn an answer.
- **The product absorbs the complexity.** Like reordering a favourite: one press, and everything the product could decide is already decided. What's left on screen is only what the customer alone can choose. Then it shows progress in their terms ("Arrives in 3 min"), not the system's.
- **Fewer choices, not less information.** One recommended action, with the facts that make it trustworthy beside it. At most three options in view. Each fact once per screen. Everything else is one press away.
- **Detail that earns trust.** Motion where it proves something happened (the money arriving), keeps their work safe (a draft kept, an undo), answers a press at once, or marks a moment they earned. Everything else stays still.
- **Brand before screens.** It builds in your design system. With none, it makes a small identity first: a name and mark, a type pair, colours drawn from the feeling of the moment, and one element only your product has. It follows what the best current apps in your category do, then adds character on top.
- **Only ship what you'd ship.** Nothing broken, the answer on the first screen, one clear action, nothing that looks generated. If it could be mistaken for a template, it isn't done.

## What your customers get

- **A first screen that answers.** No blank starts and no tour of tooltips. On their next visit, they're right where they left off.
- **Speed they can feel.** Every press answers at once, nothing jumps while they read, and their data never waits behind a spinner.
- **No screen left to chance.** The empty page, the slow load, the error and the phone each get a design.
- **Usable by everyone.** Contrast, target sizes and keyboard use meet the accessibility standard (WCAG 2.2 AA).
- **Your brand, not a template.** From an example, it takes how the page works, never the other company's look.

## How it works

You see a finished app. Behind it, on every build:

1. **The customer card.** It infers who the customer is, their moment, the progress they want, what worries them, and the habit to beat. It writes the card down and never asks you for it.
2. **The shape.** It sketches two or three layouts in a few lines and keeps the one with the fewest presses to the outcome.
3. **Brand, then look.** The look goes to the best design skill you have installed, like [Impeccable](https://github.com/pbakaus/impeccable) or [Taste](https://github.com/Leonxlnx/taste-skill). It hands over the facts, the shape and the brand, so they style the right app instead of guessing at one. The final polish and motion go to [Emil Kowalski's skills](https://github.com/emilkowalski/skills).
4. **Measured in a browser.** It walks the whole journey at desktop and phone width, checks every state once it has settled, and counts the presses and seconds to the outcome. On a redesign, it checks that no figure or test hook was lost, and flags any missing label for a look.
5. **One fresh reviewer.** A reviewer that didn't build it walks it as the customer, logs every moment of friction, and says ship, or not yet with at most three blockers. The blockers get fixed before you see anything. The verdict says what it did not cover. Anything you catch that the reviewer missed becomes a check the next reviewer makes.
6. **Handed over with what to watch.** You get the moment that shows a customer got value, the event to record, and a 15-minute test with three real customers.

Time and tokens are part of the product. It reads only what the job needs, looks at screenshots where they decide something, waits on a slow screen once rather than for every picture, and runs one review pass. Ask for more pictures than the job needs and it tells you the cost and does the smaller set first.

<details>
<summary>Under the hood</summary>

<br>

| Part | What it holds |
|------|---------------|
| [Customer first](skills/pomeranian/references/customer.md) | Who it's for, the one press, trust moments, friction placed by consequence, words true at that moment |
| [Product UI](skills/pomeranian/references/outcome-first-rules.md) and [public pages](skills/pomeranian/references/web-pages.md) | Answer first, figures, charts, menus, opinion, delight; landing, pricing, sign-up, first run |
| [Defaults](skills/pomeranian/references/defaults.md) | What each kind of page must have, tokens, scales, the states every component ships with |
| [Laws](skills/pomeranian/references/laws.md) | Doherty, Fitts, Hick, Von Restorff, Gestalt, Tesler and Peak-End as thresholds a browser can check |
| [Motion](skills/pomeranian/references/motion.md) | Where it must move, values, curves, reduced motion |
| [Toolbox](skills/pomeranian/references/toolbox.md) | Brand before screens, and which installed skill does which part best |
| [From a reference](skills/pomeranian/references/from-a-reference.md) | What the reference makes easy, captured and built in your brand |
| [Reviewer briefs](skills/pomeranian/assets/reviewer-briefs.md) | The customer walk, the ship verdict, journeys, craft, hostile content |
| [Measuring script](skills/pomeranian/references/verify.md) | Contrast, targets, overlap, cut-off text, type off your scale, layout shift, focus, at every state of a journey; settled screenshots; what a redesign lost |
| [The agent](agents/pomeranian.md) | One line in, a verdict and the owner's open decisions out |

The script on a page that is fine until you press its button:

```text
== 1280 px ==
PASS no measurable law broken here

== 1280 px · result shown ==
FAIL text contrast under WCAG AA (1)
       - p#result "This result is too faint to read" is 1.67:1, needs 4.5:1
```

</details>

## Why not just ask the agent

Ask for "clean, modern and delightful" and you get the average of every app the model has seen: a form where the answer should be, ten options where one would do, motion everywhere or nowhere, a look nobody chose. What makes a product good is a set of decisions nobody writes down. What comes first for this customer. What the product decides for them. Which moments need proof that something happened. When to stop adding. Pomeranian writes those decisions down, and checks them in a browser instead of trusting the code.

## What's shown so far

- **Judged blind against the same agent without it.** Working apps were built from one-line requests: a job board, a support inbox, a monthly money view, booking, ordering, shared expenses. Pomeranian was picked most often where people work in the product. With brand before screens, it was picked on consumer apps too.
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
