# The laws

Two kinds, and the split matters. The first kind is asserted by a test or measured in a
browser. The second is a design decision with product consequences: bring a measurement
and a recommendation to the owner, do not silently restyle, unless the project's own
instructions say the calls are yours.

## Measurable: assert, never eyeball

| Law | What it says | Threshold to hold |
|---|---|---|
| Doherty threshold | An interaction answered within about 400 ms feels instant | Response under 400 ms, or immediate feedback: an optimistic update, a skeleton at the final size, a progress line with elapsed time |
| Fitts's law (WCAG 2.2 SC 2.5.8) | Time to hit a target depends on its size and distance | Every interactive target at least 24x24 px (the hit area, not the icon), 44x44 px on a touch screen; the primary action large and near where attention already is |
| Contrast (WCAG AA) | Text must be readable on what it sits on | At least 4.5:1 against every ground the text actually sits on, not only the one it was chosen against (3:1 is allowed only for text of 24 px, or 18.66 px bold, and larger) |
| Von Restorff effect | The one thing that looks different is noticed and remembered | One primary action per screen; count the elements wearing the accent, and it should be one thing |
| Hick's law | Decision time grows with the number of choices | Count the simultaneous choices at each decision point; show fewer, reveal the rest progressively |
| Miller (7 plus or minus 2) | Working memory holds a handful of items | A group past about nine is chunked, if it is a decision (a reference list may be longer) |
| Layout stability | Things that move under the pointer break trust | Layout shift under 0.02 when an answer lands; waiting states take the final size |
| No horizontal overflow | The page never scrolls sideways | `documentElement.scrollWidth <= innerWidth` at every width tested |
| No unreachable content | Everything can be scrolled to | Nothing at `top < 0` while `scrollTop === 0` |
| No overlapping hit areas | One press, one target | No two controls compete for one press. A control placed wholly inside another on purpose (a clear button in a field) is one target each |
| Word budget | A decision screen is read, not studied | 150 words of prose above the fold on a decision screen, 250 elsewhere; figures and units are not counted |
| Reduced motion | Motion is never required | With reduced motion on, nothing moves, scales or loops and nothing waits on an animation; a fade of 150 ms or under may stay (`motion.md` section 5). A project may switch everything off |
| Keyboard | Everything works without a pointer | Every control is reached by Tab, shows where focus is, and has a name a screen reader can say |
| Motion speed | A slow interface feels broken | Product UI transitions under 300 ms (dialogs, sheets and toasts excepted); no `transition: all`; nothing enters from `scale(0)`; no ease-in |

Give each of these a test in the project where it can be a unit test (tap targets,
contrast of every text token on every ground, word budget, spacing scale), and a browser
measurement pass for geometry, which a source test cannot see. The browser pass is
`scripts/measure.mjs`. Be exact about what it does (`verify.md` lists it): it fails on
contrast, 24 px targets, overlap, overflow, unreachable content, names, visible focus,
movement under reduced motion, and a layout shift over 0.1; it only warns or counts for
Von Restorff, Hick, the word budget, 44 px touch targets and motion speed (it warns over
500 ms, so the 300 ms rule is checked by the motion reviewer). With a steps file it
measures every state the journey reaches. It does not see a shift that lands within
half a second of a press (the browser does not report those), Miller, anything below
the fold that the steps do not scroll to, or the inside of a web component. Those are
measured by hand in the browser tools or asserted by a project test.

## Speed: the budget for a page
Measured with Lighthouse or a trace in the chrome-devtools tools, on the production
build, on a throttled phone profile:

| Measure | Hold |
|---|---|
| Largest contentful paint | 2.5 s or under |
| Interaction to next paint | 200 ms or under |
| Cumulative layout shift | 0.1 or under on load; 0.02 when an answer lands |
| Fonts | Two families at most, self-hosted or swapped, sized so the swap does not move the text |
| Images | Sized in the markup, in a modern format, lazy below the fold |
| A write (save, send, delete) | 500 ms or under to the server's answer |

A table or list that is slow is profiled before it is touched: find whether the time is
in the data, the render or the paint. More than a few hundred rows are windowed, paged
or set to `content-visibility: auto`; a filter answers within 400 ms or shows that it is working and keeps the old
rows, marked stale, until the new ones land.

## Judgment: measure, recommend, let the owner rule

- **Jakob's law.** Users spend most of their time in other products. Use the patterns
  they already know (menus that open from the trigger, Escape closes, tabs behave as
  tabs) instead of inventing new ones.
- **Gestalt grouping** (proximity, similarity, common region, uniform connectedness,
  common fate: things that move together are read as one group, so motion groups too).
  People read what is near, alike or enclosed as related. Let spacing and consistent
  styling carry the structure, not extra borders and boxes. Groups get more air than
  their insides. Things that look the same must behave the same.
- **Praegnanz.** The simplest reading wins: prefer the plainer form.
- **Tesler's law.** Every task has complexity that cannot be removed. The product absorbs
  it (smart defaults, autofill, assumed values that are said) and never the user. A
  step can often be replaced by a default the product presumes and the user may change.
- **Friction is not always the enemy.** Removing steps is the default. A step that makes
  the product feel made for this user, or that the product cannot work without, can
  earn its place: decide it on purpose (`web-pages.md` section 5).
- **Postel's law.** Be liberal in what the UI accepts: a messy paste, odd casing, a unit
  typed after the number, a partial input. Be strict and clear in what it shows back.
- **Peak-End rule.** An experience is judged by its most intense moment and its ending.
  Polish the "aha" (the first real answer) and the completion states (saved, exported,
  done) above everything else.
- **Serial position.** The first and last items of a list carry the weight. Order is a
  decision, not an accident.
- **Zeigarnik effect.** An unfinished task creates tension. Earn it with a real progress
  affordance (a route of steps that fills); never manufacture it.
- **Goal-gradient.** Effort rises as the goal nears. Show how close the user is.
- **Progressive disclosure.** The face shows the answer; the reason is one press away;
  the derivation is one more.
- **Recognition over recall.** Show what was chosen, typed or seen before (recent shops,
  the last value, the previous step's answer) rather than asking the user to remember it.
- **Pareto and frequency.** A few actions carry most of the use: place by how often and
  how much it matters, so the frequent action is nearest and the rare one is one press
  away. Placement is decided from the customer card, never from the order features were
  built.
- **Default effect.** Most people keep the default, so the default is a decision: the
  outcome most customers want, safe if left alone, said, and changed in one press,
  never behind added friction.
- **Choice overload.** Past a few options, give a comparison aid (one table, one
  recommended), not a longer list.
- **Paradox of the active user.** People start using and never read the manual: help
  sits at the point of use, in the product's own content.
- **Error prevention, then recovery.** Make the wrong input impossible where it can be
  (constraints, pickers, formats accepted loosely); where it cannot, the message says
  what happened, why, and the one press that fixes it, next to the field, keeping what
  was typed.
- **Signifiers and mapping** (Norman). A control looks like what it does and sits where
  its effect is: a slider for a range, a toggle beside the thing it switches, a press
  that changes something on screen shows the change where the eye is.
- **Steering law.** Moving along a narrow path (a submenu, a hover menu, a thin slider)
  is slow and error-prone: widen the path, add a safe zone, or open on press.
- **Just-noticeable difference.** A difference meant to be seen must be clearly seen: type
  steps of at least about 1.2 times, the primary figure at least 1.5 times the body, a
  state change in more than a shade of one colour. A difference not meant to carry
  meaning is removed, not made subtle.
- **Selective attention.** People skip what looks like an ad, a banner or decoration. An
  answer or an alert never takes that shape.
- **Labour illusion.** People value a result more when they see the work behind it. When
  a model or a job takes time, show the real steps it is taking; never fake progress.
- **Aesthetic-usability effect.** People judge a beautiful product as easier to use and
  trust it more, and forgive it small faults. Beauty is part of the function, never
  paint over a broken flow: it buys patience, not a pass.

## Process laws (they cost the most to learn)

- **The artifact is the test.** Open the built page, measure the geometry, read the copy.
  Verify against what ships (the production build, or the files as shipped), not a dev
  server.
- **The instrument is a suspect, including the one just written.** A result that says all
  of a population is broken is a broken measurement. Two of your own measurements
  disagreeing means one instrument is wrong: reconcile before building on either. A check
  that cannot come out negative checks nothing.
- **A pass with nothing in it is not a pass.** State how many things a check looked at.
  Zero targets, zero rows or the wrong page measured is a failed measurement, never a
  clean product.
- **A picture the customer would not see is not evidence.** A state caught mid-load,
  a capture that timed out, a state never reached: retake it once the page has
  answered, or report it as not verified. Never judge from it, never count it as a pass.
- **Nothing the product says is lost by a redesign.** Record what each state says
  before the first change and compare after: the same figures, words and test hooks,
  moved or restyled as needed.
- **Measure every surface that can be reached,** not the busiest one: each step, each
  tab, each open menu, each empty and error state (`measure.mjs --steps`).
- **Break it on purpose.** A check is proven by putting the defect back and watching it
  go red, and by confirming the defect really went back in.
- **Built is not reachable.** A component that exists, is styled and is imported can
  still be absent from the screen it was for. Reach it as the user would.
- **The spec is the floor.** A thing that does what was asked is the start. Reduce the
  scope before lowering the finish: part of a feature done well beats all of it done
  roughly, and an unfinished part stays out of the user's hands, unless it is a strict
  improvement on what they have now (better somewhere, worse nowhere).
- **Papercuts are work.** The people who build it use it every day. After the build,
  use it as the user would (keyboard only, a
  narrow window, a slow machine, one theme a round) and fix the small flaws found:
  each takes under an hour, and a product is the sum of a thousand of them.
- **Fix the rule, not the example.** A finding on one screen is a rule that holds for
  every screen, or it is not a fix.
- **The builder does not grade the build.** Review is by someone who did not make it,
  given the page and the brief, never the builder's opinion (`run.md` stage 4).
- **Done is not good.** Rounded corners and a shadow only look finished. Every detail
  is a decision; anything that could be swapped for another without loss was not one.
- **Review the journey, not the screen.** Walk it end to end and log each point of
  friction; a screen judged alone hides what came before it.
- **A ban moves the cliché.** Forbidding a font or a colour sends a model to the next
  most common one. Draw from a curated set, or name the first three ideas and discard
  them.
