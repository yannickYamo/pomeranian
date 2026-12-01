# Interfaces around a model

For any product where a model answers, generates or acts: chat, an agent, a generate
button, an assistant inside a tool. These sit on top of the laws and the outcome-first
rules; they do not replace them. A name in brackets is who said it.

## Shape
- Chat is kept for the open request. A specific task gets real controls drawn in the
  conversation: presses, a form, a picker. A press is faster than a sentence. [Wen]
- An open request is followed by a few presses for the likely next steps. [Silber]
- Generated writing lands in a block that can be edited and copied in place. [Silber]
- The ordinary user never chooses a model, a mode or a switch. Those exist for the
  expert, out of the way. [Silber] (Tesler: the product absorbs it.)

## While it works
- An agent shows what it is doing: its plan and the list it is working through, the
  context it has, the files it is reading. [Wen]
- Thinking and plan are streamed so the user can correct the course before the work is
  done. [Rauch]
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
- An action with effects outside the product (sending, paying, deleting) is shown
  before it is taken, in the user's words, with what it will touch.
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
