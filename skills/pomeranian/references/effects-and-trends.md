# Effects and trends: what the words mean

Written in late 2026; trends date quickly. Use this to recognise an effect when the owner or a reference names
it. The definitions are standard. Whether one belongs on a page is not decided by a
table: it is decided by the five questions at the end, for this subject, and by the
owner where it matters. For the name of a motion effect, use `animation-vocabulary`.

## Texture and surface

| Effect | What it is |
|---|---|
| Dithering | Tone drawn with patterns of single-colour pixels (Bayer, Floyd-Steinberg, Atkinson) |
| ASCII art | A picture or a video drawn in characters |
| Halftone | Tone drawn with dots of varying size, from print |
| Grain, noise | A fine random texture over flat colour; it also stops banding in a large gradient |
| Mesh or aurora gradient | Soft blended blobs of colour |
| Glass | A translucent blurred panel |
| Liquid glass | Apple's 2025 refracting material; in a native Apple app it is the system component (`liquid-glass-design`) |
| Shader ground | A WebGL field behind the page |
| Skeuomorphic, metal, bevel | Surfaces drawn as physical materials |
| Brutalism | Raw type, hard borders, no softening |
| Squircle | A corner with continuous curvature |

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

## How to decide, in one pass
1. Does the subject call for it? A dithered photograph on a bakery's page does not.
2. Is it the page's one signature move, or the fourth?
3. Does it survive a phone, reduced motion and a slow processor?
4. Would the page be clearer without it? Then it goes.
5. Was it your first idea? Name your first three, discard them, and look at the fourth.
