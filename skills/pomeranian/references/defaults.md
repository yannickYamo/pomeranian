# Decided defaults: start here, not from a brainstorm

Everything on this page is already decided, so a new front end starts building instead
of discussing. The project's own files win where they speak (`CLAUDE.md`, `DESIGN.md`,
`PRODUCT.md`). Brand (palette, typeface, icon set, reference) is the project's and is
never set here. A default is changed for a reason that is written down, never silently.

## 1. What is never asked, and what is
Never asked, because it is decided below or can be read from the project: the stack,
the component library, the scales, the motion values, the page order, the states to
build, how it is verified.

Inferred and stated, then built on: the customer card (`customer.md`), their job, the outcome, the time budget,
the kind of surface. Write them in the brief (`assets/BRIEF.md`) as assumptions.

Asked, once, in one message, each with a suggested answer, and only if the project does
not say:
1. The brand: a reference site or file, or "none yet" (then the look comes from section 7
   and is shown for a ruling).
2. The word for the outcome, where the product gives a verdict (the vocabulary is the
   owner's).
3. Anything that would be a new capability.
4. Removing or rewording anything the product says (a figure, a status word, a unit,
   a claim): proposed, never done alone. Until the owner rules, it stays.

If the owner is not there to answer, take the suggested answer, mark it as assumed, and
go on. For 4, the suggested answer is always to keep it.

Never asked, because it is this skill's call: the wording and place of a label that only
makes a figure clearer ("peak" alone at the edge of a chart becomes "peak
18:29" at the peak). Decide it, apply it, and list it in the hand-over as decided.

## 2. Which job, then which surface
Decide this first. The job is what the user came to do, and it decides what the first
screen is. The answer the user came for is on the first screen whenever the data allows.

| Job | For example | The first screen |
|---|---|---|
| See now | Status, monitoring, "is it running", the next delivery | The answer itself, how fresh it is, and the one action it calls for. History and detail below it or one press away |
| Act | Book, buy, send, sign up, file | The action, filled with the likeliest choice, ready to confirm. The confirmation is the outcome |
| Decide | Compare plans, pick a size or a model, configure an order | The options side by side, one recommended and why, the difference that matters drawn |
| Analyse | A calculator, a budget check, a report with findings | The answer on typical assumptions, in the customer's units, with the inputs beside it changing it live. Steps first only when a guess would mean nothing (`outcome-first-rules.md` section 1) |
| Work in | Editor, inbox, board, admin | The work itself, where the user left it. No landing, no tour |
| Choose to start | Landing, pricing, sign-up | What it is, for whom, to what end, with the product in view (`web-pages.md`) |

What each kind of page must have, before any polish (a plain page has these by habit; a
distinctive one must not lose them):

| Page | Must have |
|---|---|
| Pricing | The price large on each plan, one plan recommended, a button on every plan, the yearly saving, a comparison, the questions people ask |
| Landing | The promise readable in five seconds, the product shown working, one action, proof that is true |
| Dashboard | This period's figures with their change, what needs action now, where each figure comes from, and real examples behind each figure one press away |
| Checkout or booking | The usual choice in one press, the total always visible, a pay or book button that says the amount or what happens |
| Consumer app (order, book, buy) | What is bought pictured, the usual in one press, the total and the time before paying, the category's current conventions |
| Settings | Every change visibly saved or visibly not, the risky action apart and reversible where it can be |
| Tool or calculator | The answer, what it assumed, how to change each assumption |

A product holds several jobs; each screen gets its own. Between "see now" and
"analyse", show what is already known first and start the walk from it.

The surface then picks the rules:

| Surface | The reader | Rules that lead | Specialist, if installed |
|---|---|---|---|
| A tool that answers a question (calculator, checker, analysis) | Came with a question | `outcome-first-rules.md` | `impeccable` |
| An app people work in for hours (dashboard, inbox, editor, admin) | Returns daily | `outcome-first-rules.md` sections 3 to 7 and 9 to 14; density over drama | `impeccable` |
| A public page (landing, marketing, pricing, portfolio, docs home) | Has not chosen yet | `web-pages.md` | `design-taste-frontend` |
| First run, sign-up, empty states | Just arrived | `web-pages.md` section 5 | `impeccable` (onboard) |
| A surface around a model (chat, agent, generate) | Is waiting on a machine | `ai-ux.md` on top of one of the above | `impeccable` |
| A phone-first web app | One thumb | the above, then `mobile-native` | `mobile-native` |

A register is not a preference: a tool's register is quiet (a chosen face set for
density, one designed figure, motion only on the signatures and at tool durations); a
landing page's is loud (a display face, a signature move). A rule right for one is wrong
for the other.

## 3. Stack, when the project has none
- The project's existing stack always wins. Never migrate a stack as part of a design
  task.
- A new app or tool: TypeScript, React, Vite, Tailwind, shadcn/ui components on
  whichever primitives its setup gives the project.
- A public page with no state: plain HTML and CSS, one stylesheet, no framework.
- No network, no installs, or a deliverable that is a file (a prototype, a page to
  hand over): plain HTML, CSS and a little JavaScript, on `assets/tokens.css`, with the
  same states. Take it whenever installing would be the first problem to solve; the
  rules do not change.
- A public page and an app together (a landing page with a sign-up flow): one React
  project, the public page rendered to static HTML at build time so it is indexed. A
  server-rendered framework only when pages depend on data at request time.
- Two surfaces in one task get one brand and one tokens file, a brief each, and their
  own rules: the page may carry a display face and a signature move, the flow stays
  quiet, and both use the same colour, type family, radius and components.
- Components come from a library before they are hand-built: a dialog, a menu, a
  combobox, a drawer, a toast carry focus and keyboard behaviour that takes weeks to get
  right (`pick-ui-library`). Toasts: Sonner. Drawers and sheets: Base UI Drawer
  (`@base-ui/react`); Vaul is unmaintained.
- One icon set per project, at one stroke and one size, taking the text colour.
- One motion library per project, and only once CSS is not enough (`motion.md` section 6).

## 4. Tokens are the record
- Values live in one tokens file (start from `assets/tokens.css`), in three layers:
  primitive (the raw scale), semantic (what a value is for), component (only where a
  component needs its own). Rules live in the project's `CLAUDE.md` or `DESIGN.md`.
- A value that is missing is added as a token, or the owner is asked. Never a close
  neighbour typed in place.
- Colour in OKLCH. Semantic slots, not colour names: ground, surface, raised, line,
  text, text-quiet, accent, accent-text, danger, warning, success, focus. One accent.
  Status is never colour alone.
- Contrast is checked for every text slot on every ground it can sit on, by a test (the
  project's runner; with none, `node --test` needs no dependency).
- A theme is derived, not listed: a few inputs (ground, accent, contrast) in a
  perceptual space, and every other colour computed from them. The contrast input then
  gives a high-contrast theme for nothing.
- Light or dark: build the one the brand, the existing product or the world chosen
  in the brief is. With none of those, follow the user's system setting: `assets/tokens.css` carries both from the same
  inputs, and the dark one has its own tone steps, not an inversion. Measure both
  (`verify.md`, `--dark`).

## 5. Scales
- Space: a 4 px base (4, 8, 12, 16, 24, 32, 48, 64, 96). A group has more air around it
  than inside it. Nothing off the scale.
- Type: as few sizes as carry the hierarchy, three in a section at most. Body 16 px or
  larger on a public page, never under 12 px anywhere. Inputs 16 px on a phone, or iOS
  zooms the page. Figures are tabular. Reading prose runs 45 to 75 characters a line.
- Weight: regular and one heavier. Hierarchy from size and space before weight and
  colour.
- Radius: one small, one medium, one full. Nested corners: inner radius is the outer
  minus the gap.
- Elevation: in a tool, hairlines and one tone step for structure (a public page takes
  its structure from its art direction). A shadow only on what floats
  (menu, dialog, toast), and one shadow recipe for each level, all lit from one source:
  vertical offset twice the horizontal, two layers at least, tinted with the ground's
  hue, never black (`--shadow-float`). [Josh Comeau] A border over a varied ground is
  semi-transparent.
- Targets: 24 px at the least for a pointer, 44 px on a touch screen, the hit area
  larger than the mark if the mark is small. A list of pressable rows has no dead gaps
  between them; a decorative glow takes `pointer-events: none`. [Rauno Freiberg]
- Layers: a named order (base, sticky, dropdown, overlay, dialog, toast), never a
  number typed where it is used.
- Restack by the width of the container, not the window.

## 6. States every component is built with
Not after: with. Default, hover (a pointer that hovers only), focus visible, pressed
(0.97), disabled, loading (at the final size; a button keeps its label and adds the
indicator), done (a check and a word in full ink,
never the greyed look of disabled: done is an achievement, disabled is a refusal), empty (says what belongs here and offers
one action), error (what happened, what to do, at the place), success, and the long, the
short and the missing content (`break-ui`). A design that has only its happy state is
not finished. Hover, focus and pressed have more contrast than rest, and never change
the font weight. [Vercel, Freiberg]

## 7. Where the look comes from, in order
1. The project's `DESIGN.md` or brand file. Inside its rules, the product still gets a
   world (`art-direction.md` section 2).
2. A reference the owner names (a link, a mockup, a named style): `from-a-reference.md`.
   One finished reference is followed more faithfully than a pile of inspirations. The
   brand file in 1 still wins on colour, typeface and voice.
3. No brand and no reference: directions dealt by the design tools from the context
   pack (`conductor.md`), one kept by this skill; the recipes in `art-direction.md`
   only when no tool can run. It is written into `DESIGN.md`,
   which is the brand from then on. The owner rules when there.

The register still holds: a tool keeps its world quiet (a chosen face set for density,
the world in type, figure and one drawn element), a public page carries it loudly, a consumer app
puts it on every screen. Status is shown by word and shape as well as colour.

A part the project, or another of the owner's, already built and proved is copied and
adapted before a new one is written.

Never: the first palette, typeface or layout that comes to mind. That is the generated
look (`web-pages.md` section 7).

## 8. When the content does not exist yet
A new product has no screenshot, customers, prices or figures, and the rules forbid
inventing them. So:
- Proof that does not exist is left out, section and all. No stand-in logos, quotes or
  numbers.
- The product visual is the real interface as far as it is built, or a plain drawing of
  what it does. `stageshow` builds a demo of the product's own interface; that is the
  product shown, not an invented dashboard.
- Copy is written for this product from the brief. A fact only the owner knows (a
  price, a limit, a name) is marked in the hand-over as needed from them, and the page
  is built so that filling it in changes no layout.
- Sign-in, payment and anything needing a server is a capability: build the screens
  and their states against a stub, and report what has to be wired.

## 9. Order of the build
1. The brief, with its assumptions.
2. Tokens, before any component.
3. The first journey end to end with real content, plain, before anything is polished.
   A working whole before a polished part.
4. One section or screen at a time. One change per round of review.
5. States and hostile content.
6. Motion, last, and little (`motion.md`).
7. Measure, review, fix the rule (`run.md`, `verify.md`).
