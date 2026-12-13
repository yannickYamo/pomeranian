# Visuals: illustrations, scenes and pictures that look designed

A visual earns its place when it explains something faster than words: how the product
works, where it sits among a team's tools, what changes for the customer.
Decoration is not a reason. This file picks the visual from that job, starts it
from a proven block or a tool in `tools.md`, and checks it.

## 1. Start from the sentence

First write the visual's one sentence: "This shows [the customer's
thing] going from [before] to [after] through [the product's steps]." Its parts are the
product's real steps, names and figures. If the sentence will not come, the page needs a
screenshot or a figure, not an illustration.

## 2. Pick the family by what it must show

| What it must show | Family | Start from | Register |
|---|---|---|---|
| A process, step by step | Isometric line scene: objects on a grid, connectors, the active step lit | `kit/src/components/scenes/iso-line` | Loud; quiet: `still` only |
| Where the product sits among other tools, or what sits under a feature | Exploded layer stack: real interface on tilted planes, labels on leader lines | `kit/src/components/scenes/layer-stack` | Loud; quiet: `still` only |
| A warm story for a consumer product | Soft 3D diorama: rounded objects on a board, soft light, floating labels | React Three Fiber, modelled new; `scenes/diorama` for a process | Loud |
| A playful first screen | Physics shapes: soft pastel primitives that collide, settle and yield to the pointer | `kit/src/components/scenes/shapes` | Loud; quiet: still |
| One object that answers the pointer | Interactive line figure | hairline (`hairline-create`) | Quiet or loud |
| The product itself is the picture | The product's own UI as the hero, cursor demos | `stageshow` | Either |
| A ground or a picture with texture | Dither, halftone, grain, mesh | Paper Shaders | Loud; static when quiet |
| One product, or a few of a kind, shown as the object itself | Product stage: the object before a huge word, the ground changing with the pick | `kit/src/components/scenes/product-stage` | Loud |
| A feeling of place behind the first screen: vast, calm, an arrival, a way through | Atmosphere: a nebula, galaxy, eclipse, planet horizon, aurora or torn sky drawn live by a shader | `kit/src/components/scenes/atmosphere` | Loud; quiet: the light sweep, or none |
| A place, a making or a journey, travelled by scrolling | Scroll film: stills scrubbed by the scroll, with chapters of words | `kit/src/components/scenes/scroll-film` | Loud; quiet: `still` only |
| One real 3D object | A model in the page | React Three Fiber; 3dicons (CC0); from a photo, Stable Fast 3D **(yes)**; `blender-web-3d-skill` **(yes)** | Loud |
| A real place or product, captured | A gaussian splat in the page | Spark **(yes)**, with a poster still | Loud |
| A story told by scrolling | Pinned scenes, scrubbed video | GSAP; `epic-design`; scroll-craft **(yes)** | Loud |
| A film of the product, for a launch or a page | The built screens, moving, as a video file | HyperFrames **(yes)**, from `stageshow` screens | Loud |
| A launch film with music, directed shot by shot | A scored film the owner steers by pointing at frames | huashu-motion **(yes)**, from the built page | Loud |
| How a component is built | Anatomy or spec sheet | `dimensional-drawing` | Either |
| How something works, as a sketch: an idea, not a finished thing | Hand-drawn diagram: rough boxes and arrows, hatched fills, real labels | rough.js, with rough-notation to circle or underline the words that matter | Quiet or loud |
| A figure is the answer | The chart or the number itself, set large | `dataviz`, NumberFlow | Either |

One family per page section, and one signature per page (`tools.md`, "Signature"). On a
screen used all day, the visual is the working element itself (the table, the map, the chart), plain and precise, never a picture beside it.

## 3. A set of its own, from the customer's day

Borrowed pictures (emoji, a stock icon set, a gradient where a scene should be) are what
makes a product look like every other. On a public page or a visited screen, its own come from the brief's customer: the
**objects** that fill their day become the icons, and **where and when** they use the
product becomes the scene. A bakery's are a rolling pin, a bread box, a cargo bike, at
3 am by the oven.

A screen worked in all day takes none of this: its borrowed icons become one plain line
set at one stroke width, and it gets no scene.

- **Plan the slots first** (`measure.mjs --before` lists them): the icon set and the first
  scene are made first, the rest only once those two hold as one family.
- **One style sentence,** written once (medium, line, light, palette) and repeated word for
  word for every picture. A reference image is given only for a small object: given for a
  scene, the tool copies the first scene.
- **One shape per kind:** every card cover the same ratio, every step picture the same.
- **Icons as one sheet,** so they share a light, then `scripts/pictures.mjs split`. A scene
  beside words: `pictures.mjs edge` reads the colour its edge really has, for the page
  behind it. Every picture through `pictures.mjs shrink` before it ships.
- **The chrome stays quiet:** neutrals tinted toward the pictures and one accent, so the
  pictures carry the character.

## 4. Make it look crafted

- **One system:** one projection, one light direction, one line weight, one corner radius.
  Every face takes one of three tones from the tokens: top light, sides darker, ground
  darkest.
- **One accent,** on the thing the sentence is about: the active step, the new layer, the
  finished item. Everything else stays neutral.
- **Few objects:** three to seven, on a grid, with room around them. Remove one before
  adding detail.
- **Real text:** labels are HTML or SVG text in the page's type, never baked into a picture,
  and never the only carrier of meaning inside a tilted plane.
- **Finished when still:** the first frame and the reduced-motion frame are the finished
  picture. Motion tells one story (the step advances, the item moves on), pauses off
  screen, and anything that loops has a pause control. A loop is for a public page only;
  on a quiet screen the scene runs `still`.
- **Light and dark drawn apart:** ink on paper in light, lit objects in a dim room in dark;
  never an inverted copy.
- **Phone first:** at 390 px it re-lays out, by stacking, zooming or cutting objects, and
  never scrolls sideways.

## 5. Detail comes from the product, not from decoration

A scene block is the structure; the detail that makes it this product's is fed in, never
invented. Fill each layer from the brief, `PRODUCT.md` and the
copy file:
- **Names and figures:** each step, layer or station carries the product's real word and
  one real figure ("12 checks passed"), not "Step 1".
- **Real interface inside:** a plane or screen shows the product's own screen, built from
  the kit, with its real rows and labels, never grey bars.
- **Secondary objects:** two or three small things from the customer's world (a document,
  a tag, a cursor) at the scale of the main objects, in the same system.
- **Surface:** one texture the world calls for (grid, grain, tiles, dither), quiet.
- **State:** the accent sits on what is happening now, and moves when it changes.
- **Small type:** a few true micro-labels (a count, a time, a status) that a customer would
  read, never filler.

When the brief has none of these, ask the caller for the product's steps, names and one
screen, or list the gap as an open decision; a scene built on placeholders is not done.

## 6. From a reference

Take the technique, never the subject, characters or brand (`from-a-reference.md`).
Name the technique in words first: "isometric slabs, dark faces, light edges,
one lit block, dashed connectors". Then pick its family (section 2). A reference built from
modelled characters or hand-made scenes needs a modelled asset or a designer: say so as an
open decision, build the nearest family, and never ship a weak imitation.

## 7. Check before it ships

1. Screenshot it alone at 1280 and 390, light and dark, and set it beside the reference or
   the bar's products.
2. Would a designer sign it? If not, take objects away, then drop to a calmer family.
3. `measure.mjs` with the block's states: contrast of the labels, still under reduced
   motion, nothing past the edge, the pause control reachable by keyboard.
4. The visual still says its sentence with the colour removed.
