# Art direction: what to ask of the look, and how to judge it

A product people love looks like it belongs to its customers and to nothing else. The
design tools make that look (`conductor.md`). This file is what Pomeranian asks of their
work and how it judges it. It covers the bar, the world sentence the tools are briefed
with, what a direction must contain, type, colour, composition, images and motion for
that world, and a loop that refines until the result could not be mistaken for a template.
Its recipes (section 4) are the fallback for a part no tool can make, and a vocabulary
for judging what the tools return.

The customer and the job (`customer.md`, `defaults.md` section 2) decide what the screen
does. This file decides how it looks and feels. Neither gives way to the other: the
answer stays first and readable, and the screen around it is art.

## 1. The bar

Hold every screen against the best work in its category, not against the average.
Public examples of the bar, by surface: a product people work in, linear.app; a
developer tool's page, tesser.sh; a business product's page, getswan.com; a phone app,
the top apps of its category in the App Store or Play Store (their listing pictures are
the capture route, since a capture tool reads websites only); an expressive personal
site, arthurenard.me: one world from the person carried as chapters through every
section, archive images each captioned with its source and credited in a colophon, one
hand-written shader canvas with grain, and a sober version offered openly. Study those
qualities; never copy its world, images or shaders (the register is
`effects-and-trends.md`, the expressive register). What
the best products share, whatever their style:

- **One idea that makes a world.** A savings app is a jar filling up. A running app is a
  track. A sleep app is a village whose lights go out one by one. A developer tool is a
  wall of tiles and a terminal line. A sales product is a mosaic of bold flat shapes. A
  product people work in all day is its own interface, shown with precision.
- **The idea carries the answer.** The jar's level is the money left until Sunday. The
  track holds the distance. The world is not decoration beside the figure: it is the
  figure, drawn.
- **One huge figure, set with confidence**, where the job is to see or to analyse (a
  work-in screen's hero is the work itself, an editor's the document). €137.60 with the cents smaller, 6.8 with
  "KM" set small beside it. Display type with tight tracking and a short line height.
- **Bold restraint.** One ground colour that owns the screen, one ink, one accent, one
  primary action. White space, or a flat saturated ground, used on purpose.
- **Craft in every detail.** A typeface chosen for this product, exact spacing,
  consistent icons, motion with a character of its own, and states that look designed.

A screen passes when a stranger could tell which product it is with the logo covered.

## 2. The world, in one sentence

Before any screen, write the world in the brief:

> **This product is [a world]**, and its answer is drawn as **[the device]**.

Find it in the customer card (`customer.md`), in this order:
1. **The object already in their hands.** A jar of coins, a paper ticket, a plant pot,
   a deck of cards, a notebook, a receipt, a key.
2. **The place where the moment happens.** A track, a kitchen at night, a market stall,
   a workshop bench, a window seat.
3. **The craft or tradition of the field.** A printed timetable, a recipe card, a
   ledger, a map, a field guide, regional playing cards, a type specimen.
4. **The feeling after success.** Calm, pride, relief, momentum. It sets the tempo and
   the temperature of the palette.

A tool or a dashboard gets a world too, a quieter one. Its world is a material (a
drafting table, an instrument panel, a ruled ledger, precise dark glass), shown through
type, one signature figure, the colour of state and one drawn element. A tool's world
never sits on top of the data.

The world is the owner's to change and never theirs to supply. Offer it as an open
decision, already built. The exception is a personal or portfolio site: there the world
is drawn out of the person with one or two questions (`effects-and-trends.md`, the
expressive register).

## 3. Three directions, then one

The first idea is the category default. So before building, get two or three directions
from different tools (`conductor.md` section 4: Impeccable's world step, Taste's draw, a
reference). Only when no tool can run, deal them from **three different recipes** in
section 4. Each direction, whichever made it, must say:

- the world sentence and the device;
- the type pair, with sizes for the hero figure and the text;
- the palette: ground, ink, accent and one supporting colour, as OKLCH values;
- the hero composition on a phone and on a desktop;
- the image mode (drawn, photographed, 3D object or the product itself);
- the motion signature and, if it has one, the sound;
- the one risk to readability or speed, and how it is held.

Hold each against the customer card and the register (a tool is quieter than a landing
page). Keep the one that is most this product's own **and** keeps the answer first. Write
why in the brief, and list the others in the hand-over as alternatives the owner can
pick. When the owner asked to explore, build the hero of each as a working page on
one address with a switch (`run.md` stage 1).

This takes minutes. It is never the step a budget saves.

### 3b. Brand before screens

With no design system given, the chosen direction becomes a small identity before any
screen: a name and a wordmark, drawn, not typed in the system font; the direction's type
pair, served from the project; the world's palette, with one colour that is this
product's own; the world's device, where the answer and the trust moments are. It adds
character on top of what the best apps of the category do, never taking away what people
expect there; a consumer app pictures what is bought (the product's own images, or
drawings), never a text-only list. Write it in the project's `DESIGN.md` and offer it as
an open decision: "built on this identity; swap in yours". Could it be mistaken for a
template? Then it is not done.

## 4. Recipes (the fallback)

Used only for a part no tool can make, and as words for judging a tool's direction
("this is precision dark: the category's own look"). Each recipe is already art-directed. Take one as the start of a direction, then make it
this product's own: the world replaces the examples, and the palette comes from the
product's feeling. The faces and colours named are examples, not the answer: used as
written every time, they become the next template. Each direction swaps at least the
display face or the accent for one drawn from this product's world, and says which. All
typefaces named are free (Google Fonts or open source); a brand's own face always wins.

| Recipe | For | Type | Colour | Hero device | Motion |
|---|---|---|---|---|---|
| **Precision dark** | Developer tools, infrastructure, products people work in all day | A tight grotesk (Geist, Inter Tight) at weight 500, display tracked about -3%; a mono for commands and IDs (Geist Mono, JetBrains Mono) | Near-black ground with three tone steps, grey text that still passes contrast, one acid or ice accent (pale lime, cyan) | The product's own interface, or a command line set as the hero, with a geometric tile pattern behind | Quick fades and a typed line; nothing bounces |
| **Geometric bold** | A business product with a story to tell | A heavy, tightly set grotesk (Schibsted Grotesk, Familjen Grotesk, Hanken Grotesk) | A warm off-white ground with three or four flat colours (one hot accent, a blue, a lilac, black) | A mosaic of flat shapes (quarter circles, triangles, discs) that echoes the product's idea | The shapes slide and rotate into place on scroll, once |
| **Editorial** | Services, crafts, places, content | A serif display (Instrument Serif, Fraunces, Newsreader) over a quiet sans; an italic word only where the photograph earns it | White, black or deep ink ground, colour taken from the photograph; never the cream-and-terracotta formula | A full-bleed photograph of the real subject, with a small working card (a quote, a booking) laid on it | A slow reveal; images settle from 1.04 to 1 |
| **Object as figure** | Consumer trackers: money, sport, habits, plants | A condensed display for the figure (Anton, Archivo in its condensed widths, Big Shoulders Display) and a friendly sans for words | One flat saturated ground per product (a red, a yellow-green, a cobalt); white ink only on a ground of OKLCH lightness 0.55 or less, black ink on 0.75 or more; pill buttons in the ink | One drawn object that holds the value: the jar's level, the track's lap, the plant's leaves | The object fills or draws to the value on arrival |
| **Illustrated world** | Calm, sleep, wellbeing, children, stories | A rounded or humanist sans (Figtree, Nunito Sans) and a characterful display for titles | A scene palette: night blues with warm window lights, or a paper-cut set of four flat colours | A drawn scene whose state is the answer (lights going out, a garden growing), built from layered flat SVG shapes | Layers drift a few pixels; changes fade slowly |
| **Cultural artefact** | Learning, food, travel, anything with a strong local tradition | The tradition's own letterforms (a Didone like Bodoni Moda for Italian print, a slab for a market sign) with a plain sans for instructions | The artefact's inks: card red, mustard, cream | A card, a ticket, a menu or a stamp that carries the lesson or the order | Cards deal and flip; stamps press |
| **Instrument** | Dashboards, monitoring, analytics | A tabular sans for figures, large (Inter Tight, IBM Plex Sans), a mono for units and times | A matte panel ground, one live colour, state colours with shape and word | The key figure huge, with a crisp trace or gauge that carries it (`outcome-first-rules.md` rule 7) | Values tick to their new number; nothing loops |
| **Ledger** | Money, admin, records | A serif or tabular sans for figures (Source Serif 4, IBM Plex Serif), a mono for codes | White paper, ruled hairlines, ink blue; stamp red only for what is overdue | The running total at the top of a ruled page | A check stamps; totals roll |
| **Soft tactile** | Social and playful consumer products | A round, warm sans (Gabarito, Bricolage Grotesque) | A pastel ground with one saturated accent | A 3D object or character that reacts (3dicons objects, or drawn) | Springy, interruptible; a press squashes |

Never combine two recipes in one product. A product with two surfaces (a landing page
and an app) uses one recipe at two volumes: louder on the page, quieter in the app.

## 5. Type

- Two families at most, plus a mono only for data. Served from the project, never the
  system fallback by accident (`tools.md`).
- Display: tracking between -2% and -4%, line height 0.95 to 1.05, weight chosen for the
  recipe. Text: 16 px on a public page and in a consumer app, 13 to 15 px in a dense app
  people work in, never under 12; line height 1.4 to 1.6; 45 to 75 characters a line for
  prose.
- The figure's sizes are steps of the scale (`--text-figure` in `assets/tokens.css`),
  and go in `--scale` when the page is measured.
- **The figure is designed.** Tabular digits. Cents, decimals and units set smaller and
  on the baseline beside it ("€137.60" with ".60" at 60%; "6.8 KM"). Never a figure in
  the body size inside a card.
- Never one word of a headline in its own colour, unless that word is the world's
  device itself; otherwise it reads as generated (section 10). The
  italic serif word over a cream ground with a terracotta accent is the most
  recognisable generated look of all: use an italic only in the editorial recipe, over
  a real photograph.
- Faces nobody chose (Inter or Roboto at default tracking for everything, Poppins,
  Montserrat, Space Grotesk and Playfair Display as defaults) read as generated. Pick a
  face for the recipe; when one of these is right, set it with intent.
- Try pairings on real copy before choosing. A type exploration tool (such as Atom Type
  Lab) or a specimen page is a good place to start.

## 6. Colour

- **Ground first.** Choose the ground colour of the world before anything else: white is
  a choice, not a default. Choose its lightness before its hue, so the ink passes: test
  the smallest text and the primary button on it before committing. A flat saturated ground is right for a consumer product with
  one job per screen. A tool keeps a calm ground and puts colour on state.
- One accent with one role (the next action, or what is live). State colours (danger,
  success) never double as the accent.
- Built in OKLCH from a few inputs (`defaults.md` section 4), so dark mode and high
  contrast come from the same palette. Dark is its own palette with tone steps, not an
  inversion.
- Explore with a palette tool (Khroma, or the photograph's own colours), then fix the
  values as tokens (Harmonizer, Leonardo or Radix Colors). Every text slot
  is contrast-tested on every ground.
- Levels are steps of perceptual lightness: five levels apart is safe for small text,
  four for icons and large text. [Stripe]
- On a coloured ground, text, borders and shadows take that ground's hue: never grey
  text on colour, use the hue or white at reduced opacity. To lighten a colour, turn
  its hue toward yellow, cyan or magenta by 20 to 30° at most. [Refactoring UI, Vercel]
- Glass (a translucent blurred panel) only on controls and navigation, never on the
  content; clear glass over bright media gets a 35% dark dim beneath it. [Apple HIG]

## 7. Composition

- One hero device per screen, and real scale contrast: the figure is several times the
  size of the labels.
- Break the grid on purpose, once per screen: a shape bleeding off the edge, a figure
  overlapping its card, a photograph full-bleed.
- **Phone:** the figure top-left with its context in one line, the device in the middle
  third, the primary action as a full-width pill above the tab bar in thumb reach, at
  most four tabs. Status-bar colour matches the ground.
- **Desktop app:** a quiet sidebar, the work in the centre, detail on the right; dense
  rows on hairlines; the answer at the top of the work. The world shows in type, figure
  and one drawn element.
- **Desktop page:** what it is, for whom and to what end in the first screen, with the
  product or the world's device in view. Sections alternate rhythm (full-bleed, narrow,
  split), never the same three-card row twice.
- Cards only where something is picked up, moved or opened. Everything else sits on the
  ground, grouped by space and hairlines.

### 7b. A phone app, worked

The savings screen, at 390 × 844, as the template for any phone screen with one answer:
- Safe areas respected; the status bar takes the ground's colour; 20 px side margins.
- Top: the context in one line at 15 px ("Friday 2 October"), then the figure: "€137.60"
  at about 64 px in the display face, the cents at 60% on the baseline, and its meaning
  under it at 15 px ("left in the jar until Sunday, about €45 a day").
- Middle third: the device, the jar, about 40% of the screen's height, its fill computed
  from the figure, the week's spending ticked beside it in 13 px tabular figures.
- Below: the list of today's items on hairlines, 56 px rows.
- Bottom: the tab bar drawn in the world (its icons in one stroke, the current one in
  the accent or a filled pill), at most four tabs; the primary action as a 52 px pill in
  thumb reach when the screen has one.
- Headers: a large title that compacts on scroll. Detail opens as a sheet when it is a
  quick look, as a pushed screen when it is a place. A haptic tick on the trust moment
  where the platform allows.

### 7c. A dashboard, worked

The orders desk of a small shop, at 1280 × 800, as the template for any screen people
work at:
- A sidebar of 240 px one tone step off the ground, 32 px rows, icons in one stroke.
- The top of the work: one hero figure (today's orders, 48 px, with its change beside
  it), then three to five figures at about a third of its size in a row, each with its
  change and where it comes from.
- The work: a table of 36 px rows on hairlines, 14 px text, tabular figures right-aligned,
  status as a word and a shape; the row the person is on, marked by a tone step.
- Charts: gridlines at the lightest line tone, one ink per series and fixed meanings,
  the value under the pointer (`outcome-first-rules.md` section 7).
- The world: in the face, the figure and one drawn element (the shop's own parcel mark
  as the empty state, a stamp on "shipped"), never decoration over data.
- A command menu on Cmd/Ctrl-K, and every row action on the keyboard.

## 8. Images and illustration

Draw the world; never borrow a generic one.

**Drawing the device so it passes as a designer's:**
1. Build it from a few geometric primitives on a grid: two or three shapes per object
   (a jar is a rounded rectangle, a lid and a fill; a leaf is two arcs and a vein), one
   corner radius, flat fills in the palette, no outlines unless the recipe is line
   isometric.
2. One light direction for every object; a shadow, if any, is one flat shape.
3. Draw it at the size it will be on a phone first, and judge it alone on the ground
   before it goes on the page: would a designer sign it? If not, simplify: fewer shapes
   read better than more.
4. Make the value move it: the fill's height, the arc's length, the lights that are on,
   computed from the figure, never a picture of a typical value.
5. When a drawing will not get there: a vector illustration tool if one is connected,
   then a licensed object set, then a typographic device (the figure itself set huge in
   the world's face). Never a weak drawing.

Sources:
- **Drawn:** SVG authored for this product, built as above (flat shapes, paper cut layers, line
  isometric with hairline), in the palette, with one consistent stroke and corner.
- **Objects:** a 3D object set (such as 3dicons, CC0) for playful products, one style
  only; check its licence for commercial use.
- **Archive:** public-domain or CC images from Wikimedia Commons, the Library of
  Congress, the Rijksmuseum, NASA or the Biodiversity Heritage Library, for an
  expressive site (`effects-and-trends.md`); the source and licence recorded for each.
- **Photographs:** the real subject, credited, art-directed by crop and colour; never
  people at laptops or shaking hands.
- **The product itself:** its own interface, staged with stageshow, as the hero of a
  page for a tool.
- **Nothing generic:** no blob illustrations, no emoji as icons, no stock 3D gradients.

## 9. Motion and sound: the signature

Every world gets four signature motions, with the values in `motion.md` (section 1 says
what else may move):
1. **Entrance**, choreographed once (the hero, then the figure, then the action), at the
   values in `motion.md` section 2: inside 450 ms in a tool, 500 to 600 ms with steps of
   100 to 150 ms on a public page's first screen.
2. **The value moment:** the device reaches the value (the jar fills, the track draws,
   the number rolls).
3. **The trust moment:** done is shown (a check, a stamp, the money arriving).
4. **The touch:** press feedback (0.97) and hover that answers at once.

Sound is optional and earns its place: one short sound family for the trust moment and
the value moment only, under 300 ms, quiet, never on every press. It follows the
system's mute and reduced-motion settings and can be turned off in one place. Synthesise
it with the Web Audio API or use licensed files.

## 10. What reads as a template, and the fix

| Tell | The fix |
|---|---|
| Centred headline, two buttons and a row of logos | The world's device as the hero, one action, proof where it is true |
| Three equal feature cards | One feature shown working, the others as a list or a strip |
| Violet into blue or pink gradients | The world's palette; a gradient only when it is a material of the world (a sky, a light) |
| Cream ground, terracotta accent, italic serif headline | The world's own ground and ink; colour from the subject |
| Soft shadow and rounded card around everything | Ground, space and hairlines; a card only for what is picked up |
| Every heading and figure in one sans at default tracking | A chosen pair, display tracked tight, the figure designed |
| Icons from three sets, or emoji | One icon family at one stroke |
| Stock photos and blob illustrations | The world drawn, the subject photographed, or the product shown |
| The same screen in a different colour | A different recipe, or a different device |
| Motion everywhere, or none | The signatures with character, components plain, nothing else (`motion.md` section 1) |
| Bold everywhere, many type sizes, letter-spaced capitals, pills, side-striped cards | Pull back: regular weight, three sizes a view, plain labels (`craft-and-delight.md` section 4) |
| One word of the headline in its own colour | The headline in one ink; the exception is a word that is the world's device |
| An email sign-up ending every page; a form that thanks without sending | An action only where the page has one; a form that really sends, or none |

`web-pages.md` section 7 has the longer list. `scripts/measure.mjs` catches the measurable tells: a typeface named but never served, a
public page set in a system face (`--page`), the violet gradient, controls in too many
hues. The rest is the look loop.

## 11. The look loop

Run by a judge who did not build it (`conductor.md` section 5), after the build passes
the measuring script:
1. **Render** at the sizes it is used at: a phone (390 × 844), a desktop (1440 × 900),
   and for an app the width people work at (1280). The pictures come from `--shots`.
2. **Put it beside the bar:** the best product in its category, captured the same way
   (`designlang` for a website's tokens, a screenshot for its composition, store listing
   pictures for a phone app).
3. **Ask five questions:** could this be another product with the logo covered? Is the
   world in the first screen, at the volume the register allows? Is the answer the hero
   (the figure on a see or analyse screen, the work on a work-in screen)? Would the
   drawing pass as a designer's? What would the best designer in this category change
   first? Answer each as pass or fail against the bar, with the picture that proves it.
4. **Refine** through the tool that made the part (Impeccable polish, a Taste redraw of
   one slot, the motion skill), then look again. Any fail, another round. At most two
   rounds; a third means the direction was wrong, so take the next one.

The reviewer's verdict (`run.md` stage 5b) treats "could be a template" as a blocker.
