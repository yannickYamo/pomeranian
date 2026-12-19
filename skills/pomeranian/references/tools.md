# Tools: which one, for which job

## The selection rule

1. Start from the job and the surface (the brief's Job, Screens, Register).
2. The floor is the project's own components; else the kit: shadcn on Base UI plus the
   proven blocks and micro-interactions in `kit/README.md`, themed through
   `assets/tokens.css`. For an app screen, start from a proven block whose job matches.
   **The default stack**, when the project has none, is the kit itself (its README says
   how to start from it): React and Vite, the world's picture made by a picture tool
   (see Pictures below) with the data on top in real text, Motion for interaction, and Paper Shaders, GSAP or the kit's scenes where the
   world calls for them, within the rules on reduced motion, speed and access.
3. Add a tool only for a job the floor and the model alone don't do well, and write the
   reason in the brief's Tools line ("figures: NumberFlow, the total changes in place").
4. One tool per job, never two.
5. Prefer the tool already installed.
6. A third-party install, MCP, hook or paid account needs the owner's yes after a read of
   its source. Rows marked **(yes)** wait for it; meanwhile the next row runs.

**Conflict.** The brief's World line binds over a tool's direction. One world owns the screen: the tool whose direction won writes the system,
and others give parts, never a second look; a clashing part is redone in the world. The
winning tool's critic binds; the other's advises. The brief's placement beats any tool's
layout, and this guide's task rules and the user's reference beat a tool's house rules (off a showcase, no section entrances; no key
message in an accordion, one picture style); a tool's counts advise.

**Signature.** A public page or a new product ships one effect of its own (the `signature`
part), chosen by `effects-and-trends.md`'s five questions. On a screen used all day, motion
and pictures serve the task: the working element, a figure rolling in place (NumberFlow), a
view transition, never a loop. An existing product keeps its effects.

## Pictures

A picture tool makes the picture; shapes drawn in code read as clip-art, never a public
page's hero. A painted, photographic or rendered picture comes from an image or 3D generator
(connectors searched first), a CC0 model or scan, or a credited photo.

**The registry.** `assets/tools.json`: every tool, each card (`route.mjs --tool <id>`) with
when, the principles it serves, takes and gives, tree and proof; `--table` lists all.

**Effects by name.** `assets/effects.json` maps each effect a user may name (an exploded
view, a scroll story...) to its tool, its practice and when not. Named in the user's words
(`route.mjs --ask`) or the brief's look lines, it is routed and run by that practice; an ask
breaking a "not" is built, the reason told. Nobody named one: offer up to three from
`route.mjs --effects <kind>` fitting the world and surface, the first as default.

First the project's assets and the user's tools; else free tools.

**The picture questions**, answered on desktop and phone screenshots in the receipt:

1. Is it a scene with depth and detail, or an icon a few strokes thick?
2. Do all the pictures on the page share one style, built from the product's own shapes?
3. Does it show the customer's answer, readably?
4. Does it move with purpose, stop off screen and hold still under reduced motion?
5. Beside the brief's bar, does it hold up?

A no on 1, 2 or 5: replace the technique, never polish.

Each pick is a Tools line entry, keyed by the part names in
`code` below (the keys of `assets/routing-cases.json`).

## The table

| Tool | The job only it does | Use when | Not when | Cost | Needs from us |
|---|---|---|---|---|---|
| **Direction** (`directions`: one pick, a second direction is the user's call, or a `thorough` run's; `system` is the winner's, except from a reference site, where designlang's extraction is the `system` pick) | | | | | |
| Impeccable | Directions from the audience's world; live variants in place | An existing product or site; a screen people work in; a personal site (experience mode) | A change inside an existing look | Skill, a fetched binary, model calls | `PRODUCT.md`, surface brief |
| Taste (`design-taste-frontend`) | Researched directions with section blueprints | A new public page, art- or image-led; its app run advises app screens | Editing an existing site (Impeccable leads) | Skill; node | World sentence, job, the brief's order |
| designlang **(yes, unless installed)** | A site's tokens and `DESIGN.md`, extracted | The owner gave a reference site (`from-a-reference.md`) | No reference | `npm i -g -E designlang@13.4.1`, MIT; network, browser | The address |
| awesome-design-md **(yes)** | Written design systems of well-known products, one `DESIGN.md` each | The owner named a product as the reference (`from-a-reference.md`) | No named product | One file from `VoltAgent/awesome-design-md` (commit `dd50aa8`), MIT, for orientation; designlang's capture is the `system` pick | The product named |
| better-design systems | About a hundred finished systems as shadcn themes | A third direction, no brand | A brand exists; a company's look | `npx shadcn@4.24.1 add <registry url>`, network | The world to push toward |
| Hallmark **(yes)** | Templates to pick from; `sloplint --before/--kept` | The person wants to pick a template | Otherwise | Third-party skill | |
| **Type** (`type`; the floor is the direction's pair on the `tokens.css` scale) | | | | | |
| Google Fonts, Fontshare, Velvetyne | Real faces, self-hosted | A new direction | The brand fixes the face | Download | Each face's licence read |
| Utopia | One fluid `clamp()` scale | A public page | A work screen | None | Two widths |
| **Layout** (`layout`) | | | | | |
| Impeccable `layout`, `typeset` | Regroups an existing screen's order, rhythm and type | A fix to an existing screen's composition or type (Scope: fix) | A new build or a redesign (the lead owns it) | As Impeccable | The brief's placement |
| **Components** (`components`, `drawer`, `chart`) | | | | | |
| The floor | Accessible controls on the system | Always first | | Installed, or `npx shadcn@4.24.1` | Component, states, tokens |
| Base UI | Swipe drawer, combobox, one-time code | A drawer or sheet in React | Plain HTML: native `<dialog>` | npm | Tokens |
| better-design registry | Micro-interactions with character; model-interface blocks | A new piece joins only through the kit's gate (`kit/README.md`) | The floor has it | `npx shadcn@4.24.1 add`; needs `motion` | Its source read |
| React Bits **(yes: Commons Clause)** or Magic UI (MIT, `@magicui/<piece>`) | One show-stopper piece | React, the direction needs one | A second piece; not React | `npx shadcn@4.24.1 add`; Commons Clause | Its source read |
| `dataviz` with Recharts | A chart that reads right | Any chart | One figure | With shadcn | Units, `screens.md` §12 |
| **Motion** (`motion`, `figures`, `frame animation`; values and library in `delight.md`) | | | | | |
| transitions-dev, then transitions-polish | Ready CSS transitions for components and thinking states | Component motion; a quiet screen's view transition | Motion the plan doesn't name | `npx transitions-dev@0.3.0 add`, free ones need no account | Timing tokens |
| Motion skills (`animate`, `choreograph`, `gestures`) | One animation decided in order; several together; drag and sheets | A delight moment no recipe covers | A standard transition | Skill | The moment |
| GSAP (`gsap-*` skills; `gsap-scrolltrigger` for scroll) | Timelines and scroll scrubbing | A sequence or scroll scene; a showcase | One enter or hover | npm | The moment |
| NumberFlow | A figure that rolls to its new value | A figure changes in place | Static figures | `npm i -E @number-flow/react@0.6.2` | The format |
| sakuga-vfx | A control that reacts like hand-drawn animation, then rests plain | A playful product: the one confirm the delight plan names | A work screen; a form; money, health or errors; a second moment | `npx shadcn@4.24.1 add finktheartist/sakuga-vfx/<control>` (commit `58e1fae`), MIT, calm under reduced motion | `--sk-*` colours from the tokens; the moment |
| oil-motion **(yes)** | Frames from a video driven by scroll, pointer or drag | Footage to scrub | No footage; else GSAP on a `<canvas>` | Python, ffmpeg | The footage |
| **Signature effects** (`signature`, `3d`) | | | | | |
| Paper Shaders | Grounds and image effects: dither, halftone, grain, fluted glass, lens, water, metal | A public page's ground; over a picture | Behind work content | `npm i -E @paper-design/shaders-react@0.0.82`, any stack | A still for reduced motion |
| matter-js, Zdog, canvas-confetti, OGL | 2D physics; flat round 3D; one confetti burst; one small shader | Its effect is asked for (`route.mjs --effects`) | three.js already on the page | npm, exact version; MIT, MIT, ISC, Unlicense | The world's palette |
| WebGL fluid (`webgl-fluid-enhanced`) | Colour that swirls like ink behind the pointer | A public page whose world is ink or liquid | Behind reading; a work screen | `npm i -E webgl-fluid-enhanced@0.8.0`, MIT, any stack; runs every frame until paused | The palette in hex; the atmosphere rules (`effects-and-trends.md`) |
| `epic-design` | Scroll storytelling in 2.5D, no WebGL | A cinematic public page | A work screen | Skill | Scenes in the brief's order |
| scroll-craft **(yes)** | A whole page where scroll is the timeline: scrubbed video, pinned acts | A showcase that is one scroll experience | A product screen; one scroll scene (GSAP); 2.5D (`epic-design`) | Plugin (MIT), Chrome, ffmpeg; paid generation off without the owner's yes | Real brand photos and footage, or that yes |
| React Three Fiber with drei | Real 3D, compressed by glTF-Transform | A page built around one object | Decoration | npm, heavy | A model or a primitive |
| Stable Fast 3D **(yes: the photo leaves the machine)** | One photo or sketch to a textured GLB | This product's own object; nothing procedural or CC0 fits | A clay object; a character | Hosted Space or local on CPU (`Stability-AI/stable-fast-3d`, commit `ff21fc4`); Stability Community License, to $1M revenue; the GLB is yours | `blender-web-3d-skill` to compress; a still |
| Spark **(yes)** | A real place or product as a gaussian splat, mixed with three.js | A hero where the captured real thing is the point | Anything a photo does as well | `npm i -E @sparkjsdev/spark@2.4.0`, MIT; captured with a phone | A compressed SPZ or SOG file; a poster still |
| blender-web-3d-skill **(yes)** | Headless Blender to GLB to Three.js | The object must be modelled | A primitive will do | Blender, third-party | The object |
| **Imagery** (`imagery`, `demo`; `visuals.md` picks the family first) | | | | | |
| The kit's scenes | Isometric line scene, exploded layer stack, soft 3D diorama, product stage, scroll film | A process, a product among its tools, a warm consumer story, the product as an object, a place travelled by scrolling | One figure answers the job | In `kit/`; the diorama adds three.js | Tokens, still frame |
| 3dicons | CC0 rendered 3D objects | One object, no time to model | A scene with its own light | Download, CC0 | Credit optional |
| `dimensional-drawing` | Anatomy or spec sheet of a component | How a component is built | Marketing hero | Skill | The component |
| One icon set (Lucide, Phosphor, Tabler) | Icons in the text colour | One set per project | The project has one | npm | |
| hairline | Interactive isometric line figures | A drawn device in line | Photographs fit better | `npm i -E @lucasmarkes/hairline@0.5.1` | The figure |
| rough.js, rough-notation | Sketchy shapes, hatched fills, hand-drawn underlines | A whiteboard-sketch explainer; an idea shown as not final | A chart (`dataviz`); a work screen | `npm i -E roughjs@4.6.6 rough-notation@0.5.1`, MIT, about 9 kB and 3 kB | A fixed `seed`; colours from the tokens; real text |
| pixelfx | Pixel-art effects: fire, sparks, pickups, transitions | A game, or a product whose world is pixel art | Any other product | `npm i github:patch-gg/pixelfx#5294518`, or copy one effect's file, MIT | A palette ramp from the tokens; a still for reduced motion (it has none) |
| `stageshow` | The product's own UI as the hero; cursor demos | The product is the picture | A screenshot is enough | Skill | The built screens |
| HyperFrames **(yes)** | A product film from plain HTML | A product film | A still; `stageshow`; a scored film | `npm i -E hyperframes@0.10.15`, Apache-2.0; Node 22, ffmpeg; its cloud parts need a second yes | Stageshow screens, the timing tokens |
| huashu-motion **(yes)** | A launch film an agent directs, with a score, steered frame by frame | The owner wants a scored film | The built screens filmed as they are (HyperFrames); a demo inside the page (`stageshow`) | `npx skills add alchaincyf/huashu-motion` (v0.6.1, commit `69b9195`), MIT; Node 22, Chrome, ffmpeg; character and music not MIT | The page's address, world, palette, timing |
| Remotion **(yes)** | A product film in React, by its `remotion-best-practices` skill | The project already uses Remotion | Any other film (HyperFrames) | `npm i -E remotion@4.0.548`; free up to three people, then paid | Stageshow screens |
| **Polish and critique** (`polish`, `critique`; `pomeranian-review` runs them; a pick only when polish is the job) | | | | | |
| Impeccable (`detect`, `polish`, `critique`) | Detector and critic; polish keeps the look | Its direction won (binds), else advises | | Model calls; `critique` only from the session; with a live canvas, `detect` reads the built files | Running page, bar |
| Taste (`inspect.mjs`, `lint.mjs`) | Checker and copy critic on a public page | Its direction won (binds), else advises | | node | Running page, register |
| `make-interfaces-feel-better`, then `emil-design-eng` | The last 10%: alignment, radii, wrapping, hit areas | Every finish | | Skill | Built screens |
| **Platform practice** (`platform`) | | | | | |
| Modern Web Guidance (`modern-web-guidance`) | The browser makers' current way to build each pattern; `legacy-scan` on source | Every build; an evaluation | Backend | Skill; `{ "telemetry": false }` in `~/.mwgrc` stops it sending queries | The pattern in 2 to 5 words, no product names |
| **Accessibility** (`accessibility`) | | | | | |
| `accessibility`, `frontend-a11y`, chrome-devtools a11y tree | Reading order, announcements, focus flow | A complex widget | `measure.mjs` covers it | Skill, browser | The states |
| **Hostile content** (`hostile content`) | | | | | |
| `break-ui` | Worst-case data with a fix per break | User-entered content | The standing fragments suffice; never a shipped toggle (walk its cases) | Skill | The component |
| **Measurement** (`measurement`; `measure.mjs --steps` always runs, the floor, not a pick) | | | | | |
| chrome-devtools MCP | Traces, Lighthouse | A page is slow (the measure times a slow phone) | | Browser | Address |
| playwright MCP, `e2e-testing` | Journeys across pages and logins | A steps file cannot walk it | | Browser | The journey |
| `browser-qa` | Ship or not, after deploy | A deployed build | Local only | Browser | Address |

Also **(yes)**: Inspo MCP, the Figma MCP, the awwwards `/jury` (observations only),
paid template libraries. An MCP loads only for its job. Routed by part, each card naming
what to open and when (`route.mjs --tool <id>`): Scrolltide AI Studio (scroll moment),
Lemo-Opuscar (film), Visualize (explainer), antialgorithm (open names and ideas).

## Briefing each tool

Translate the brief into each tool's format; never paste it whole. Never a style word
("quiet", "sleek", a colour): the tool decides the look. The world sentence and
the bar travel with every brief; the tool's questions are answered from the brief. **With
nobody to answer, each tool runs its unattended path, never skipped:** Impeccable
code-first (`"buildPath": "code"`), Taste's `draw.mjs` (one direction, written into the
brief's Direction; a finding this guide's task rules overrule is named as overruled), then
`inspect.mjs` on a public page. "Floor only" while a fitting tool is installed is a skipped
tool. The result's ledger marks each required tool as run, or why not (not installed; a person needed and no unattended
path; the brief's own words), and `result-check.mjs --brief` refuses the rest.

- **Impeccable or Taste, the design lead.** Started as its agent with the one-line prompt
  `route.mjs` or `improve.mjs` prints; `PRODUCT.md` and `.pomeranian/lead.md` carry the
  brief, and its own process (Impeccable's modes, Taste's deal) does the rest, the brand's
  palette and type kept when it fixes them.
- **Motion tools.** One line per delight-plan moment: what happens, why it moves, how long
  the user waits, the register. A signature moment may take its own curve; the rest move
  at `delight.md` section 5.
- **Component libraries.** The component, its states, the tokens; never its default look.
- **Critics.** The running page, the bar, the register; never the builder's opinion.

## Fetching and sources

A library goes into the project like any dependency, at an exact version, its source read
first. Nothing is installed or downloaded to run without the owner's yes (a caller's, given up front, counts): a missing tool is
named in the hand-over with its source below, and the work goes on with what is installed,
then `look.md`'s recipes; a critic runs only when installed. The component and transition
CLIs (`npx shadcn`, `npx transitions-dev`, a registry `add`) copy pinned source into the
project as the build's own work, each listed with its licence. A licence that limits
selling or use (Commons Clause, non-commercial, none) waits for the owner's yes. A page the
owner named is read as the task; a page found by a search is named in the hand-over.
Without that yes, a missing tool is an open decision, never a fetch. Sources on GitHub: Impeccable
`pbakaus/impeccable`, Taste `Leonxlnx/taste-skill`, the motion skills `emilkowalski/skills`,
GSAP `greensock/gsap-skills`, stageshow `benjitaylor/skills`, hairline
`lucasmarkes/hairline`, Hallmark `nutlope/hallmark`, awwwards `juliobsz/skills`,
oil-motion `oil-oil/oil-motion`, `czlonkowski/blender-web-3d-skill`, HyperFrames
`heygen-com/hyperframes`, `VoltAgent/awesome-design-md`, Remotion `remotion-dev/remotion`,
rough.js `rough-stuff/rough`, rough-notation `rough-stuff/rough-notation`, sakuga-vfx
`finktheartist/sakuga-vfx`, WebGL fluid `michaelbrusegard/WebGL-Fluid-Enhanced`, pixelfx
`patch-gg/pixelfx`, huashu-motion `alchaincyf/huashu-motion`, Modern Web Guidance `GoogleChrome/modern-web-guidance`.

Stale, never chosen: Vaul,
Typetura, Huetone, Theatre.js, `@tremor/react`, gltfjsx. Never routed: huashu-art-motion (it copies named shows and clones voices).
