# Interfaces around a model

For any product where a model answers, generates or acts: chat, an agent, a generate
button, an assistant inside a tool. These sit on top of the laws and the outcome-first
rules; they do not replace them. A name in brackets is who said it.

## Shape
- Language and controls both. Anything can be changed by saying it (an automation is
  changed by talking to it, not only in a trigger builder), and language is the
  shortcut; a specific task still gets real controls drawn in the conversation
  (presses, a form, a picker), and the controls stay. [Wen; Ugarte, Liu]
- The empty prompt is never alone: an enhance-prompt press, visual starters, packs that
  build a real thing in one press, and a screenshot, file or pasted spec accepted as the
  first input. [Rauch, Sarantakos]
- An agent's first task reads what the user connected and offers a few things it can
  take off their plate. [Ugarte]
- Select a part and prompt about it, or edit it directly; code last. [Rauch, Osika]
- The agent builds from the product's own visible parts, so a person can take over in
  the normal interface; one press runs it across every row. [Liu]
- On the task done a hundred times a day, the model is invisible (a prefill, a small
  transform), not a chatbot. [Claire Vo]
- An open request is followed by a few presses for the likely next steps. [Silber]
- Generated writing lands in a block that can be edited and copied in place. [Silber]
- The ordinary user never chooses a model, a mode or a switch, and the model decides
  when to think. Those exist for the expert, out of the way. [Silber, Turley] (Tesler:
  the product absorbs it.)
- Enter makes a new line on a phone and sends on a desktop. [Rauch]

## While it works
- An agent shows its plan or to-do list, an active mark and short progress notes; the
  raw steps (tool calls, files read, thinking) are one press away in their own pane,
  never the default view. [Wen; Ugarte, Turley]
- The plan shows as it forms, so the user can correct the course before the work is
  done. [Rauch]
- Every check-in it asks for is a cost: an agent that needs babysitting has failed. It
  fixes its own errors before showing them. [Sarantakos, Rauch]
- When the product cannot do something, it asks one yes or no in place ("Add the
  calendar connector?") and carries on. [Ambrosino]
- A run-out quota is never a dead end: the way to get more sits right there. [Lee]
- Doherty holds: something answers within 400 ms (the request is acknowledged, the
  first words arrive, a step is named), even when the full answer takes a minute.
- A stream never moves what the user is reading: the text grows downward, the page
  follows only if the user was already at the bottom, and it stops following the moment
  they scroll up.
- A long run can be stopped, and stopping keeps what was made so far. A message sent
  while it works is queued, not lost.
- Several agents at once: each is listed with its state in words (working, waiting for
  you, done), so the one that needs the user is found without opening the others.
- Work the user is known to want is done before they arrive. [Vohra]

## Trust
- A generated figure is labelled as generated until it is checked, in the same way a
  typed figure is labelled typed (outcome-first rules, section 3).
- Every claim that rests on a source carries the source, one press away.
- "The model did not answer" is not "the answer is no". Say which, and keep the last
  good state.
- An agent confirms only irreversible steps (sending, paying, deleting, anything
  outside the product): shown before it is taken, in the user's words, with what it
  will touch. It never sends for the user unseen. Reversible steps run and are listed
  with an undo. [Bier]
- What the agent understands of the user's goals sits on a tab they can see and edit;
  personal context is shared only when they say so. [Sarantakos]
- What an agent changed is shown as a change: a short summary first, the detail one
  press away, and a way to keep or undo it.
- A large output is grouped by what it is for, not by file or by order of creation, and
  its size counts only what a person needs to read (generated and test files apart).
- Feedback is asked for in place, in one press. [Rauch]

## Building it
- The states that matter cannot be drawn in a mock: design on the real model with real
  data. [Wen] Prototype the error, the success, and the slow stream. [Rauch]
- Test with real lengths: one word, a page, a table, code, a refusal. A layout that
  holds only for the demo answer is not finished (`break-ui`).
- Ready-made motion for these states is in `transitions-dev` (thinking states, streaming
  text, reasoning stream) and `transitions-ui-generation`; components in the better-design
  registry (`toolbox.md`).
