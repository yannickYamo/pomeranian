# Motion: the rules and the values

The decisions, in the order they are made. The values are tokens in `assets/tokens.css`;
use the project's own tokens where it has them and never invent a neighbour. The craft of
one job is in the specialist skill named at the end of each section; this file is what
holds for every project.

## 1. Should it move at all
Motion needs a job: it answers a press, shows where something came from or went, keeps
the eye on a change, or shows a physical thing. If none of these, it does not move. The
few things that move are noticed because the rest is still; an interface where
everything moves has nothing to notice. An icon that changes meaning (a sidebar that
collapses, a fold that opens) may turn to show its new state.

| How often the user sees it | What it gets |
|---|---|
| A hundred times a day, or started from the keyboard (command menu, shortcuts, list navigation, the content of a tab) | Nothing. It appears. (A tab's indicator may slide; its content does not animate in) |
| Tens of times a day (hover, rows, a menu used constantly) | Almost nothing: a tone step, or the short end of the table below |
| Now and then (a dialog, a sheet, a toast, a step change) | The standard values below |
| Once (the first answer, completion, a public page's first screen) | Room to be felt: this is the peak and the end |

Where it must move: the four trust moments (`customer.md` section 4), proof, safety,
answer and peak. Build those first; most screens need nothing else.

**What moves, defined once for every file of this skill:**
- **With character:** the four signatures of the product's world (the entrance, the
  value moment where its device reaches the value, the trust moment, the touch;
  `art-direction.md` section 9) and the trust moments above. These are what people
  remember; an optional sound goes with the value and trust moments only.
- **Plainly, at the table's values:** the standard component transitions (a dialog, a
  sheet, a menu, a toast, a tab indicator).
- **Nothing else.**

Skills: `animate` and `choreograph` to build the trust moments, `find-animation-opportunities` to place motion, `remove-animations` when there is
too much.

## 2. The values

| What moves | Duration |
|---|---|
| Press feedback | 100 to 160 ms |
| Tooltip, small popover | 125 to 200 ms |
| Dropdown, select, menu | 150 to 250 ms |
| Dialog, drawer, sheet | 200 to 300 ms; up to 500 ms for a large sheet |
| Toast | 400 ms |
| A stagger step | 30 to 80 ms, the whole group inside 300 ms |

- Product UI stays under 300 ms; dialogs, drawers, sheets and toasts are the stated
  exceptions. A whole sequence in a tool ends inside 450 ms.
- A public page's first screen, seen once, may run entrances of 500 to 600 ms with steps
  of 100 to 150 ms.
- Leaving is faster than arriving, by about a fifth.
- Which curve:
  - arriving or leaving the screen: ease-out, a strong one, `cubic-bezier(0.23, 1, 0.32, 1)`;
  - moving or changing shape while staying on screen: ease-in-out, `cubic-bezier(0.77, 0, 0.175, 1)`;
  - hover and colour: the browser's `ease` is enough here, and only here;
  - constant motion (a spinner, a marquee, progress): `linear`;
  - ease-in: never on an interface. It starts slow, so the product looks late.
- For movement the built-in CSS curves are too weak; use the tokens.
- A spring for anything the finger holds or that can be interrupted mid-way: little or
  no bounce in a tool (0 to 0.2).
- Springs by what they move, as damping ratio / stiffness (Material 3; tokens
  `--spring-*`). Effects (opacity, colour): damping 1.0, never a bounce; a curve is as
  good. Spatial, fast for small things and slow for large ones: standard fast 0.9/1400,
  default 0.9/700, slow 0.9/300; expressive (play, a public page) fast 0.6/800, default
  0.8/380, slow 0.8/200. A tool uses standard.

## 3. Nine rules of feel
1. **Press.** Every pressable thing scales to 0.97 while pressed (0.95 to 0.98),
   160 ms, ease-out. The interface must feel as if it is listening.
2. **Never from nothing.** Nothing enters from `scale(0)`. Start at 0.95 (never under
   0.9) with opacity 0.
3. **Tooltips.** The first one waits (600 ms) so it does not open by accident. Once one
   is open, its neighbours open at once, with no delay and no animation.
4. **Fast.** See the table. When in doubt, shorter.
5. **Hover on what stands still.** The hover is listened for on a parent that does not
   move, and the child moves. If the thing under the pointer moves away from the
   pointer, the hover flickers.
6. **Ease-in-out for what moves on screen.** A thumb sliding, a tab indicator, a card
   changing place.
7. **Stagger, do not queue.** A group arrives as a wave: 30 to 80 ms apart, the whole
   inside 300 ms, the steps not all equal (`--stagger` is the middle value: shorten
   the later steps), only the first handful staggered, order by
   importance. One entrance per container: a panel that slides in does not also stagger
   its children. Never on a menu, a list or anything opened many times a day. Nothing
   waits to be pressed while a stagger plays.
8. **Ease-out to enter and to leave.**
9. **A moving knob stretches.** The thumb of a switch, or the pill of a segmented
   control, stretches along its direction of travel by up to 12% at mid-travel and is
   back to its true size at rest, on the ease-in-out curve. No stretch under reduced
   motion. (A press-and-stretch variant, the thumb widening toward where it will go
   while held, is another good choice; one or the other in a product, not both.)

## 4. What makes it feel right
- A popover, menu or tooltip grows from the thing that opened it
  (`transform-origin` at the trigger). A dialog does not: it stays centred.
- Name the properties. Never `transition: all`.
- Move `transform` and `opacity`: with `filter` they are what the compositor can run
  without the main thread. `clip-path` and a measured height (an accordion) are allowed
  but cost a paint or a layout, so keep them small and short. Never `width`, `top`,
  `left`, `margin`, `padding`.
- Blur, masks and animated shadows are effects, not movement. `impeccable` reaches for
  them on a public page that wants to be extraordinary; that is allowed there, as the
  page's one signature move, if the frames hold on a throttled processor. In a tool
  they are not used. A layered shadow is never animated: fade a pseudo-element that
  carries the second shadow.
- A crossfade that still looks wrong after tuning: add a 2 px blur for its duration.
- Anything the user can interrupt uses a transition or a spring, which can turn round
  from where it is. Keyframes are for what plays through.
- A thing that leaves stops taking up room at once, so its neighbours close the gap
  while it fades (in Motion, `AnimatePresence mode="popLayout"`).
- The parts of one component share one duration and one family of curve. A drawer that
  opens in 500 ms and resizes in 200 ms reads as two objects.
- Holding is slow where the user is deciding, release is fast: a hold-to-confirm fills
  over 2 s linear and lets go in 200 ms.
- Hover effects only where there is a pointer that hovers:
  `@media (hover: hover) and (pointer: fine)`.
- Predetermined motion of `transform` and `opacity` in CSS, which keeps running on the
  compositor while the page is busy. Dynamic or interruptible motion in JavaScript.
- `will-change` only on the thing that jitters, and removed after.
- A number changing counts to its new value in place; it does not flash (NumberFlow).
- Motion happens once. A redraw does not replay an entrance.
- A view leaves the way it came in: slid down from the top, it slides back up, never
  sideways. [Apple HIG]
- A spinner or skeleton waits 150 to 300 ms before it shows, then stays at least 300 to
  500 ms, so a fast answer never flashes one. [Vercel]
- A theme switch runs no transitions. A loop or video pauses off-screen, and anything
  that plays by itself for more than 5 s has pause, stop or hide. [Rauno Freiberg, Vercel]
- A gesture answers the instant the finger moves, and animates only past its threshold.
  A light action may fire during a swipe; a destructive one only on release. [Freiberg]
- A thrown thing keeps its momentum and angle, and bounces by its weight. [Freiberg]
- While dragging, text selection is off and the rest is inert; every gesture has a press
  or keyboard way to do the same. [Vercel]

Skills: `animate` (one animation, decided in order), `choreograph` (several things at
once), `gestures` (drag, swipe, sheets), `emil-design-eng` (the details),
`review-animations` (a diff), `improve-animations` (a codebase),
`animation-performance` (dropped frames), `transitions-dev` (ready-made CSS).

## 5. Reduced motion
With reduced motion on:
- nothing moves across the screen, nothing scales, nothing loops, nothing plays by
  itself, no parallax;
- nothing waits on an animation: every state is reached at once;
- a short fade of opacity or colour (150 ms or under) may stay, because it explains a
  change without moving anything.

A project may be stricter and switch everything off (the block in
`assets/tokens.css` does). This is the house rule and it overrides the
specialist skills' examples, which keep a fade at its full duration: here a fade that
stays is 150 ms or under, with no delay. The measure script fails movement and endless
animation it can see after load; motion started by a hover, a press or a scroll is
checked by hand.

## 6. Which tool

The motion skills and libraries make the motion; this section says which one fits the
job. Each is briefed with the moment from the delight plan (`tools.md`, "Briefing each tool"):
what happens, why it moves, how long the user waits on it, the register.

| Job | Use | Why |
|---|---|---|
| Press, hover, colour | CSS transition | Nothing to load |
| Enter and leave | CSS: `@starting-style` to enter, `transition-behavior: allow-discrete` to leave, or the data attributes the component library sets; Motion when React has to keep a leaving node alive | The library already handles presence |
| Ready-made product transitions (menu, dialog, toast, tabs, accordion, number, shimmer, thinking states) | `transitions-dev`, then `transitions-polish` | Tuned CSS, on tokens |
| Layout change, shared element | Motion `layout` and `layoutId` in React or Vue; GSAP Flip elsewhere | A layout animation is hard to hand-roll |
| Drag, swipe, sheet, reorder | A component that exists first (Base UI Drawer, `@base-ui/react`); else Motion drag; `gestures` | Momentum, snap and focus are weeks of edge cases |
| A list that adds, removes or reorders | auto-animate (`npm i @formkit/auto-animate`), one line | Layout motion without a library choice |
| Page or view change | The View Transitions API (same-page everywhere, Firefox from 144; page to page only in Chrome and Safari 18.2+) | Native; nothing breaks where it is missing |
| An animation made in After Effects or Figma | dotLottie (`@lottiefiles/dotlottie-web`); Rive (`@rive-app/canvas`) for state machines | Plays the designer's file as made; Rive's editor is proprietary |
| Scroll-linked | CSS scroll timelines or Motion `scroll()`; GSAP ScrollTrigger to pin or scrub | Pinning and scrub are GSAP's strength |
| A long timeline with labels | GSAP timeline; anime.js `createTimeline` on a page with no framework | Sequencing control |
| SVG draw, morph, motion path | GSAP (its plugins are free), or anime.js `svg` | Purpose-built |
| Splitting text to animate it | GSAP SplitText or anime.js `splitText` (both free); the 24 specs in `animate-text` | Motion's text splitting is paid |
| Text effects on a heading | `animate-text` specs, `transitions-dev` text recipes | Named, portable specs |
| Video | Remotion (the MCP), or `stageshow` for a product demo | Nothing else renders a file |

- **Default for product UI:** CSS transitions on the tokens. Add a library when there is
  a layout change, a gesture, a timeline or scroll-linked motion; never for a hover.
- **One motion library per project.** Motion (`npm i motion`, import from `motion/react`;
  Vue uses the `motion-v` package; MIT) in a React or Vue product; GSAP (free, all plugins) for a public page with
  timelines and scroll; anime.js v4 (`npm i animejs`, MIT, named imports such as
  `import { animate, stagger } from 'animejs'`) for a small page with no framework that
  needs a timeline, SVG and text in one small package.
- Size, from the libraries' own pages: Motion's small `animate` is about 3 kB, anime.js
  about 24 kB whole, GSAP's core about 27 kB. Measure in the project before relying on
  a figure from a vendor.
- Remotion is free for individuals and for companies of up to three people; a larger
  company needs a licence.
- Current docs for a model to read: `motion.dev/llms.txt`, `gsap.com/llms.txt`. anime.js
  publishes none: read `animejs.com/documentation`.

## 7. Before it ships
- Play it at a fifth of its speed. Is the origin right? Does anything jump at the start
  or the end?
- Interrupt it half-way. Does it turn round, or snap?
- Use it twenty times. Is it still welcome?
- Turn on reduced motion.
- Throttle the processor four times in the browser tools: does it hold its frames?
