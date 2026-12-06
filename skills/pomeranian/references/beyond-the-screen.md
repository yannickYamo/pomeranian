# Beyond the screen: a terminal, an API, an agent

Some of a product's users never see a page: a person in a terminal, a script, another
agent calling its tools. They are customers too, and the same practice holds: the
answer first, every state said, the next step offered.

## 1. Every action has a route in code
- Each primary action a screen offers is also a command, an API call or a tool an agent
  can call. The brief lists each action beside its route.
- One name everywhere: the button's label is the command's and the tool's name.

## 2. In a terminal
- The states of a screen hold: empty, working, done, failed and stopped, each said in
  words with the next step.
- Exit 0 when the work is done, 1 when it failed, 2 when the command was wrong. Results
  go to standard output; problems, with their fix, to standard error.
- When the output is not a terminal: no spinner, no colour, no prompt that waits, and
  `--json` for machines.
- Long work shows the step it is on. Stopping it (Ctrl-C) says what was kept.
- `--help` opens with one example for each common task.

## 3. An API, or a tool an agent calls
- An error carries a code, what was wrong, the fix and where to read more; never a bare
  status.
- A tool's description says when to use it and when not. Inputs are named as the
  customer names them; the output is small and names the calls that can follow.
- Calling twice never does the work twice: a payment, a message or an order carries a
  key that makes a retry safe.
- A consequence (money, deleting, sending to people) can be previewed first: the call
  returns what would happen, and a second call does it.

## 4. An agent at the screen
- Every control has a role and a name, so a walk by role and name alone reaches every
  state: a steps file written that way and run with `--agent-walk` proves it.
- Nothing only on hover, on a drag or inside a canvas: each has a press too.
- A report or an export reads without the screen: each figure with its unit and the
  time it is true for.
