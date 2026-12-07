# Tools: which one, for which job

## The selection rule

1. Start from the job and the surface (the brief's Job, Screens, Register).
2. The floor is the project's own components; else the kit: shadcn on Base UI plus the
   proven blocks and micro-interactions in `kit/README.md`, themed through
   `assets/tokens.css`. For an app screen, start from a proven block whose job matches.
   **The default stack**, when the project has none, is the kit itself (its README says
   how to start from it): React and Vite, the world's picture as real SVG drawn from the
   data, Motion for interaction, and Paper Shaders, GSAP or the kit's scenes where the
   world calls for them, within the rules on reduced motion, speed and access.
3. Add a tool only for a job the floor and the model alone don't do well, and write the
   reason in the brief's Tools line ("figures: NumberFlow, the total changes in place").
4. One tool per job, never two.
5. Prefer the tool already installed.
6. A third-party install, MCP, hook or paid account needs the owner's yes after a read of
   its source. Rows marked **(yes)** wait for it; meanwhile the next row runs.

**Conflict.** One world owns the screen: the tool whose direction won writes the system,
and others give parts, never a second look; a clashing part is redone in the world. The
winning tool's critic binds; the other's advises. The brief's placement beats any tool's
layout.

**Signature.** A public page, or a new product finding its identity, ships one effect as
a pick of its own (the `signature` part). On a screen used all day, motion and pictures
serve the task, never decoration: the drawn working element, a figure that rolls in place
(NumberFlow), a view transition (transitions-dev), never a loop. A change inside an
existing product keeps its effects. `effects-and-trends.md`'s five questions choose the
effect, and the effect names the tool. Public page: a shader ground (Paper Shaders), 3D
(React Three Fiber) or a scroll scene (GSAP, or `epic-design` with no WebGL).

Each pick is a Tools line entry, keyed by the part names in
`code` below (the keys of `assets/routing-cases.json`).

## The table

| Tool | The job only it does | Use when | Not when | Cost | Needs from us |
|---|---|---|---|---|---|
| **Direction** (`directions`: one pick, a second direction is the user's call, or a `thorough` run's; `system` is the winner's, except from a reference site, where designlang's extraction is the `system` pick) | | | | | |
| Impeccable | Directions from the audience's world; live variants in place | An existing product or site; a screen people work in; a personal site (experience mode) | A change inside an existing look | Skill, a fetched binary, model calls | `PRODUCT.md`, surface brief |
| Taste (`design-taste-frontend`) | Researched directions with section blueprints | A new public page, art- or image-led (company websites only, since its 2.5) | Editing an existing site; app screens and internal tools (Impeccable) | Skill; node | World sentence, job, the brief's order |
| designlang **(yes, unless installed)** | A site's tokens and `DESIGN.md`, extracted | The owner gave a reference site (`from-a-reference.md`) | No reference | `npm i -g -E designlang@13.4.1`, MIT; network, browser | The address |
| awesome-design-md **(yes)** | Written design systems of well-known products, one `DESIGN.md` each | The owner named a product as the reference (`from-a-reference.md`) | No named product | Read one file from `VoltAgent/awesome-design-md` at commit `dd50aa8`, MIT; first, for orientation. designlang then captures the live page, and that capture is the `system` pick | The product named |
| better-design systems | About a hundred finished systems as shadcn themes | A third direction, no brand | A brand exists; a company's look | `npx shadcn@4.23.0 add <registry url>`, network | The world to push toward |
| Hallmark **(yes)** | Templates to pick from; `sloplint --before/--kept` | The person wants to pick a template | Otherwise | Third-party skill | |
| **Type** (`type`; the floor is the direction's pair on the `tokens.css` scale) | | | | | |
| Google Fonts, Fontshare, Velvetyne | Real faces, self-hosted | A new direction | The brand fixes the face | Download | Each face's licence read |
| Utopia | One fluid `clamp()` scale | A public page | A work screen | None | Two widths |
| **Layout** (`layout`) | | | | | |
| Impeccable `layout`, `typeset` | Regroups an existing screen's order, rhythm and type | An existing screen's composition or type is off | A new build (the direction owns it) | As Impeccable | The brief's placement |
| **Components** (`components`, `drawer`, `chart`) | | | | | |
| The floor | Accessible controls on the system | Always first | | Installed, or `npx shadcn@4.23.0` | Component, states, tokens |
| Base UI | Swipe drawer, combobox, one-time code | A drawer or sheet in React | Plain HTML: native `<dialog>` | npm | Tokens |
| better-design registry | Micro-interactions with character; model-interface blocks | A new piece joins only through the kit's gate (`kit/README.md`) | The floor has it | `npx shadcn@4.23.0 add`; needs `motion` | Its source read |
| React Bits **(yes: Commons Clause)** | One show-stopper piece | React, the direction needs one | A second piece; not React | `npx shadcn@4.23.0 add`; Commons Clause | Its source read |
| `dataviz` with Recharts | A chart that reads right | Any chart | One figure | With shadcn | Units, `screens.md` §12 |
| **Motion** (`motion`, `figures`, `frame animation`; values and library in `delight.md`) | | | | | |
| transitions-dev, then transitions-polish | Ready CSS transitions for components and thinking states | Component motion; a quiet screen's view transition | Motion the plan doesn't name | `npx transitions-dev@0.3.0 add`, free ones need no account | Timing tokens |
| Motion skills (`animate`, `choreograph`, `gestures`) | One animation decided in order; several together; drag and sheets | A delight moment no recipe covers | A standard transition | Skill | The moment |
| GSAP (`gsap-*` skills) | Timelines and scroll scrubbing | A sequence or scroll scene | One enter or hover | npm | The moment |
| NumberFlow | A figure that rolls to its new value | A figure changes in place | Static figures | `npm i -E @number-flow/react@0.6.2` | The format |
| sakuga-vfx | A control that reacts like a hand-drawn animation when used: it squashes, bursts and throws drawn smoke and sound-effect lettering, then rests plain | A playful consumer product or a game: the one confirm, check-off or achievement the delight plan names | A screen used all day; a form people fill to get something done; money, health or anything that went wrong; a second moment on the same screen | `npx shadcn@4.23.0 add finktheartist/sakuga-vfx/<control>` (commit `58e1fae`), MIT: one file per control, no dependencies, about 47 kB; real buttons and inputs inside, calm under reduced motion | Its `--sk-*` colours set from the tokens; the moment |
| oil-motion **(yes)** | Frames from a video driven by scroll, pointer or drag | Footage to scrub | No footage; else GSAP on a `<canvas>` | Python, ffmpeg | The footage |
| **Signature effects** (`signature`, `3d`) | | | | | |
| Paper Shaders | Grounds and pictures: dither, halftone, grain, mesh | A public page's ground; a dithered picture on a quiet screen | Behind work content | `npm i -E @paper-design/shaders-react@0.0.82`, any stack | A still for reduced motion |
| WebGL fluid (`webgl-fluid-enhanced`) | Colour that swirls like ink in water behind the pointer: a real fluid simulation | A public page whose world is ink, paint, liquid or play, on the first screen | Behind text people read; a work screen; the only picture on a phone | `npm i -E webgl-fluid-enhanced@0.8.0`, MIT, any stack; runs every frame until paused | The palette in hex; the atmosphere rules (`effects-and-trends.md`) |
| `epic-design` | Scroll storytelling in 2.5D, no WebGL | A cinematic public page | A work screen | Skill | Scenes in the brief's order |
| scroll-craft **(yes)** | A whole page where scroll is the timeline: video scrubbed, pinned acts, a layered hero, a page grammar checked against earlier builds | A public page whose brief is the scroll experience itself | A product screen; one scroll scene (GSAP); 2.5D effects in a normal page (`epic-design`) | Plugin (MIT), Chrome, ffmpeg; its image and video generation is a paid third-party service that receives your images, off unless the owner says yes | Real brand photos and footage, or that yes |
| React Three Fiber with drei | Real 3D, compressed by glTF-Transform | A page built around one object | Decoration | npm, heavy | A model or a primitive |
| Stable Fast 3D **(yes: the photo leaves the machine)** | One photo or sketch to a textured GLB | This product's own object in a diorama or hero; nothing procedural or CC0 fits | A stylised clay object (procedural primitives); a character | Hosted Space `stabilityai/stable-fast-3d` (sends the photo to a service), or local on CPU from `Stability-AI/stable-fast-3d` at commit `ff21fc4`; Stability Community License: register, ends above $1M revenue; never bundle the weights, the output GLB is yours | Then `blender-web-3d-skill` to decimate and compress; a still for reduced motion |
| Spark **(yes)** | A real place or product as a gaussian splat, mixed with three.js | A hero where the real thing, captured, is the point | Anything a photo does as well; low-end phones without the poster | `npm i -E @sparkjsdev/spark@2.4.0`, MIT; capture with a phone app, never the graphdeco trainer (non-commercial) | A compressed SPZ or SOG file; a poster still |
| blender-web-3d-skill **(yes)** | Headless Blender to GLB to Three.js | The object must be modelled | A primitive will do | Blender, third-party | The object |
| **Imagery** (`imagery`, `demo`; `visuals.md` picks the family first) | | | | | |
| The kit's scenes | Isometric line scene, exploded layer stack, soft 3D diorama, product stage, scroll film | A process, a product among its tools, a warm consumer story, the product as an object, a place travelled by scrolling | One figure answers the job | In `kit/`; the diorama adds three.js | Tokens, still frame |
| 3dicons | CC0 rendered 3D objects | One object, no time to model | A scene with its own light | Download, CC0 | Credit optional |
| `dimensional-drawing` | Anatomy or spec sheet of a component | How a component is built | Marketing hero | Skill | The component |
| One icon set (Lucide, Phosphor, Tabler) | Icons in the text colour | One set per project | The project has one | npm | |
| hairline | Interactive isometric line figures | A drawn device in line | Photographs fit better | `npm i -E @lucasmarkes/hairline@0.5.1` | The figure |
| rough.js, rough-notation | Shapes drawn by hand: sketchy lines and hatched fills; a hand-drawn circle or underline on words | An explainer or a docs diagram that should read as a whiteboard sketch; an idea shown as not final; a world that is hand-made | A chart people read figures from (`dataviz`); a work screen; words drawn by it | `npm i -E roughjs@4.6.6 rough-notation@0.5.1`, MIT, about 9 kB and 3 kB | A fixed `seed`; colours from the tokens; real text |
| pixelfx | Pixel-art effects as small code: fire, sparks, pickups, transitions | A game, or a product whose world is pixel art | Any other product | `npm i github:patch-gg/pixelfx#5294518`, or copy one effect's file, MIT | A palette ramp from the tokens; a still for reduced motion (it has none) |
| `stageshow` | The product's own UI as the hero; cursor demos | The product is the picture | A screenshot is enough | Skill | The built screens |
| HyperFrames **(yes)** | A product film rendered from plain HTML, on this machine | A product film | A still; a demo inside the page (`stageshow`); a directed film with its own score (huashu-motion) | `npm i -E hyperframes@0.10.15`, Apache-2.0; Node 22, ffmpeg, headless Chrome. Its `share`, cloud render and hosted media need a second yes | Stageshow screens, the timing tokens |
| huashu-motion **(yes)** | A launch or explainer film an agent directs: three directions, a score written to the cuts, then changes made by pointing at a frame in a local studio | The owner wants a film with music and wants to steer it frame by frame | The built screens filmed as they are (HyperFrames); a demo inside the page (`stageshow`) | `npx skills add alchaincyf/huashu-motion` (v0.6.1, commit `69b9195`), MIT; Node 22, the installed Chrome, ffmpeg; GSAP under its no-charge licence. Its voice downloads speech models on first use; its cartoon character and music library are not MIT | The built page's address for its `grab`, the world sentence, the palette and the timing tokens |
| Remotion **(yes)** | A product film in React | The project already uses Remotion | Any other film (HyperFrames) | `npm i -E remotion@4.0.548`, with its own skills, on this machine. Free for one person or a company of up to three; a larger company needs its paid licence | Stageshow screens |
| **Polish and critique** (`polish`, `critique`; `pomeranian-review` runs them; a pick only when polish is the job) | | | | | |
| Impeccable (`detect`, `polish`, `critique`) | Detector and critic; polish keeps the look | Its direction won (binds), else advises | | Model calls; `critique` only from the session | Running page, bar |
| Taste (`consistency.mjs`, `copy-lint.mjs`) | Checker and copy critic on a public page | Its direction won (binds), else advises | | node | Running page, register |
| `make-interfaces-feel-better`, then `emil-design-eng` | The last 10%: alignment, radii, wrapping, hit areas | Every finish | | Skill | Built screens |
| **Accessibility** (`accessibility`) | | | | | |
| `accessibility`, `frontend-a11y`, chrome-devtools a11y tree | Reading order, announcements, focus flow | A complex widget | `measure.mjs` covers it | Skill, browser | The states |
| **Hostile content** (`hostile content`) | | | | | |
| `break-ui` | Worst-case data with a fix per break | User-entered content | The standing fragments suffice | Skill | The component |
| **Measurement** (`measurement`; `measure.mjs --steps` always runs, the floor, not a pick) | | | | | |
| chrome-devtools MCP | Traces, Lighthouse | A page is slow | Speed is fine | Browser | Address |
| playwright MCP, `e2e-testing` | Journeys across pages and logins | A steps file cannot walk it | It can | Browser | The journey |
| `browser-qa` | Ship or not, after deploy | A deployed build | Local only | Browser | Address |

Also **(yes)**: Inspo MCP, the Figma MCP, the awwwards `/jury` (observations as receipts,
score ignored), Limora, paid template libraries. An MCP loads only for its job.

## Briefing each tool

Translate the brief into each tool's format; never paste it whole. The world sentence and
the bar travel with every tool's brief. Answer its questions from the brief. **With nobody
to answer, each tool runs its unattended path, never skipped:** Impeccable code-first
(`"buildPath": "code"`), Taste's `start.mjs deal` and then `gate.mjs` on a public page.
"Floor only" while a fitting tool is installed is a skipped tool. `scripts/route.mjs`
applies this table to a filled brief and prints each routed tool with its part and reason;
the result's ledger marks each as run, or why not (not installed; a person needed and no
unattended path; the brief's own words), and `result-check.mjs --brief` refuses the rest.

- **Impeccable.** Its `PRODUCT.md`, surface brief and direction modes, filled from the
  brief as its own docs say: product truth only, inferred lines marked.
- **Taste.** Its deal, filled from the brief as its own docs say: one taken, the brand's
  palette and type kept when it fixes them.
- **Motion tools.** One line per delight-plan moment: what happens, why it moves, how long
  the user waits, the register. A signature moment may take its own curve; the rest move
  at `delight.md` section 5.
- **Component libraries.** The component, its states, the tokens; never its default look.
- **Critics.** The running page, the bar, the register; never the builder's opinion.

## Fetching and sources

A library goes into the project like any dependency, at an exact version, its source read
first. Nothing is installed or downloaded to run without the owner's yes: a missing skill
or tool is named in the hand-over with its source below, and the work goes on with the
installed tools, then `look.md`'s recipes. A critic runs only when it is installed, never
through a download. A project dependency is the build's own work and needs no separate
yes: the component and transition CLIs (`npx shadcn`, `npx transitions-dev`, a registry
`add`) copy pinned source into the project, and each is listed in the hand-over with its
licence. A licence that limits selling or use (Commons Clause, non-commercial, no licence
at all) is never taken on the build's own word: it waits for the owner's yes. Reading a page the owner named is the task itself; a page found by a
search is named in the hand-over. Called by an agent, the missing tool is an open
decision, never a fetch. Sources on GitHub: Impeccable
`pbakaus/impeccable`, Taste `Leonxlnx/taste-skill`, the motion skills `emilkowalski/skills`,
GSAP `greensock/gsap-skills`, stageshow `benjitaylor/skills`, hairline
`lucasmarkes/hairline`, Hallmark `nutlope/hallmark`, awwwards `juliobsz/skills`,
oil-motion `oil-oil/oil-motion`, `czlonkowski/blender-web-3d-skill`, HyperFrames
`heygen-com/hyperframes`, `VoltAgent/awesome-design-md`, Remotion `remotion-dev/remotion`,
rough.js `rough-stuff/rough`, rough-notation `rough-stuff/rough-notation`, sakuga-vfx
`finktheartist/sakuga-vfx`, WebGL fluid `michaelbrusegard/WebGL-Fluid-Enhanced`, pixelfx
`patch-gg/pixelfx`, huashu-motion `alchaincyf/huashu-motion`.

Check every licence; nothing imitates another company's brand. Stale, never chosen: Vaul,
Typetura, Huetone, Theatre.js, `@tremor/react`, gltfjsx. Read, not routed: manim (a
maths film made outside the page) and huashu-art-motion (its films copy named shows and it
clones voices).
