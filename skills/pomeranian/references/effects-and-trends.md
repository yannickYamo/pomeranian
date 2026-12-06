# Effects and trends: what the words mean

Written in late 2026; trends date quickly. Use this to recognise an effect when the owner or a reference names
it. The definitions are standard. A public page or a new product's identity ships one signature effect; a quiet screen adds one only when the brief asks (`tools.md`, "Signature");
which effect it is, is decided by the five questions at the end, for this subject, and
by the owner where it matters. For the name of a motion effect, use `animation-vocabulary`.

## Texture and surface

| Effect | What it is |
|---|---|
| Dithering | Tone drawn with patterns of single-colour pixels (Bayer, Floyd-Steinberg, Atkinson) |
| ASCII art | A picture or a video drawn in characters |
| Halftone | Tone drawn with dots of varying size, from print |
| Grain, noise | A fine random texture over flat colour; it also stops banding in a large gradient |
| Mesh or aurora gradient | Soft blended blobs of colour |
| Glass | A translucent blurred panel; only on controls and navigation (`look.md` section 7) |
| Liquid glass | Apple's 2025 refracting material; in a native Apple app it is the system component (`liquid-glass-design`) |
| Shader ground | A WebGL field behind the page (Paper Shaders in `tools.md`, or OGL) |
| Skeuomorphic, metal, bevel | Surfaces drawn as physical materials |
| Brutalism | Raw type, hard borders, no softening |
| Squircle | A corner with continuous curvature |
| Hand-drawn, sketchy | Lines that wobble like a pen, fills hatched by hand (rough.js) |
| Pixel art effects | Fire, sparks and pickups drawn on a coarse pixel grid (pixelfx) |

## Layout and navigation

| Effect | What it is |
|---|---|
| Infinite canvas | A surface that pans and zooms without edges, in place of a scrolling page. It needs zoom to fit, a way home, keyboard panning and a list view of the same content |
| Bento | A grid of tiles of mixed sizes |
| Logo wall, logo marquee | Customer logos in a row, sometimes scrolling |
| Scroll film | Sections pinned and animated by the scroll (`epic-design`) |
| Parallax | Layers moving at different rates |
| Carousel | Items shown one at a time |
| Dark page with one neon accent | Near-black ground, one glowing colour |

## Type and marks

| Effect | What it is |
|---|---|
| Disco logo | A mark rebuilt from mirror tiles like a disco ball: a fashion of May 2026, copied within days and withdrawn by its originator |
| Kinetic type | Words that move as the message |
| Text scramble, typewriter | Characters cycling or typed out |
| Weight wave | A variable font's weight rippling through a word |
| One word in italic serif | A single emphasised word in a different face |
| Gradient text | A headline filled with a gradient |

## Pointer and interaction

| Effect | What it is |
|---|---|
| Magnetic button | A button that leans toward the pointer |
| Pointer light, spotlight border | A glow that follows the pointer over a card |
| Custom cursor | The pointer replaced |
| Tilt card | A card rotating in 3D under the pointer |
| Confetti | A burst on completion |
| Fluid cursor, ink in water | Colour the pointer stirs, settling like dye (WebGL fluid) |
| Sakuga reaction | A control that squashes and bursts like a key frame of hand-drawn animation (sakuga-vfx) |
| Isometric line figure | A line drawing in isometric view that answers the pointer (`hairline-create`) |

## Heavy pieces: a 3D model, a scroll-scrubbed video, a frame sequence
A centrepiece that is heavy must not cost the page its first second.
- The first paint is a still of it, at its final size. The heavy part loads after the
  first screen is usable, and only near the viewport.
- A budget: the page stays under its usual weight before the piece starts loading; a
  frame sequence is compressed stills at the shown size, not a video at 4K.
- Reduced motion, no WebGL and a slow phone all get the still, and lose nothing they
  need: every word and every action is in the page, never only in the scene.
- Scroll stays the user's: the piece follows the scroll, it never takes it over or
  pins the page for more than one screen.
- A 3D object that can be turned answers the keyboard and has a reset.

## Stage compositions: a first screen built around one thing
The loud public pages of 2026 are mostly one of these. Each is a composition, not an
effect: it needs a picture or footage of this product, and it is only as good as that.

| Composition | What it is | Built with | It needs |
|---|---|---|---|
| Product stage | The object in front of a word set as large as the screen, on a ground that changes with the item picked | `kit/src/components/scenes/product-stage` | A cut-out of each item, lit alike |
| Scroll film | Footage scrubbed by the scroll: a camera move through a place, a product assembling | `kit/src/components/scenes/scroll-film`; a whole page of it, scroll-craft | A frame sequence, or footage to cut into one (oil-motion) |
| Configurator | One 3D object whose colour or parts change on a press | React Three Fiber | A model with named materials |
| Gallery walk, tunnel | Pictures hung in a 3D room or along a tube the scroll travels | React Three Fiber, with a plain grid of the same pictures | The pictures, and their order |
| Shelf, wall | A row of objects; picking one brings it forward with its details | Product stage's parts, or React Three Fiber | A cut-out of each object |
| Particle figure | A shape drawn in points that gather and scatter | React Three Fiber points, or OGL | A model or a depth picture to sample |

- **One per page, on the first screen.** Below it the page is a page: words, proof, the action.
- **The picture is the work.** A composition with a stock or mismatched picture reads as a
  template at once. Every item is lit from the same side, cut out cleanly, at one scale.
- **The words do not wait for it.** The name, the line and the action are in the page
  before the picture arrives and are never part of it.
- The heavy-piece rules above hold for each, and `measure.mjs` fails a film that is not
  muted and inline, has no poster, or still plays under reduced motion.

## Atmospheres: a living sky behind the first screen
The background that makes a page feel like a place: a galaxy, a sky torn open, an eclipse.
Light, gas and fluid are drawn live by one fragment shader: no file to load, the
project's own colours, and it leans with the pointer. A thing with objects in it (a
floating island, a character, a city) is a film, and follows the film rules above.

| Atmosphere | How it is drawn | It says |
|---|---|---|
| Nebula | Noise fed back into its own position twice, so the gas folds; dust lanes dim the stars behind | Vast, unhurried, unknown |
| Spiral galaxy | Two arms on a logarithmic spiral in a tilted disc, knots of light along them, a hot core | Scale, a centre everything turns on |
| Eclipse, corona | A dark disc; flames from noise read around the circle and thinned with distance; a thin bright ring | An arrival, one moment |
| Planet horizon | A huge circle below the screen: a thin bright line of air, a wide haze, lights on the night side | Overview, reach, calm |
| Aurora | Curtains hung from wavering lines, fading upwards, streaked along their length | Quiet wonder, the north, signal |
| Torn sky, rift | A ragged line that breathes open in a clouded sky; another sky through it, its light spilling on the clouds | A break from before, a way through |
| Black hole | A disc of light bent round a dark circle: the far side lifted above it, one side brighter | Gravity, the irreversible |
| Warp, star tunnel | Stars streaked from one vanishing point, faster towards the edge | Speed, departure |
| Liquid chrome, silk | A height field from slow noise, lit as metal or as cloth with one soft highlight | Luxury, material, calm |
| Dot terrain | A grid of points lifted by a travelling wave, fading with distance | Data, signal, the measurable |
| Light sweep, horizon glow | One soft band of light on black, drifting; the quietest of these | Focus, a product about to appear |

- **In the kit:** `scenes/atmosphere` draws the first six (`kind`), each from four colours:
  the ground and three lights. Pass the project's palette; the atmosphere's own colours are
  a starting point, never the brand. The others are built the same way, from its hook.
- **Chosen by what it says**, from the brief's world, never because it is impressive. One
  per page, behind the first screen or one chapter; a page of them is a screensaver.
- **Slow.** A sky moves at the edge of notice: a nebula takes a minute to change shape.
  Fast motion behind words is a distraction, and it is what makes these look cheap.
- **The words win.** They sit on a scrim of the ground colour, and the brightest part of
  the picture is composed away from them. The measure reads their contrast from the
  pixels behind them, so a project's brighter palette fails where it really fails.
- **It costs nothing when unseen.** Drawn only on screen and with the tab in front, at 1.5
  canvas pixels per pixel at most, smaller when frames run late. It has a pause control,
  one still frame under reduced motion, and the ground alone where WebGL is missing.
- **Depth comes from layers:** far stars that barely move, the body, a near haze, and a
  vignette. Dithered by one grey level, or a dark gradient bands.

## Borrowed effects, wired with their context
Each of these is someone else's tool. What Pomeranian adds is when it belongs, where it
never goes, and the wiring that keeps the page's rules. The rows are in `tools.md`.

**Hand-drawn diagram (rough.js).** It says "this is how it works, sketched for you". For an
explainer or a docs page; never for figures someone reads. The drawing is the same on
every load, its colours are the tokens, and every word is real text.

```js
import rough from "roughjs"; // roughjs@4.6.6
const ink = getComputedStyle(document.documentElement).getPropertyValue("--text").trim();
const rc = rough.svg(svg); // an <svg> with a viewBox, its <text> labels already in it
svg.prepend(rc.rectangle(8, 8, 168, 56, { seed: 7, roughness: 1.2, stroke: ink, bowing: 1 }));
svg.prepend(rc.line(176, 36, 240, 36, { seed: 8, stroke: ink }));
```

To mark one phrase in running text, `annotate(el, { type: "underline", color, animate:
!matchMedia("(prefers-reduced-motion: reduce)").matches }).show()` from rough-notation:
one mark per screen, on the words the page is about.

**Sakuga reaction (sakuga-vfx).** It says "that counted". For the one moment a playful
product celebrates: the day checked off, the level done. Never on a work screen or a
form, never on money, health or an error, and one per screen. The control inside is a
real button or input, so the label and the state are still the page's job.

```html
<script src="/sakuga-vfx/checkbox.js"></script>
<style>:root { --sk-acc: var(--accent); --sk-ink: var(--text); }</style>
<sakuga-checkbox>Day 12 done</sakuga-checkbox>
```

**Fluid cursor (WebGL fluid).** It says "touch it, it is alive". A public first screen whose
world is ink, paint or play. It follows the atmosphere rules above: the words on their own
scrim, paused when off screen or the tab is hidden, a pause control, and the ground alone
under reduced motion. The library reads hex only, and its canvas takes the pointer, so the
words layer lets the pointer through except on its links and buttons.

```js
import Fluid from "webgl-fluid-enhanced"; // webgl-fluid-enhanced@0.8.0
const hex = (css) => {
  const c = new OffscreenCanvas(1, 1).getContext("2d");
  c.fillStyle = css;
  c.fillRect(0, 0, 1, 1);
  return "#" + [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((n) => n.toString(16).padStart(2, "0")).join("");
};
const token = (name) => hex(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
const fluid = new Fluid(stage);
fluid.setConfig({ backgroundColor: token("--ground"), colorPalette: [token("--accent")], colorful: false,
  brightness: 0.4, bloom: false, sunrays: false, densityDissipation: 2 });
let seen = true, paused = false, pressed = false;
const want = (pause) => { if (pause !== paused) paused = fluid.togglePause(); };
const settle = () => want(!seen || document.hidden || pressed);
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  fluid.start();
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; settle(); }).observe(stage);
  document.addEventListener("visibilitychange", settle);
}
// The pause button sets `pressed` and calls settle(); on unmount, fluid.stop().
```

**Pixel art effects (pixelfx).** For a game, or a product whose world is pixel art; any other
page reads as a game it is not. Copy the one effect it needs, pass the tokens as its
palette ramp, scale the canvas with `image-rendering: pixelated`, and show the last frame
under reduced motion, which the library does not do for you.

**A directed film (huashu-motion, yes).** When the owner wants a launch film with music
and wants to steer it by pointing at frames. Pomeranian briefs it: the built page's
address for its `om grab`, the world sentence, the palette and the timing tokens, then
the owner picks one of its three directions. It renders on this machine and posts
nothing; the hand-over names the film file and the music's licence. The built screens
filmed as they are stay with HyperFrames.

## Where the picture comes from
In this order, and the hand-over says which:
1. **The owner's own:** product photographs, renders, footage. Ask for them before
   anything is made.
2. **Drawn or modelled for this product:** an SVG drawing, primitives in React Three
   Fiber, a CC0 object (3dicons), a model from a photo (`tools.md`).
3. **Generated (yes):** an image or video model the owner already uses. The prompt leaves
   the machine and may cost money, so it waits for the owner; called by an agent it is an
   open decision, and the composition ships with a drawn stand-in. Never a real person's
   likeness, another company's product or a mark. The source and the licence are recorded
   beside each file.
- A sequence is exported at the size it is shown, as compressed stills: 40 to 80 frames
  carry one screen of scrolling.

## The expressive register: a personal or portfolio site
Where the person is the product, the page may be an experience. The bar is in
`look.md` section 1; reach it from this person's world, never by copying it.
- **The world comes from the person.** Ask one or two questions, never a form: a book, a
  film, an era or an obsession they love. The tools cannot invent this; brief them with it.
- **The world runs as chapters.** Section names, the images and the rhythm (dark ink and
  paper alternating, like turning pages) all come from it, not only the hero.
- **The tools:** Impeccable's experience mode for the direction; `epic-design` and
  `gsap-scrolltrigger` for the scroll scenes; one shader canvas behind the page (Paper
  Shaders at an exact version, or OGL) with a scene per chapter and a grain overlay.
- **A still, sober version** of the same page, linked openly; reduced motion, no WebGL
  and a slow phone get it, with every word and action. The heavy-piece rules above hold.
- **Archive images, not generated ones:** Wikimedia Commons, Library of Congress,
  Rijksmuseum, Wellcome Collection, Biodiversity Heritage Library. Public domain or CC only, the source
  recorded for each, a mono caption with the source under each, and a colophon listing
  the faces and the image licences.
- Each move still passes the five questions below.

## How to decide, in one pass
1. Does the subject call for it? A dithered photograph on a bakery's page does not.
2. Is it the page's one signature move, or the fourth?
3. Does it survive a phone, reduced motion and a slow processor?
4. Would the page be clearer without it? Then it is the wrong effect: take the next
   one that carries the world, at a lower volume, or none on a quiet screen. Asked for on
   a quiet register, it is static or one moment that speeds the work, never a loop
   (`tools.md`, "Signature").
5. Was it your first idea? Name your first three, discard them, and look at the fourth.
