# Visuals: illustrations, scenes and pictures that look designed

A visual earns its place when it explains something faster than words: how the product
works, where it sits among the tools a team already has, what changes for the customer.
Decoration is not a reason. This file picks the kind of visual from that job, starts it
from a proven block or a tool in `tools.md`, and checks it before it ships.

## 1. Start from the sentence

Before anything is drawn, write the visual's one sentence: "This shows [the customer's
thing] going from [before] to [after] through [the product's steps]." Its parts are the
product's real steps, names and figures. If the sentence will not come, the page needs a
screenshot or a figure, not an illustration.

## 2. Pick the family by what it must show

| What it must show | Family | Start from | Register |
|---|---|---|---|
| A process or pipeline, step by step | Isometric line scene: objects on a grid, connectors, the active step lit | `kit/src/components/scenes/iso-line` | Quiet or loud |
| Where the product sits among other tools, or what sits under a feature | Exploded layer stack: real interface on tilted planes, labels on leader lines | `kit/src/components/scenes/layer-stack` | Quiet or loud |
| A warm story for a consumer product | Soft 3D diorama: rounded objects on a board, soft light, floating labels | `kit/src/components/scenes/diorama` | Loud |
| One object that answers the pointer | Interactive line figure | hairline (`hairline-create`) | Quiet or loud |
| The product itself is the picture | The product's own UI as the hero, cursor demos | `stageshow` | Either |
| A ground or a picture with texture | Dither, halftone, grain, mesh | Paper Shaders | Loud; static when quiet |
| One real 3D object | A model in the page | React Three Fiber; 3dicons (CC0); `blender-web-3d-skill` **(yes)** | Loud |
| A story told by scrolling | Pinned scenes, scrubbed video | GSAP; `epic-design`; scroll-craft **(yes)** | Loud |
| How a component is built | Anatomy or spec sheet | `dimensional-drawing` | Either |
| A figure is the answer | The chart or the number itself, set large | `dataviz`, NumberFlow | Either |

One family per page section, and one signature per page (`tools.md`, "Signature"). On a
screen used all day, a visual appears only when the brief asks for one.

## 3. Make it look crafted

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
  screen, and anything that loops has a pause control.
- **Light and dark drawn apart:** ink on paper in light, lit objects in a dim room in dark;
  never an inverted copy.
- **Phone first:** at 390 px it re-lays out, by stacking, zooming or cutting objects, and
  never scrolls sideways.

## 4. From a reference

Take the technique, never the subject, characters or brand (`from-a-reference.md`).
Name the technique in words before building: "isometric slabs, dark faces, light edges,
one lit block, dashed connectors". Then pick its family in section 2. A reference built from
modelled characters or hand-made scenes needs a modelled asset or a designer: say so as an
open decision, build the nearest family, and never ship a weak imitation.

## 5. Check before it ships

1. Screenshot it alone at 1280 and 390, light and dark, and set it beside the reference or
   the bar's products.
2. Would a designer sign it? If not, take objects away, then drop to a calmer family.
3. `measure.mjs` with the block's states: contrast of the labels, still under reduced
   motion, nothing past the edge, the pause control reachable by keyboard.
4. The visual still says its sentence with the colour removed.
