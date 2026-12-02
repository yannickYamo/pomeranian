# The conductor: context in, the best tools make the art, Pomeranian judges

Pomeranian owns the result, the look included: it sets the context, chooses the
direction and says when it is good enough, and the tools do the drawing. The design skills and libraries in `toolbox.md` are each better
than any general rule at one part of the art: a researched direction, a type system, a
critique, a motion, a component. What none of them has is the product: who the customer
is, what they came to do, what the first screen must answer, which features come first
and why, where AI helps and where it gets in the way. That is this skill's work, and it
is what makes the tools' output right instead of merely pretty.

So every run has three parts:
1. **Context.** Pomeranian writes the context pack (section 1). No tool runs before it.
2. **Make.** The fleet drives the tools, each fed from the pack in its own format
   (sections 2 to 4).
3. **Judge.** Fresh judges hold the result against the pack, the UX laws and the bar.
   Pomeranian decides what ships (section 5).

A tool's process gives way to this one where they meet a person: its questions are
answered from the pack, and where it has a documented path for when no one is there to
answer, that path is taken (section 3 names it for each tool). A tool's judgment of the
art is respected: when it says a direction is the category default, Pomeranian does not
argue for it.

## 1. The context pack

Written once, at intake, to `.pomeranian/context.md` in the project (or a scratch
folder when the project keeps no such files). Every agent and every tool brief is cut
from it. It is short: about one page.

- **Customer card** (`customer.md`): who, from where, wanting what progress, what stops
  them, their power user. Their words for the outcome.
- **Motivators** (`craft-and-delight.md` section 1): what they need done (functional),
  how they want to feel and how they want others to see them (emotional). Where the
  emotional ones are hard to name, what frustrates them today.
- **The job and the first screen** (`defaults.md` section 2): see, decide, do, analyse or
  learn, and the answer the first screen gives, in their units.
- **Feature order per screen**: what leads, what follows, what is folded away, and the
  one primary action. This is the placement the tools must keep; it is not theirs to
  change.
- **States**: every state the job passes through, empty, loading, error and done included.
- **AI in the product** (`ai-ux.md`), when a model is involved: where it acts on its own,
  where it proposes and waits, what it must show while it works, what it must never do
  without asking.
- **Register**: a product people work in all day (quiet: the world shows in the type,
  the figure and one mark; precise alignment carries the rest), a product people visit
  (the world may own the screen), or a public page (the world is the argument). Density
  follows: dense for power tools, sparse for consumer tools.
- **The world in one sentence** (`art-direction.md` section 2) and the device that
  carries the answer. It is the brief for the art, not the art itself.
- **The category's own look**, named so no direction lands on it: for example "dark
  ground, monospace, one acid accent" for developer tools, "white cards, blue primary,
  pastel tiles" for personal finance.
- **The bar**: two or three named products this should sit beside (`art-direction.md`
  section 1).
- **Delight plan**: the moments sorted low, deep and surface
  (`craft-and-delight.md` section 2), and the signature and trust moments that will move.
- **Brand commitments**: anything the owner fixed (name, colours, type, voice). Empty
  means the look is open.
- **Assumptions**: each inferred line, marked.

## 2. Who makes what

Use the best tool installed for each part. A part has one owner, so two tools never
paint the same thing. When a named tool is missing, fetch it (`toolbox.md`, "Getting an
instrument that is missing"). When it cannot be fetched, the next one down the row does
the part.

| Part | First choice | Then | Last resort |
|---|---|---|---|
| Directions (the world made visible) | both, in parallel: Impeccable new-work (seven artefacts from the audience's world, a dealt direction and challengers) and Taste `draw.mjs` (`--sector` for a page, `--app --kind` for a screen) | one of them, when the other is missing | `art-direction.md` sections 3 and 4 |
| A third direction: a finished design system as a starting point | better-design's catalogue (about a hundred systems as shadcn registries), the one nearest the pack's world, read through its `rules.md` and then pushed toward the world | | |
| The chosen direction's system (type, palette, proportions, sections) | the tool whose direction won: Taste's direction sheet, or Impeccable's direction contract in its surface brief | `designlang` on a bar product, as raw proportions only | `art-direction.md` sections 5 to 7 |
| A reference the owner gave | `from-a-reference.md` (designlang, captures) | | |
| Components | the project's own; else shadcn (`npx shadcn@latest add`), restyled to the system | React Bits for one show-stopper piece | plain HTML in the system |
| Signature motion | Emil Kowalski's skills (`animate`, `choreograph`, `gestures`), GSAP for timelines and scroll | Motion (`motion` package), anime.js | `motion.md` values by hand |
| The signature effect: the one show-stopper (a dithered picture, a shader ground, a text effect, a cursor or scroll scene, a 3D object) | React Bits in a React project; in any other stack the same effect ported to plain code with GSAP, Motion's `animate`, anime.js or a small WebGL library (OGL, Paper Shaders) | `effects-and-trends.md` recipes | none: a page with no fitting effect ships without one |
| Component motion | `transitions-dev`, then `transitions-polish` | `motion.md` section 2 | |
| Micro-interactions with character (hold to confirm, number ticker, undo, status island, thinking indicator, tool approval, swipe deck, wheel picker and about ninety more) | better-design's motion registry in a React project; elsewhere the same behaviour in plain code, read from its source | Emil Kowalski's `animate` | `motion.md` |
| Sound, where the delight plan calls for it | a better-design "sonic" system's sounds, or Web Audio tones made for the world | | none: silence is the default |
| Drawn devices, illustration | the direction's own picture slots; `hairline` for line figures | Thiings and the asset sources in `toolbox.md` | `art-direction.md` section 8 |
| Product demo, film | `stageshow` | Remotion | |
| Polish | Impeccable polish, `make-interfaces-feel-better`, `emil-design-eng` | | `craft-and-delight.md` section 3 |
| Critique of the art | `npx impeccable detect`, Taste `inspect.mjs` (`--app` for a screen) and `lint.mjs`, run by a judge; Impeccable's full critique only from the session running this skill, since it starts its own sub-agents and ends on a question | the craft brief in `assets/reviewer-briefs.md` | |
| UX, states, journey, figures | **this skill**: `measure.mjs`, the customer walk, the laws | | |

Two rules hold across the table:
- **One world owns the screen.** Other tools give parts by job (a motion, a component,
  a texture), never a second look. When a part from one tool clashes with the chosen
  world, the world wins and the part is redone in it.
- **The pack's placement wins over a tool's layout.** A dealt section blueprint, a
  bento, a hero: each is restyled or reordered so what leads is what the pack says leads.
  When a tool's layout would hide the answer or add a choice, its layout is dropped and
  its look kept.

## 3. Briefing each tool from the pack

Each tool hears the pack in its own words. Never paste the whole pack into a tool that
has its own format; translate it.

- **Impeccable.** Run its setup once (`scripts/impeccable context`; the launcher may
  fetch its own binary on first run, which is part of using the tool, not an install
  into the agent). Then:
  - **`PRODUCT.md`** at the project root, in its schema: the
    `<!-- impeccable:product-schema 1 -->` comment, then Platform, Stack, Users, Product
    Purpose, Positioning, Operating Context, Capabilities and Constraints, Brand
    Commitments, Evidence on Hand, Product Principles, Accessibility & Inclusion. Fill it
    from the customer card, the job and the brand commitments, and mark every inferred
    line "inferred". Product truth only: no visual world and no screen plan.
  - **The surface brief** (`impeccable surface-brief write <target> <file>`) carries
    what is this surface's: the job, the feature order, what leads the first viewport,
    the states, the register, and the category's own look as the rut.
  - **`.impeccable/config.local.json`** with `"buildPath": "code"`, so no step waits on a
    person approving image comps.
  - **Directions:** its world step and `concept-seed --scope direction --mode <mode>`:
    Operate for any app or dashboard, Persuade for a public page, Read for docs (its
    Experience mode is for portfolios and showcases). Its questions are answered from
    the pack. Where no one can answer, Impeccable's own rule applies: it proceeds with
    the assigned direction and states its assumptions. Take the assigned direction, or a
    challenger its verdict marks "wins". Never re-roll on taste; that is its rule too.
- **Taste.** `draw.mjs` with `--options 3` deals three and writes nothing; then the
  chosen one is dealt in full (`--direction <id>` for a page, `--style <id>` for an app).
  - `--brief`: the world sentence plus the job ("a savings app that is a jar filling up;
    the answer is money left till Sunday").
  - `--sector` for a page, or `--app --kind` for a screen.
  - The pack's order goes in as `--sections <roles in order>` for a page or `--screens`
    for an app, so its blueprints follow the placement.
  - `--keep palette,type` when the brand fixes them.
  - A slot that fights the job is redrawn: `--redraw hero|type|palette|photos|scenes|section:<role>`
    for a page, `--redraw style|shell|screen:<name>` for an app.
- **Motion tools.** The brief is the delight plan's moments, one line each: what
  happens, why it moves (it answers the user, or it marks something earned), how long
  the user waits on it, and the register. A signature moment may take its own curve,
  overshoot or timing beyond the component table; everything else moves at the table's
  values (`motion.md` section 1).
- **Component libraries.** Name the component, the state list and the tokens. A
  library's default look is never kept: it takes the system's type, colour and radius.
- **Critics.** They get the running page, the pack's bar and the register. They never
  get the builder's opinion of what is good.

The world sentence and the bar travel with every brief. "Make it beautiful" never does.
An empty adjective gives the tool nothing to work from, so it falls back to its
defaults.

## 4. The fleet

When the session can start agents, run the work as a fleet. Each agent has one job and
a fresh context, and the conductor (the session running this skill) starts them and
judges what comes back. In most harnesses an agent cannot start agents of its own, so
only the conductor fans out, and the builder builds code-first rather than handing parts
to a tool's own sub-agents.

| Agent | Starts when | Gets | Returns |
|---|---|---|---|
| **Direction** (`pomeranian-direction`), two or three in parallel, one per tool | the pack is written | the pack, one tool to drive (Impeccable, Taste, or the reference) | one direction: world, first screen described, type pair, palette with proportions, the device, the signature motion, its honest risk, the tool's own sheet |
| **Builder** (`pomeranian-builder`) | the conductor has chosen a direction | the pack, the chosen direction's sheet, the components and motion tools to use | the built product, measured with `measure.mjs` until nothing fails |
| **Signature** (`pomeranian-builder` with a signature brief) | the still build passes the measuring run | the pack's delight plan, the direction, the running build | the signature and trust moments with the motion tools, and the one signature effect if the five questions of `effects-and-trends.md` pass, with its still for reduced motion and slow phones |
| **Judges** (`pomeranian-judge`), two in parallel | the build is measured | the running build, the pack, settled pictures, one lens each: the customer walk and ship verdict; the art (the tools' critics and the bar) | findings, worst first, each with the rule and the fix; a score out of ten against the bar |

The conductor's own calls:
1. **Choose the direction.** Each direction agent returns the same fields whatever its
   tool (`pomeranian-direction`), so they can be laid side by side. Ask in this order:
   does the device carry the answer; is it outside the category's own look; does its
   volume fit the register; is it the world in the sentence, or a better one from the
   customer's world? The first question that separates them decides; on a tie, take the
   one whose tool also builds it best for this surface (Taste for a public page,
   Impeccable for a screen people work in). Say why in a line and keep the others for
   the hand-over. When none fits, ask the closest tool for one more round with what was
   missing named, in its own way (a Taste `--redraw`, an Impeccable `--reroll` on
   factual grounds only).
2. **Send fixes back to the builder** in one batch, worst first. Small fixes may go to a
   cheaper agent.
3. **Stop at the bar.** A judge's score under 8 out of 10 against the bar, or any
   blocker, means another round. After two rounds the direction was wrong: take the next
   one, once. A run is bounded at three direction agents, one builder, two judges a
   round, two fix rounds and one change of direction; past that, hand over what is best
   with what is short of the bar named.

Effort scales the fleet: `quick` and `layout` run no fleet (one agent, self-reviewed);
`standard` runs it as above; `thorough` adds the hostile-content and accessibility
lenses as judges.

**Without agents** (a single agent, or a harness that cannot start them), the same parts
run in order in one context: the directions one after another from each tool, the build,
the motion, then a self-review using the judges' briefs with each tool's critic run
mechanically. The hand-over says it was self-reviewed. Builder and judge are never the
same agent when a second one can be started.

## 5. Judging

The agent that built a design is the worst judge of it. The judges are fresh, and they
look in two passes:
1. **Does it work** (this skill's own lens): the measuring run, every state, the walk
   from a cold start to the outcome at the widths it is used at, the figures true, the
   feature order kept, every journey from start to end (not screen by screen).
2. **Is it art** (the tools' lens and the bar):
   - `npx impeccable detect` and Taste's `inspect.mjs`, whichever are installed;
   - then the pictures beside the bar products, at both widths;
   - then the look loop questions (`art-direction.md` section 11) and the craft checks
     (`craft-and-delight.md` section 3).

A judge scores out of ten against the bar, not against the average. When it scores
itself high and the pictures do not hold up beside the bar, the conductor marks it
down and says why. Detect clusters of template tells, not single ones: one fade can be
a choice; a fade, three icon tiles and a pill row is a template.

## 6. What the conductor never does

- Let a tool decide what leads a screen, or drop a figure, a state or a step the pack
  lists.
- Accept the category's own look, even a beautiful one, as one of the directions.
- Paint over a tool's art with its own recipes while the tool is available.
- Stack two tools' looks on one screen.
- Ship on a score the builder gave itself, without saying so.
