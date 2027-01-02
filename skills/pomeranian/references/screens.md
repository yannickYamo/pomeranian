# Screens: how a screen serves its job

A screen exists for one person doing one job. Motion values are in `delight.md`.

## 1. The job decides the first screen
Name the job first: what the person came to do. Whenever the data allows, the first
screen holds the answer they came for.

| Job | For example | The first screen |
|---|---|---|
| See now | Status, monitoring, the next delivery | The answer, how fresh it is, the one action it calls for |
| Act | Book, buy, send, file | The action, filled with the likeliest choice, ready to confirm |
| Decide | Compare plans, pick a size | The options side by side, one recommended with its reason |
| Analyse | A calculator, a budget check, a report | The answer on typical assumptions, the inputs beside it changing it live |
| Work in | Editor, inbox, board, admin | The work itself, where they left it. No landing, no tour |
| Choose to start | Landing, pricing, sign-up | What it is, for whom, with the product in view (`web-pages.md`) |
| Explore | A map, a sky, a simulation, data to roam | Something already worth seeing, every move answered at once. The walk is the value: never cut it short |
| Learn | A lesson, an explainer | One idea at a time, tried by hand before it is named |
| Create | A canvas, a composer, a sketch | The empty canvas with its tools ready; examples one press away, never filling it |

A product holds several jobs; each screen gets its own. Between "see now" and
"analyse", show what is already known and start the walk from it.

**The answer before the form.** When the answer needs input, work it out on typical
assumptions and put the inputs beside it. People refine a real answer; they never fill
a form to earn one. Say "on an assumed X" in the headline and list the assumptions in
one row, each set in one press. A result built on nothing of theirs is labelled an
example. Steps lead only when a guess would mean nothing (a file they must bring, a
choice with no sensible default); then the first screen asks that one thing as visible
choices, with a start recommended. Budget the time to the first real answer.

Each kind of page has its floor. Pricing: the price large, one plan
recommended, a button on each. Dashboard: this period's figures with their change, what
needs action, where each figure comes from. Checkout: the total always visible, a button
that says the amount. Settings: every change visibly saved or not, the risky action
apart. A tool: the answer, what it assumed, how to change each assumption.

The job outranks every default in this guide: where one would hurt it, break it and say
why in the brief.

## 2. Each screen, written down
Four lines go in the brief before a screen is built:
- **Jobs, ranked** by who does them and how often (the card in `customer.md`), plus what
  every bar product gives this customer (an inbox: saved replies, team notes, next step);
  one left out is cut with its reason.
- **What leads**, seen without a press: the answer to the top job and its action.
- **What is folded, and why**: each fold names its job and how rarely it is needed.
- **What is cut**: a job no one on the card does.

One primary action per screen, filled; everything else is quiet. Each control sits on
the thing it changes (the filter on its table). A route of steps has five at
most, stays visible, and each step ends in one primary action. A choice that changes
what a step asks is a visible press, never a dropdown.

## 3. Progressive disclosure by frequency
- The face shows the answer. The reason is one press away; the derivation one more.
- The frequent action is nearest. The rare one is a press deeper, not removed. Order
  comes from the card, never from the order features were built.
- Per figure: value and unit; one short line; the why in a tooltip.
- A fold keeps its state through a redraw, and its face is not repeated inside.

## 4. Density by frequency
How often a screen is opened sets how much it holds and how it speaks.
- **Many times a day:** a keyboard path for each frequent action, the key shown where
  the action is; bulk actions on a selection; the view remembered (sort, filter,
  columns, scroll); compact rows that still meet target sizes.
- **Rarely:** guidance at the point of use, a default already chosen, and reassurance
  before anything that cannot be undone: what will happen, what is kept.
- **The expert register: state, never teach.** Symbols and units on the face, the
  explanation a press away. Only for the frequent user; the rare one gets the plain
  sentence.
- A screen used both ways serves the shared job, then speeds up the frequent user.
- Nothing the product can work out is asked twice.
- **Shared by a team:** each item says on its row who has it, and anyone gives it to any
  named teammate in one press where it is read, with undo; "take it" alone falls short.
  One person writing twice is one row, still naming each thread's owner or none.
- A queue runs in the order of what is owed (an inbox: wait against promise; alarms:
  severity), each row saying why; no hidden weights.

## 5. Wayfinding
On a screen reached by a deep link, a newcomer can say within seconds:
- where they are: a title naming this thing, the current place marked;
- what is here: the main content leads, not chrome;
- where they can go: the main destinations in view or a press away;
- how to get back: a parent link, and the browser's Back works.

A page changed without a load (a route in a single-page app) sets its own title and
moves focus to its heading.

- Navigation labels are in the customer's words. The frequent destination is one level
  deep. Past about 50 items, search leads and browsing follows.
- **A search across the whole product** opens from one key, takes names, ids and
  actions, and lands on the thing itself.

## 6. The answer and the report
- One headline, said once: icon, word, and the count of things to act on, with what it
  rests on in smaller type.
- One vocabulary for the outcome, defined in one module and used by the headline,
  screen reader text, tables and exports. No synonyms. The words are the owner's.
- An outcome word shows only when the answer is final. Target zero flips after showing.
- Under it, one line to act on: the first problem, its topic bold, "Why, and how to fix
  it" opening the full item in place. Then three key figures at most.
- Items in the order they are acted on: not passing, actions, notes, then what passes,
  counted and folded. Nothing is softened to move it down.
- **Every finding carries the number, the limit and the fix.**
- What a headline counts is listed under it. A count with no rows is a bug.
- Undecided is not failing: say the data cannot decide, and name the figure that would.
- End on what to do next outside the product, in order, each step with its end figure.

## 7. Flow, errors and recovery
- **Prevent first:** pickers, constraints, formats accepted loosely. A picker is never a
  plain A to Z list: the likeliest first.
- **Forgive input:** a messy paste, odd casing, a unit after the number, a partial
  value. Show back strictly.
- Bad input leaves the last good value in use, and the message says which value is.
- An impossible combination is refused in words at the box concerned: a short reason,
  then the change that fixes it. Never silent, never a stack of errors.
- **Undo over confirm.** A reversible action gets a few seconds of undo, not a dialog.
  Friction by consequence is `customer.md` section 6.
- Every button lands on the exact box it names, focus inside, fold open.
- Moving forward never needs a second press. Back keeps what was entered.
- Filters, tabs, the page and open panels live in the URL; a link reopens them and Back
  restores the scroll.
- A change upstream updates everything downstream. Inputs moved to follow are named,
  and one press restores them.

## 8. States
Built with the component, not after. A design with only its happy state is not done.
- **Hover** only for a pointer that hovers. **Focus** always visible. **Pressed** scales
  slightly; no state changes font weight.
- **Disabled** says why beside it. **Loading** holds the final size; a button keeps its
  label and adds the indicator.
- **Done** is a check and a word in full ink, never greyed: done is an achievement,
  disabled a refusal.
- **Empty** says what belongs here and offers one action. **Error** says what happened,
  what was kept and the next step, at the place. **Success** is said once, where it happened.
  The walk forces them on each screen's data (`scripts/fragments/failure-states.mjs`).
- **No permission, not found:** each says which it is, who can open it and the
  way back.
- **Stale**, **held** (an earlier moment, never rewritten by a control) and **stopped**
  (with how long ago) are states too.
- **The hard case.** Name the hardest item in the data (the late one, the struggling one,
  the one over budget, someone else's) and walk it: its actions follow the product's own
  advice for it.
- Long, short and missing content: wrap, truncate with the full text reachable, or an
  en dash (`break-ui`).

## 9. System status, and words true at that moment
- Live rows keep their order as values change; sort only on a press.
- A stopped stream is said within two seconds, with how long ago. "Connecting" shows an
  attempt; a retry shows its count.
- When an input changes, figures from the old inputs are marked stale at once.
- "No answer came" is not "it failed": say "not worked out" and keep the last honest
  state.
- A long job shows the real steps it is taking. Progress is never faked.
- **Said, not only shown.** A change the eye would catch is announced or takes focus: a
  result, a save, a count after a filter (`role="status"`), an error (`role="alert"`).
  The region is on the page before its words change. Loading is said once.
- **Seen where the eye is.** Every press shows its result where the person is looking:
  in place, or the view moves to it. A row that updates a summary scrolled out of
  view changed nothing they saw; `seen()` in a steps walk fails it.
- The words for each moment follow `customer.md` section 7. No internal names or codes.

## 10. Timing
One set of figures:

| Moment | Figure |
|---|---|
| A press is acknowledged | 100 ms: a visible change where the eye is |
| The answer arrives | 400 ms; past that, progress with elapsed time |
| A write reaches the server | 500 ms |
| A stream is said to have stopped | 2 s |
| Interaction to next paint, throttled phone | 200 ms |
| Largest contentful paint, throttled phone | 2.5 s |
| Layout shift | 0.1 on load; 0.02 when an answer lands |

Until the answer, a final-size skeleton or an optimistic update is the acknowledgement.
Never optimistic for money, sending or deleting. A slow table is profiled first; past a
few hundred rows it is windowed. A filter past 400 ms keeps the old rows, marked stale.
Fonts are self-hosted and sized so the swap does not move the text; images are sized in
the markup, in a modern format, lazy below the fold.

## 11. Figures
- **The designed figure.** The number the screen exists for is its largest text, in
  a face and size chosen for it. Nothing decorative outranks a figure.
- **Never drop a figure or a unit.** Cut repetition by moving or merging, never by
  losing a status word, a unit or the label saying which value it is.
- **The same quantity reads the same everywhere.** Where two places could differ
  (rounded and exact, with and without a margin), each says which it is, or they match.
- A changing figure says when it was true ("as of 09:40").
- A typed figure is labelled the person's; a chosen one, chosen, with the reason. Typed
  is never treated as measured. Each result says whether it is read, interpolated or
  assumed; assumed inputs give a range.
- Three significant figures, tabular digits, right-aligned. A unit after a no-break
  space, an en dash for no value, the spoken prefix (3.73 MJ), the locale's thousands grouping.
- Status is never colour alone: icon and word. Name the subject when two are on screen.
- Numbers, money, dates and plurals are written by the platform's formatter for the
  person's locale (`Intl`), never joined by hand. A date that reads two ways spells its
  month, and a time names its zone when two could. Text grows by a third in
  translation, and the layout mirrors for a right-to-left language.

## 12. The picture and charts
- One picture of the thing, the world's (`look.md` section 2), stays through every step
  and carries the result on itself, drawn as its people already read it: a calendar, a
  map, a receipt.
- The accent goes to the next action and the quantity that costs, never to selection.
- Structure stays quiet: no nested frames. A point with no neighbour is still drawn.
- A chart gets its own panel, a minimum size, axis titles with units, and two inks
  with fixed meanings across all charts. Dashed means a limit or a what-if.
- Marks answer the keyboard as well as the pointer. Charts sharing time share an axis;
  compared charts share a scale.
- Chart form: the `dataviz` skill. The project's ink meanings win over its palette.

## 13. Comparing and what-if
- One table, one column per thing. The best in each row is marked with a word, among
  those that pass; a thing that fails is never recommended.
- The recommendation is said once, with what it wins and gives up, in figures.
- What-if: pin the answer as A, change one input, and each key figure shows its delta.

## 14. Menus, tooltips, focus
- A menu opens from its trigger, on its search, and holds its order while open.
- A submenu keeps a safe triangle for the diagonal.
- The first tooltip waits about 600 ms; neighbours show at once. Icon-only buttons have
  a tooltip and a name; shortcuts show as key caps.
- Escape closes the innermost thing. Closing returns focus to the opener.
- Labels name what the press does now (`customer.md` section 7). A menu item that opens
  another step ends in "…". Everything works by keyboard alone.
- A single-key shortcut can be turned off. What dragging does, a press can do too.

## 15. Widths and targets
- **Widths** measured: 1280 and 390 by default; add 320 for worst-case names (J-6) and
  at `thorough`. A product used only at a desk: its main width and one more.
- **Targets:** 44 px on touch, 24 px at the least with a pointer; the hit area is larger
  than a small mark, and pressable rows have no dead gaps between them.
- **The thumb:** on a phone the primary action sits low, in one hand's reach, away
  from what destroys.
- The answer and the primary action lead at every width, with the picture on the same
  screen. No sideways page scroll; a drawing that cannot shrink scrolls in its own frame.
  Restack by container width.
- A bar fixed to the bottom clears the phone's safe area
  (`env(safe-area-inset-bottom)`) and never covers the control that has focus. Zoom is
  never blocked.

## 16. Cognitive accessibility
- No time limits, or limits the person can extend.
- Help in one place, the same on every screen.
- Sign-in allows pasting and password managers, with no puzzle.

## 17. The laws
Measurable laws are asserted by a test or by `scripts/measure.mjs`. Judgment laws
(`optional/reviewer-briefs.md`, "Judgment laws") are the skill's call: decide them and
list each in the hand-over as a call that can be undone.

**The script fails on:** Fitts (pointer targets under 24 px, WCAG 2.5.8); contrast (4.5:1 on
every ground the text sits on, 3:1 for large text); one press, one target; sideways
scroll; unreachable content; zoom blocked in the viewport meta; keyboard reach, visible
focus, focus under a bar that stays put, and spoken names; movement
under reduced motion; layout shift over 0.1; in a steps walk, a button press that shows
new words with nothing announced; with `--press`, over 400 ms to the first
change (Doherty).

**It warns or counts, and a person judges:** Von Restorff (one loud action), Hick
(choices at each decision), the word budget (150 words of prose above the fold on a
decision screen, 250 elsewhere, figures not counted), touch targets under 44 px, layout shift
over 0.02, transitions over 500 ms, a walked press over 400 ms.

What it does not catch is in `optional/verify.md`, "What it proves".
