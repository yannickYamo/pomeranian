# Decided defaults: start here, not from a brainstorm

Everything on this page is already decided, so a new front end starts building instead
of discussing. The project's own files win where they speak (`CLAUDE.md`, `DESIGN.md`,
`PRODUCT.md`). Brand (palette, typeface, icon set, reference) is the project's and is
never set here. A default is changed for a reason that is written down, never silently.

## 1. What is never asked, and what is
Never asked, because it is decided below or can be read from the project: the stack,
the component library, the scales, the motion values, the page order, the states to
build, how it is verified.

Asked once as six questions, each with a suggested answer: the customer card
(`customer.md`). Inferred and stated, then built on: the job, the time budget and the kind
of surface. Write them in the brief (`assets/BRIEF.md`), marking what was assumed.

Asked, once, in one message, each with a suggested answer, and only if the project does
not say:
1. The brand: a reference site or file, or "none yet" (then the look comes from
   `look.md` section 6 and is shown for a ruling).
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

## 2. Stack, when the project has none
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
- Motion libraries: `delight.md` section 8.

## 3. Tokens are the record
- Values live in one tokens file (start from `assets/tokens.css`), in three layers:
  primitive (the raw scale), semantic (what a value is for), component (only where a
  component needs its own). Rules live in the project's `CLAUDE.md` or `DESIGN.md`.
- A value that is missing is added as a token, or the owner is asked. Never a close
  neighbour typed in place.
- Colour: the slots and how the palette is derived are in `look.md` section 7.
- Contrast is checked for every text slot on every ground it can sit on, by a test (the
  project's runner; with none, `node --test` needs no dependency).

## 4. Scales
- Space: a 4 px base (4, 8, 12, 16, 24, 32, 48, 64, 96). A group has more air around it
  than inside it. Nothing off the scale.
- Type: `look.md` section 7, and the tools' type guidance it names. Inputs are 16 px on
  a phone, or iOS zooms the page.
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

## 5. Where the look comes from
The order, the register and the palette: `look.md`. A part the project, or another of
the owner's, already built and proved is copied and adapted before a new one is written.

## 6. When the content does not exist yet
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

## 7. Order of the build
1. The brief, with its assumptions.
2. Tokens, before any component.
3. The first journey end to end with real content, plain, before anything is polished.
   A working whole before a polished part.
4. One section or screen at a time. One change per round of review.
5. States and hostile content.
6. Motion, last, and little (`delight.md`).
7. Measure, review, fix the rule (`run.md`, `verify.md`).
