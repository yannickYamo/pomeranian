# Delight and motion: what is earned, and the values

This file is which moments are earned, what may move, at what values, and how it holds
under reduced motion. The craft of a single animation (press
scale, origins, interruption, springs, gestures) belongs to the motion skills: read `emil-design-eng`,
`animate`, `choreograph` and `gestures`. This file cites them rather than restating them.

## 1. Motivators first

Before any delight is planned, write what the customer wants in three lines:
- **Functional:** what they need done ("know what I can still spend this week").
- **Personal emotional:** how they want to feel ("in control, not judged").
- **Social emotional:** how they want others to see them ("a good host").

When the emotional ones are hard to find, list what frustrates them today: "it's easier
to let you know what frustrates me." The lines go in the brief, and every moment
below traces back to one of them.

## 2. The delight plan

Delight is joy plus surprise, and it comes three ways: remove friction, anticipate a
need, exceed an expectation. Sort every planned moment:

| Kind | Serves | Example | Share |
|---|---|---|---|
| **Low** | a functional need | a refund in two clicks instead of a form | about half |
| **Deep** | a functional and an emotional need at once | tabs moved aside, never closed | about two fifths |
| **Surface** | an emotional need only | a year-end recap | one or two moments a product |

- **Start where the customer feels worst** (an error, a wait, an empty start) and remove
  the friction there. "Feel bad in the same way that customers feel bad."
- **Ask what a person would do.** "If my product was a human, how would the experience
  be better?"
- **Anticipate, then hand control back.** Apply the coupon, fill the date, and show it
  was done so it can be undone. "You don't have to do anything, but you will know."
- **Celebrate only what was earned:** a goal met, a first success, never a routine save.
  "If it doesn't bring any value, then don't do it." Points and streaks only
  when the user wants a habit and only the core use earns them.
- **Make moments worth sharing easy to screenshot:** the result whole on one phone
  screen, the product recognisable in it.
- **Check it is welcome in the worst situation** the customer could be in: grieving,
  failing, in a serious meeting.
- **Plan for it wearing off:** a surface delight changes over time or appears rarely.
- **Keep something familiar** in a surprise: with nothing known in it, it unsettles.
- **One voice** across the app, its emails and its page.
- **Fit play to the tool.** Play belongs in tools for making and exploring; where
  precision matters, a quirk gets in the way.

## 3. Micro-interactions, only where earned

A micro-interaction ships only when it is tied to a motivator from section 1 or to a
moment in the plan. Then:
- **At most one show-piece per screen.** The rest move plainly.
- **Never on a screen used all day** unless it makes the work faster.
- **Name the feeling of the moment** ("light and airy") before designing it, and nail the
  quality the category cannot do without before any polish.

The craft people feel without seeing it:
- **Forgive near-misses:** a typo still finds the thing; the submenu's diagonal is in
  `screens.md` section 14.
- **Accept loose input:** "2d", "next fri", a month when that is all they know.
- **Ask only when something would be lost.** Edits save themselves; closing a new,
  unsaved thing asks.
- **A peek over the page beats a new page.**
- **Precompute what people open next,** and shorten the steps to the moment the product
  shows what it is for.
- **Optimistic where it is safe** (`screens.md` section 10).
- **Before it ships,** click through every state with real data and walk each key journey
  from where the customer starts, logging blocker, friction or nice touch. "Good enough is not enough. It's mediocre." "Things that are more
  beautiful increase trust."

## 4. What may move

Motion needs a job: it answers a press, shows where something came from or went, keeps
the eye on a change, or shows a physical thing. The few things that move are noticed
because the rest is still.

| How often it is seen | What it gets |
|---|---|
| A hundred times a day, or from the keyboard (command menu, list navigation, a tab's content) | Nothing. It appears |
| Tens of times a day (hover, rows, a busy menu) | A tone step, or the shortest row below |
| Now and then (a dialog, a sheet, a toast) | The standard values |
| Once (the first answer, completion, a public page's first screen) | Room to be felt |

What moves, for every file of this skill, is this one list. **With character:**
1. **Entrance**, choreographed once: the hero, then the figure, then the action.
2. **The value moment:** the device reaches the value (the jar fills, the number rolls).
3. **The trust moment:** done is shown (a check, a stamp, the money arriving), where the
   customer's proof and peak moments are (`customer.md` section 4).
4. **The touch:** press feedback and a hover that answers at once.

**Plainly:** the standard component transitions.

5. **A scene's ambient loop**, on a public page only (`visuals.md`): one story, a pause
   control, stopped off screen, still under reduced motion.

**Nothing else.** On a screen used all
day, only the touch and a moment that speeds the work move; the world lives in the
drawn working element, never in an added effect (`tools.md`, "Signature").

## 5. The values

One table, held by the tokens in `assets/tokens.css` and by `scripts/measure.mjs`.

| What moves | Duration | Why |
|---|---|---|
| Press feedback, tone step | 100 to 160 ms (`--dur-press`) | The press must feel heard before the finger lifts |
| Tooltip, small popover | 125 to 200 ms (`--dur-fast`) | Small things travel little |
| Menu, select, dropdown | 150 to 250 ms (`--dur-base`) | Opened often; any longer and it is waited on |
| Dialog, drawer, sheet | 200 to 300 ms (`--dur-slow`) | The ceiling for one component in product UI, so the screen never feels late |
| Large sheet, toast | up to 400 ms (`--dur-overlay`) | They cross most of the screen; the stated exceptions |
| A stagger step | 30 to 80 ms (`--stagger`), only the first handful | A wave, not a queue |
| A whole sequence in a tool (stagger, entrance) | ends inside 450 ms | The answer is readable before a person would act |
| Anything in a tool | never over 500 ms | Past this it reads as broken; the script warns here |
| A public page's first screen, seen once | 500 to 600 ms, steps of 100 to 150 ms | Seen once, it has room to be felt; the script only notes it |

- Leaving is faster than arriving, by about a fifth.
- Curves: `--ease-out` to arrive and leave; `--ease-in-out` for what moves while on
  screen; the browser's `ease` for hover and colour only; `linear` for constant motion
  (a spinner, progress). Never ease-in on an interface: it starts slow, so the product
  looks late.
- Springs for what the finger holds or can interrupt, as damping ratio and stiffness
  (Material 3, the `--spring-*` tokens). A tool uses the standard set, with little or no
  bounce; the expressive set is for play and public pages.

## 6. Feel

The rules of feel (press scale, never from `scale(0)`, origin at the trigger, tooltip
warm-up, hover on what stands still, interruptible transitions over keyframes, a leaving
thing giving up its room) belong to the motion skills: `emil-design-eng` for the details,
`animate` for one animation, `choreograph` for several, `gestures` for drag and sheets.
House rules on top:
- Move `transform` and `opacity` only; never `width`, `top`, `margin` or `transition: all`
  (`animation-performance`).
- Blur, masks and animated shadows only as a public page's one signature move, and only
  if the frames hold on a throttled processor; never in a tool.
- A number changing rolls to its new value in place (NumberFlow). Motion happens once: a
  redraw does not replay an entrance.
- A spinner or skeleton waits 150 to 300 ms before it shows, then stays at least 300 ms,
  so a fast answer never flashes one. [Vercel]
- A theme switch runs no transitions. A loop pauses off-screen; anything playing by
  itself for more than 5 s has pause, stop or hide. [Vercel]
- Hover effects only under `@media (hover: hover) and (pointer: fine)`.

## 7. Reduced motion

With reduced motion on:
- nothing moves across the screen, scales, loops or plays by itself; no parallax;
- nothing waits on an animation: every state is reached at once;
- a fade of opacity or colour of 150 ms or under, with no delay, may stay, because it
  explains a change without moving anything.

This overrides the specialist skills' examples, which keep a fade at full length. A
project may be stricter and switch everything off, as the block in `assets/tokens.css`
does. The measure script fails movement and endless animation it sees after load; motion
started by a hover, a press or a scroll is checked by hand.

## 8. Which library

- **Default:** CSS transitions on the tokens. Ready-made component motion from
  `transitions-dev`, tuned with `transitions-polish`.
- **One motion library per project,** added only for a layout change, a gesture, a
  timeline or scroll-linked motion, never for a hover: Motion (`motion/react`, or
  `motion-v` for Vue) in a React or Vue product; GSAP for a public page with timelines
  and scroll; anime.js v4 for a small page with no framework.
- Anything else (lists, view changes, a designer's file, video): `tools.md`.

## 9. Before it ships

- Read its film (`measure.mjs --film "<press>"`, or `scroll`), frame by frame: is the
  origin right, does anything overshoot, jump or flash? A still cannot show it.
- Interrupt it half-way. Does it turn round, or snap?
- Use it twenty times. Is it still welcome?
- Turn on reduced motion.
- Throttle the processor four times: does it hold its frames?
- Anything random takes a fixed seed, so every run and film draws the same frames.

Then `review-animations` on the diff.
