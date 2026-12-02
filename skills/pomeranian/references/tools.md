# Tools: which one, for which job

## The selection rule

1. Start from the job and the surface (the brief's Job, Screens, Register).
2. The floor is the project's own components; else the kit: shadcn on Base UI
   (`npx shadcn@latest init`), themed through `assets/tokens.css`, only parts proven in
   `kit/`. Plain HTML takes native elements on the same tokens.
3. Add a tool only for a job the floor and the model alone don't do well, and write the
   reason in the brief's Tools line ("figures: NumberFlow, the total changes in place").
4. One tool per job, never two.
5. Prefer the tool already installed.
6. A third-party install, MCP, hook or paid account needs the owner's yes after a read of
   its source. Rows marked **(yes)** wait for it; meanwhile the next row runs.

**Conflict.** One world owns the screen: the tool whose direction won writes the system,
and others give parts, never a second look; a clashing part is redone in the world. The
winning tool's critic binds; the other's advises. The pack's placement beats any tool's
layout.

**Signature.** Every new or redesigned surface ships one at the register's volume, and it
is a pick of its own (the `signature` part), never left out; a change inside an existing
product ships none. `effects-and-trends.md`'s five questions choose the effect, and the
effect names the tool. Quiet: a figure that rolls (NumberFlow), a view transition
(transitions-dev), a dithered picture (Paper Shaders). Public page: a shader ground (Paper
Shaders), 3D (React Three Fiber) or a scroll scene (GSAP, or `epic-design` with no WebGL).

Each pick is a `route` trace event and a Tools line entry, keyed by the part names in
`code` below (the keys of `assets/routing-cases.json`).

## The table

| Tool | The job only it does | Use when | Not when | Cost | Needs from us |
|---|---|---|---|---|---|
| **Direction** (`directions`: the pick leads, the fleet may add one challenger; `system` is the winner's, except from a reference site, where designlang's extraction is the `system` pick) | | | | | |
| Impeccable | Directions from the audience's world; live variants in place | An existing product or site; a screen people work in; a personal site (experience mode) | A change inside an existing look | Skill, a fetched binary, model calls | `PRODUCT.md`, surface brief |
| Taste (`design-taste-frontend`) | Researched directions with section blueprints | A new public page, art- or image-led; a new app screen (`--app`) | Editing an existing site; internal tools | Skill; node | World sentence, job, the pack's order |
| designlang | A site's tokens and `DESIGN.md`, extracted | The owner gave a reference site (`from-a-reference.md`) | No reference | npx, network, browser | The address |
| better-design systems | About a hundred finished systems as shadcn themes | A third direction, no brand | A brand exists; a company's look | npx, network | The world to push toward |
| Hallmark **(yes)** | Templates to pick from; `sloplint --before/--kept` | The person wants to pick a template | Otherwise | Third-party skill | |
| **Type** (`type`; the floor is the direction's pair on the `tokens.css` scale) | | | | | |
| Google Fonts, Fontshare, Velvetyne | Real faces, self-hosted | A new direction | The brand fixes the face | Download | Each face's licence read |
| Utopia | One fluid `clamp()` scale | A public page | A work screen | None | Two widths |
| **Layout** (`layout`) | | | | | |
| Impeccable `layout`, `typeset` | Regroups an existing screen's order, rhythm and type | An existing screen's composition or type is off | A new build (the direction owns it) | As Impeccable | The pack's placement |
| **Components** (`components`, `drawer`, `chart`) | | | | | |
| The floor | Accessible controls on the system | Always first | | Installed, or `npx shadcn` | Component, states, tokens |
| Base UI | Swipe drawer, combobox, one-time code | A drawer or sheet in React | Plain HTML: native `<dialog>` | npm | Tokens |
| better-design registry | Micro-interactions with character; model-interface blocks | The delight plan names one; a model interface | The floor has it | npx shadcn add; needs `motion` | Its source read |
| React Bits | One show-stopper piece | React, the direction needs one | A second piece; not React | npx shadcn add; Commons Clause | Its source read |
| `dataviz` with Recharts | A chart that reads right | Any chart | One figure | With shadcn | Units, `outcome-first-rules.md` §7 |
| **Motion** (`motion`, `figures`, `frame animation`; values and library in `motion.md`) | | | | | |
| transitions-dev, then transitions-polish | Ready CSS transitions for components and thinking states | Component motion; a quiet screen's view transition | Motion the plan doesn't name | `npx transitions-dev add`, free ones need no account | Timing tokens |
| Emil Kowalski's skills (`animate`, `choreograph`, `gestures`) | One animation decided in order; several together; drag and sheets | A delight moment no recipe covers | A standard transition | Skill | The moment |
| GSAP (`gsap-*` skills) | Timelines and scroll scrubbing | A sequence or scroll scene | One enter or hover | npm | The moment |
| NumberFlow | A figure that rolls to its new value | A figure changes in place | Static figures | `@number-flow/react` or `number-flow` | The format |
| oil-motion **(yes)** | Frames from a video driven by scroll, pointer or drag | Footage to scrub | No footage; else GSAP on a `<canvas>` | Python, ffmpeg | The footage |
| **Signature effects** (`signature`, `3d`) | | | | | |
| Paper Shaders | Grounds and pictures: dither, halftone, grain, mesh | A public page's ground; a dithered picture on a quiet screen | Behind work content | `npm i -E @paper-design/shaders-react@0.0.82`, any stack | A still for reduced motion |
| `epic-design` | Scroll storytelling in 2.5D, no WebGL | A cinematic public page | A work screen | Skill | Scenes in the pack's order |
| scroll-craft **(yes)** | A whole page where scroll is the timeline: video scrubbed, pinned acts, a layered hero, a page grammar checked against earlier builds | A public page whose brief is the scroll experience itself | A product screen; one scroll scene (GSAP); 2.5D effects in a normal page (`epic-design`) | Plugin (MIT), Chrome, ffmpeg; its image and video generation is a paid third-party service that receives your images, off unless the owner says yes | Real brand photos and footage, or that yes |
| React Three Fiber with drei | Real 3D, compressed by glTF-Transform | A page built around one object | Decoration | npm, heavy | A model or a primitive |
| blender-web-3d-skill **(yes)** | Headless Blender to GLB to Three.js | The object must be modelled | A primitive will do | Blender, third-party | The object |
| **Imagery** (`imagery`, `demo`) | | | | | |
| One icon set (Lucide, Phosphor, Tabler) | Icons in the text colour | One set per project | The project has one | npm | |
| hairline | Interactive isometric line figures | A drawn device in line | Photographs fit better | `npm i @lucasmarkes/hairline` | The figure |
| `stageshow` | The product's own UI as the hero; cursor demos | The product is the picture | A screenshot is enough | Skill | The built screens |
| Remotion MCP **(yes)** | Programmatic video | A product film | A still | Hosted: no secrets or private code | Stageshow screens |
| **Polish and critique** (`polish`, `critique`; `pomeranian-review` runs them; a pick only when polish is the job) | | | | | |
| Impeccable (`detect`, `polish`, `critique`) | Detector and critic; polish keeps the look | Its direction won (binds), else advises | | Model calls; `critique` only from the session | Running page, bar |
| Taste (`inspect.mjs`, `lint.mjs`) | Inspector and critic | Its direction won (binds), else advises | | node | Running page, register |
| `make-interfaces-feel-better`, then `emil-design-eng` | The last 10%: alignment, radii, wrapping, hit areas | Every finish | | Skill | Built screens |
| **Accessibility** (`accessibility`) | | | | | |
| `accessibility`, `frontend-a11y`, chrome-devtools a11y tree | Reading order, announcements, focus flow | `thorough` effort; a complex widget | `measure.mjs` covers it | Skill, browser | The states |
| **Hostile content** (`hostile content`) | | | | | |
| `break-ui` | Worst-case data with a fix per break | `thorough`; user-entered content | The standing fragments suffice | Skill | The component |
| **Measurement** (`measurement`; `measure.mjs --steps` always runs, the floor, not a pick) | | | | | |
| chrome-devtools MCP | Traces, Lighthouse | A page is slow | Speed is fine | Browser | Address |
| playwright MCP, `e2e-testing` | Journeys across pages and logins | A steps file cannot walk it | It can | Browser | The journey |
| `browser-qa` | Ship or not, after deploy | A deployed build | Local only | Browser | Address |

Also **(yes)**: Inspo MCP, the Figma MCP, the awwwards `/jury` (observations as receipts,
score ignored), Limora, paid template libraries, MiroFish. An MCP loads only for its job.

## Briefing each tool

Translate the pack into each tool's format; never paste it whole. The world sentence and
the bar travel with every brief. Answer its questions from the pack, or take its path for
no one answering.

- **Impeccable.** Run `scripts/impeccable context` once. Write `PRODUCT.md` at the root in
  its schema (`<!-- impeccable:product-schema 1 -->`, then Platform, Stack, Users, Product
  Purpose, Positioning, Operating Context, Capabilities and Constraints, Brand
  Commitments, Evidence on Hand, Product Principles, Accessibility & Inclusion): product
  truth only, inferred lines marked. `impeccable surface-brief write <target> <file>`:
  the job, the screens with their jobs, what leads, the states, the register, the
  category's look as the rut. `.impeccable/config.local.json`: `"buildPath": "code"`.
  Directions: `concept-seed --scope direction --mode <Operate|Persuade|Read|Experience>`;
  take the assigned direction or a challenger marked "wins", never re-roll on taste.
- **Taste.** `draw.mjs --options 3` deals three and writes nothing; then the chosen one in
  full (`--direction <id>`, or `--style <id>` for an app). `--brief` the world sentence
  and the job; `--sector`, or `--app --kind`; `--sections` or `--screens` in the pack's
  order; `--keep palette,type` when the brand fixes them; a slot that fights the job is
  redrawn (`--redraw hero|type|palette|photos|scenes|section:<role>`, or
  `style|shell|screen:<name>`).
- **Motion tools.** One line per delight-plan moment: what happens, why it moves, how long
  the user waits, the register. A signature moment may take its own curve; the rest move
  at `motion.md` section 1.
- **Component libraries.** The component, its states, the tokens; never its default look.
- **Critics.** The running page, the bar, the register; never the builder's opinion.

## Fetching and sources

A library goes into the project like any dependency, its source read first. A missing
skill is cloned to a scratch folder and followed; installing it is offered in the hand-over. No network: the installed tools, then
`art-direction.md`'s recipes, said in the hand-over. Sources on GitHub: Impeccable
`pbakaus/impeccable`, Taste `Leonxlnx/taste-skill`, Emil Kowalski `emilkowalski/skills`,
GSAP `greensock/gsap-skills`, stageshow `benjitaylor/skills`, hairline
`lucasmarkes/hairline`, Hallmark `nutlope/hallmark`, awwwards `juliobsz/skills`,
oil-motion `oil-oil/oil-motion`, `czlonkowski/blender-web-3d-skill`.

Check every licence; nothing imitates another company's brand. Stale, never chosen: Vaul,
Typetura, Huetone, Theatre.js, `@tremor/react`, gltfjsx.
