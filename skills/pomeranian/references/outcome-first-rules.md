# Outcome-first interface: the rules

For a tool whose users came with a question. The page's job is to answer it, show what
the answer rests on, and say what to change. Replace "verdict" with the product's own
outcome. Numbers are the ones these rules were held to; keep them unless the project
sets its own. Palette and typeface are not here: they are the project's.

## 1. Outcome first
- The answer is on the first screen, in the customer's units (a total, a time, a
  year's saving; the next appointment; the price), for every job (`defaults.md` section 2). When it
  needs the user's input, it is computed on typical assumptions, said as assumed, with
  the inputs beside it updating it as they change. The customer refines a real answer;
  they never fill a form to earn one.
- Steps come first only when a guess would mean nothing (the answer depends wholly on a
  file they must bring, or on a choice with no sensible default). Then the first screen
  asks that one thing, as visible choices, and recommends a start.
- Assume everything the user has not given, sized sensibly to what they did give. Say
  "on an assumed X" in the headline and list what was assumed in one row with one press
  to set it. Opening a step is not consent. A result on nothing of the user's own is
  labelled an example.
- Budget the time to the first real answer (for example 30 s from an import, 2 min typed).
- The answer is one headline, said once: icon + word + count of things to act on, then
  what it rests on in smaller type so the line stays one row.
- One vocabulary for the outcome, defined in one module and used by the headline, the
  screen reader, the phone strip, tables, exports. Never a synonym.
- Never show an outcome word until the answer is final. A verdict that changes after
  it is shown destroys trust: target zero changes.
- Under the headline, one line to act on: the first failure or action, topic in bold,
  first sentence, with "Why, and how to fix it" opening the full finding in place.
- Then at most three key figures, each said once on the screen: value, unit, one short
  line (the margin, and where it occurs).
- Findings in the order they are acted on: does not pass, actions, notes, then what
  passes, counted and folded. Every finding carries the number, the limit and the fix.
  Nothing is softened to move it down the list.
- What the headline counts must be listed and reachable under it. A count with no
  matching row is a bug.
- Undecided is not failing. When the data cannot decide, say so and name the one
  figure that would decide it.
- End on what to do next outside the tool (a bench plan, a purchase list, a test
  script), in the order it is done, each step with a figure to stop at.

## 2. Flow
- A short numbered route (five steps at most), always visible, each step ending in
  exactly one primary action. Deeper tools sit beside the route, not as extra steps.
- Every screen has one primary button. Everything else is quiet.
- A choice that changes what a step asks is shown as visible presses, never hidden in
  a dropdown. Anything chosen or recommended is drawn on the picture.
- Every button leads to the exact box that fixes the thing it names, with the keyboard
  in it and its fold open. A button that goes to the wrong place, or nowhere, is a bug.
- The way forward never waits on a second press. Back never loses what was entered.
- State lives in the URL (filters, tabs, the page, an open panel), so a link reopens it
  and Back and Forward restore it with the scroll. [Vercel]
- Changing an input far upstream updates everything downstream; if the tool moved
  other inputs to follow, it says which, and one press puts all of them back.
- Refuse impossible combinations in words: a bold short reason, then the change that
  fixes it, at the box concerned. Never fail silently, never show a stack of errors.
- Bad input keeps the last good value in use and says so ("Not a number. 50.5 is
  still in use.").
- Destructive actions get an undo for a few seconds, not a confirm dialog.

## 3. One figure, one way
- A quantity has one value on the page. If two places can show different numbers for
  it (two operating points, with and without a margin, rounded and exact), each says
  which it is, or they are made the same. Audit for this explicitly: it is the most
  common way a correct tool looks wrong.
- A margin belongs to the figure printed beside it. If a check judges from the top of
  a range, the sentence says so.
- A figure the user typed is labelled theirs; a figure the tool chose is labelled
  chosen, with the reason. Typed is not measured, and the page never treats it as such.
- Every result says what data it rests on: read, interpolated, extrapolated, assumed.
- A range is shown as a range when inputs are assumed, never as false precision.

## 4. Words
- Expert register: state, never teach. Symbols and units on the face, the explanation
  one press away.
- Word budget above the fold: 150 words of prose on a decision screen, 250 elsewhere.
  Count prose only. Fit by folding, never by deleting a number. Enforce with a test.
- Three layers per figure: value and unit; one short line; the why in a tooltip.
- No internal names, codes or variable names in any sentence the user reads.
- Sentence case. No added capitals. Status is never colour alone: icon and word.
- Curly quotes and the "…" character; a progress word ends in it ("Saving…"). [Vercel]
- Say each thing once per screen. A fold's face never repeats as its first body line.
  Repetition is cut by moving or merging, never by dropping a word that carries
  meaning: a status word, a unit, the label that says which value a figure is. Where
  "once per screen" and "status is never colour alone" meet, the status word stays.
- Name the subject when more than one is on screen ("Part B carries...", not "This part").

## 5. Numbers
- Three significant figures, tabular figures, right-aligned in columns, a real unit
  after a non-breaking space, an en dash for no value.
- Quantities take the prefix they are spoken with (3.73 MJ, not 3.73e+06 J).
- One axis writes all ticks with the same number of decimals.
- Thousands grouped one way everywhere; a count is a whole number.
- Figures are larger than headings. Nothing decorative is larger than a figure.

## 6. The picture
- One picture of the thing stays on screen through every step and carries the result on
  itself (the jar's level, the route's progress, the board's columns). The picture is
  the result before any table is.
- Use the picture the product's people already read (a calendar, a map, a receipt, a
  board). A generic diagram does not earn the same trust.
- Standard symbols, drawn plainly. A texture (hatching) means one thing ("not
  available") and nothing else. A glow means one thing and nothing else.
- One accent with two meanings at most: the next action, and the quantity that costs.
  Never for selection, the current place, a rank or a recommendation.
- Hairlines and one tone step for structure; a shadow only on what floats.
- Never nest framed boxes. Group rows inside one border, divide with hairlines.

## 7. Graphs
- A graph gets room: its own panel with a header line and quiet actions (full screen,
  save image, zoom). Never squeezed; set a minimum height and a minimum width before
  two stand side by side.
- Axis titles carry the quantity and the unit. Faint grid on round values.
- Two inks with fixed meaning across every chart (for example steady against costly),
  so a chart reads correctly before the key is read. It still gets a key.
- The series that matters is heavier and draws itself in once. A dashed line is a
  limit or a hypothetical, never a measurement.
- Label marks on the curve with a leader; text never wears a series colour.
- Every time chart answers the pointer: a hairline at the nearest instant, a dot on
  each line, a small card with each series' name and value.
- Every mark that answers the pointer answers the keyboard too: the chart takes focus,
  arrow keys move from mark to mark, the same card shows, and the value is announced.
  A mark that can be pressed (a window to book, a bar to open) is a real control.
- Dense traces draw as an envelope (min to max per pixel), never a solid block.
- A bar is labelled directly on its groups with value and share; pointing at a block
  dims the others and lights its row of the key.
- A map marks unreachable cells by hatching and over-limit cells by an outline.
- Every chart saves as an image with its name and what it is of. Compared charts
  share one scale and one unit.
- Draw each chart at the width it is shown, and redraw when that changes: a chart that
  is scaled has words that scale with it.
- One chart shell for every chart: the header line, the mono face for data only, the
  grid, the pointer card, the save. The pointer card moves without redrawing the chart.
- Tick labels on one axis carry the same number of decimals; a number and its unit
  never break apart.
- An annotation names its value and sits at the mark it names ("peak 18:29" at the
  peak), never alone at the edge of the plot, where it reads as a second axis title.
- Charts on one screen that share time share one x-axis: the same span and the same
  ticks, so the eye reads across them. Labels use the product's vocabulary, the same
  words as the table beside them.
- A reference line is dashed in the ink of the series that answers it. A window that
  was counted is a shaded band named on the plot, never in a status colour.
- For chart form and accessibility of the marks, load the `dataviz` skill. Where its
  palette check disagrees with the project's fixed ink meanings, the ink meanings win.

## 8. Comparing and what-if
- One comparison pattern: a table, one column a thing compared.
- The best in each row is marked with a word (lowest, most margin), only among the
  columns that pass; ties are marked together; if all tie, none is marked.
- A thing that does not pass is never recommended and never offered as a start.
- The recommendation is said once, with what it wins on and gives up, in figures.
- With several things on the page, the headline is of the one the page is showing.
- What-if: pin the current answer as A, change one input, and every key figure shows
  a delta tag with arrow, size and unit. Chips list what moved since A. One baseline.

## 9. Waiting, staleness, errors
- Live data: rows keep their order while values change (sort only on the user's press);
  a stream that stops is said within two seconds, with how long ago; figures of an
  earlier moment are marked held, and a control never rewrites them; "connecting" shows
  that something is being tried, and a retry shows its attempt.
- Respond in under 400 ms or show a progress state with the elapsed time.
- Hold the layout: the waiting state has the final size of what replaces it, so
  nothing below moves when the answer lands (layout shift under 0.02).
- When an input changes, mark every figure worked out for the old inputs as stale at
  once. Nothing computed for other inputs may stand beside the new ones.
- "No answer came" is not "the design fails": say "not worked out" and keep the last
  honest state.
- A note ("added", "saved") is said once, where it happened, not on every return.

## 10. Motion
The full rules, the values and the choice of library are in `motion.md`. For a tool:
- A handful of durations (`assets/tokens.css`) and two curves (ease-out to arrive and leave, ease-in-out to move on
  screen); the longest sequence ends inside 450 ms.
- Motion answers the user or shows the thing changing: a step sliding, a number counting
  to its new value in place, the picture drawing itself in once per visit.
- Peak-end: the result opens on the headline, then the key figures rise in, staggered,
  once. Never again on a redraw.
- Press feedback on every button (scale 0.97). Hover lifts only for fine pointers.
- Continuous motion only for something live in the picture and the waiting ring.
- Reduced motion: `motion.md` section 5.

## 11. Menus, tooltips, focus
- A menu opens from its trigger, focused on its search, and never re-sorts while open.
  In a picker, what is selected is grouped at the top when it opens; an item toggled
  while it is open stays where it is, so a mistake is undone in the same place.
- A submenu forgives the diagonal: moving toward it across a neighbour does not close
  it (a safe triangle from the pointer to the submenu).
- Tooltips warm up: the first waits 600 ms, a neighbour's shows at once, unanimated. A
  tooltip that only names an icon may come sooner than one that explains. Every
  icon-only button has a tooltip and a name; shortcuts are shown as key caps. A
  disabled button has no tooltip: why it is disabled is said beside it. [Freiberg]
- Escape closes the innermost thing first. Closing anything returns the keyboard to
  the control that opened it.
- A label on a control names what the press will do now, including the state it will
  open on, and never a commitment it does not make (`customer.md` section 7). A menu
  item that opens another step ends in "…" ("Rename…"). [Antin, Vercel]
- Folds keep their open state through a redraw. Everything works by keyboard alone.

## 12. Phone and narrow widths
- On the result, the answer leads and the picture is on the same screen.
- No sideways scroll of the page. A drawing that cannot shrink scrolls in its own
  frame with a hint, and is never shrunk past legibility.
- Restack by container width, not viewport. Check that no line is crushed by a
  neighbour, and that a jump lands below the sticky bar.

## 13. Opinion: the product decides how the work is done
A tool used every day carries a point of view, and the interface is where it is held.
- What should be rare is a press deeper, not forbidden: the field exists but is not
  shown until it is set.
- One owner for each thing; a shared thing still names who answers for it.
- The size of an input sets how much is written in it: a small box gets a short
  update, a page gets an essay. Choose the box for the length the reader can take.
- A status that many people scan (on track, at risk, off track) is one press to set
  and readable in a list of a hundred.
- What the product can already work out is never asked for again.
- Work moves on without leaving the page: a list in a note becomes tasks where it
  stands, a selection becomes the thing it describes.
- A hidden ability is hinted where it lives: an edge that can be dragged shows it on
  hover; a control shows its shortcut.

## 14. Delight, scaled to the job
- A tool worked in for hours delights by being fast, exact and calm; a habit or a game
  may delight by play. Decide which it is first.
- Play is kept for a moment the user earned (a list cleared, a long task done), is
  short, and hands them back to their work. Sound and haptics belong to play and to
  confirming a real action, never to routine presses.
- Speed is felt more than any detail: the user's own data is on the machine, a change
  shows at once and is saved behind it, and nothing they made waits on a spinner.
- The deepest delight meets a practical need and a feeling at once: friction removed,
  a need anticipated, an expectation exceeded. Most of it is functional; decoration is
  the smallest share. A surprise carries something familiar inside it, and works for
  everyone it reaches. [Nesrine Changuel]
- The full method (motivators, the delight plan and its shares, the checks before a
  surprise ships) is `craft-and-delight.md`.

## 15. What the rules cannot carry
- The picture has to be the domain's own drawing.
- The outcome vocabulary is the owner's ruling, not a styling choice.
- The "what to do next" step is specific to the user's job.
