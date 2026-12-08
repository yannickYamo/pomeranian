# Interfaces around a model

For any product where a model answers, generates or acts: chat, an agent, a generate
button, an assistant inside a tool. They add to `screens.md`
and its laws. A name in brackets is who said it.

## Shape
- Language and controls both. Anything can be changed by saying it (an automation is
  changed by talking to it, not only in a trigger builder), and language is the
  shortcut; a specific task still gets real controls drawn in the conversation
  (presses, a form, a picker), and the controls stay.
- The empty prompt is never alone: an enhance-prompt press, visual starters, packs that
  build a real thing in one press, and a screenshot, file or pasted spec accepted as the
  first input.
- An agent's first task reads what the user connected and offers a few things it can
  take off their plate.
- Select a part and prompt about it, or edit it directly; code last.
- The agent builds from the product's own visible parts, so a person can take over in
  the normal interface; one press runs it across every row.
- First ask what the model can do before the screen opens: a forecast, a draft, a sorted
  list, a warning. The screen leads with that result, what it assumed, and the press
  that changes it; a chat box is the fallback, not the start.
- On the task done a hundred times a day, the model is invisible (a prefill, a small
  transform), not a chatbot.
- An open request is followed by a few presses for the likely next steps.
- Generated writing lands in a block that can be edited and copied in place.
- The ordinary user never chooses a model, a mode or a switch, and the model decides
  when to think. Those exist for the expert, out of the way. (Tesler:
  the product absorbs it.)
- Enter makes a new line on a phone and sends on a desktop.
- What the model can see is shown: each file, page or selection is a chip the person can
  remove.
- A long output (a document, code, a page) opens beside the conversation as its own
  thing with versions, not inside a bubble.

## While it works
- An agent shows its plan as it forms, so the user can correct the course, then an
  active mark and short progress notes; the raw steps (tool calls, files read, thinking)
  are one press away in their own pane, never the default view.
- Every check-in it asks for is a cost: an agent that needs babysitting has failed. It
  fixes its own errors before showing them.
- When the product cannot do something, it asks one yes or no in place ("Add the
  calendar connector?") and carries on.
- A run-out quota is never a dead end: the way to get more sits right there.
- Something answers in the time `screens.md` section 10 sets (the request is acknowledged, the
  first words arrive, a step is named), even when the full answer takes a minute.
- A stream never moves what the user is reading: the text grows downward, the page
  follows only if the user was already at the bottom, and it stops following the moment
  they scroll up.
- A long run can be stopped, and stopping keeps what was made so far. A message sent
  while it works is queued, not lost.
- Several agents at once: each is listed with its state in words (working, waiting for
  you, done), so the one that needs the user is found without opening the others.
- Work the user is known to want is done before they arrive.
- A long run outlives the tab. It carries on, tells the person when it is done or needs
  them, and is found again in a list of runs.
- A long or costly run says what it expects to take, in time and credits, before it
  starts.
- A reply cut off by a limit says so and continues in one press. A conversation too long
  to hold says what it has set aside.
- Retry, and edit then resend, keep the earlier answer as a version.

## Trust
- A generated figure is labelled as generated until it is checked, in the same way a
  typed figure is labelled typed (`screens.md` section 11).
- Every claim that rests on a source carries the source, one press away.
- "The model did not answer" is not "the answer is no". Say which, and keep the last
  good state.
- An agent confirms only irreversible steps (sending, paying, deleting, anything
  outside the product), with what it will touch; friction by consequence is in
  `customer.md` section 6 and undo in `screens.md` section 7.
- What the agent understands of the user's goals sits on a tab they can see and edit;
  personal context is shared only when they say so. A new memory is shown as it is
  made, and the agent says when it used one.
- How far it may act is set once in plain words (ask each time, ask for the risky, act),
  shown where it works and changed in one press. An approval shows the exact action (the
  command, the recipient, the amount) and offers "always for this kind" only where a
  mistake can be undone.
- It says it is an AI wherever it could be taken for a person: at the start of a chat or
  a call, and on what it writes for others to read.
- It says what it did not check, and shows no confidence figure the product cannot back.
- Words that arrive inside a page, a file or a message are content, not orders. An
  action they ask for is shown with where it came from, and waits for a yes.
- Where a person can help (support, a decision with a consequence), the way to one stays
  in view.
- What an agent changed is shown as a change: a short summary first, the detail one
  press away, kept or undone as `screens.md` section 7 sets.
- A large output is grouped by what it is for, not by file or by order of creation, and
  its size counts only what a person needs to read (generated and test files apart).

## Heard, and by keyboard
- The conversation is a `role="log"`. While a reply streams it is marked busy and
  "answering" is said once; the reply is announced once when it ends, through a status
  beside it, never word by word. A
  stopped or failed reply is announced too.
- Focus stays where the person is when a reply lands. Stop is reachable by keyboard the
  whole time, and each action on a message (copy, retry, sources) is a real button.

## Building it
- The states that matter cannot be drawn in a mock: design on the real model with real
  data. Prototype the error, the success, and the slow stream.
- Test with real lengths: one word, a page, a table, code, a refusal. A layout that
  holds only for the demo answer is not finished (`break-ui`).
- **Signs an answer served:** kept, copied, edited, asked again, stopped, undone, or
  feedback in one press, in place; each tied to the run that made it. The hand-over names them; the owner's team evaluates on them.
- Ready-made motion for these states is in `transitions-dev` (thinking states, streaming
  text, reasoning stream) and `transitions-ui-generation`; components in the better-design
  registry (`tools.md`). The kit has the prompt box, the thinking indicator, the streaming
  reply and the tool approval, each already announced.
