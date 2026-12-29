# Floor kit

The parts every Pomeranian front end starts from: shadcn/ui on Base UI, themed only by
`skills/pomeranian/assets/tokens.css` through its bridge section. One page shows each part
in every state, and `kit.walk.mjs` drives them all through `measure.mjs`, light and dark,
at 1280 and 390 px: contrast, target size, visible focus, focus back on the opener after
every overlay, focus on the field after an error, reduced motion. CI runs it as the `kit` job.

Run it as CI does, from the repo root:

    cd kit && npm ci && npm run build && (npx vite preview --host 127.0.0.1 --port 4173 --strictPort &) && cd ..
    cd skills/pomeranian && npm install
    node scripts/measure.mjs http://127.0.0.1:4173/ --steps ../../kit/kit.walk.mjs --widths 1280,390 [--dark]

Adding a part: `npx shadcn@4.24.1 add <part>` in `kit/`, show it in `src/App.tsx` in each of its
states, open and close it in `kit.walk.mjs` with a `check()` per state. It enters the floor only
when both runs exit 0; a shadcn default that fails is fixed in `src/components/ui/`, not in measure.

`npm run lint` in `kit/` type-checks and fails on any function over 80 lines.

## Start a project from the kit

With no stack in the project, the kit is the starting point: React, Vite, Tailwind, shadcn
on Base UI, Motion and every proven part, already themed. From the repo root, with
`my-app` the new project's folder:

    cp -r kit my-app && cd my-app
    rm -rf node_modules dist src/demos src/App.tsx src/part.tsx kit.walk.mjs
    cp ../skills/pomeranian/assets/tokens.css src/tokens.css
    sed -i.bak 's|"../../skills/pomeranian/assets/tokens.css"|"./tokens.css"|' src/index.css && rm src/index.css.bak
    npm pkg set name=my-app
    npm ci

Then write `src/App.tsx` (it default-exports the app; `src/main.tsx` mounts it), set the
`<title>` in `index.html`, and import parts by the `@/` alias (`@/components/ui/button`,
`@/components/motion/number-ticker`, `@/components/blocks/data-table`, `@/components/scenes/…`).
Make the world's picture with a picture tool (`route.mjs --effects picture`) in a component
of its own, the data on top in real text, and move it with `motion/react`. Put the journey in `<name>.walk.mjs` beside `package.json`, naming the
answer with `answer("<selector>")`. `npm run lint`, `npm test` and `npm run build` work as in
the kit; serve with `npx vite preview --host 127.0.0.1 --port <port> --strictPort` and
measure with `measure.mjs <url> --steps <name>.walk.mjs --widths 1280,390`. Keep
`THIRD_PARTY.md`: the adapted parts are credited there.

## Copy a block

To use a block or micro-interaction in another app, bring:

- the piece's folder (or file), and any `src/components/ui/` or `src/components/motion/` part it imports;
- `src/lib/motion.ts`, and `src/components/blocks/shared/` if the block imports from it;
- the `@/` alias pointing at your `src/` (in `vite.config.ts` and `tsconfig.json`);
- the `cn` helper: `src/lib/utils.ts`, which re-exports the `cn` package at 0.5.2;
- the tokens: `src/index.css` imports `skills/pomeranian/assets/tokens.css` by relative path, so copy `tokens.css` into your app and import it from your own stylesheet;
- `motion` at exactly 12.43.0;
- for `scenes/diorama` only: `three` 0.187.0, `@react-three/fiber` 9.8.2 and `@react-three/drei` 10.7.9, exactly. Its two still images live in its folder; re-shoot them when you change the default scene or the tokens;
- for `scenes/shapes` only: the same three, and `@react-three/rapier` 2.2.0, exactly (it brings the Rapier engine as WebAssembly, about 850 kB on the wire, in a chunk only the live scene fetches). It has no image file: its still is drawn from the same list of shapes and the tokens.

## Proven blocks and micro-interactions

Twenty-one pieces: thirteen adapted from better-design (MIT, credited in `THIRD_PARTY.md`),
one original data table and seven original scenes (`visuals.md` picks among them). For an app screen, start from the block
whose job matches before composing from controls. The only new dependency is `motion` at
exactly 12.43.0, plus three.js for the diorama and the shapes, and `@react-three/rapier` for the shapes alone; every colour, radius, shadow and font
comes from the theme, and every duration and spring from `src/lib/motion.ts`.

The gate a new piece passes to join: its source read (no network, telemetry, external URLs or
eval; dependencies only `motion` and what the kit has, except that one block, `scenes/diorama`,
may use `three` 0.187.0, `@react-three/fiber` 9.8.2 and `@react-three/drei` 10.7.9 at exactly those
versions, loaded lazily so no other page carries them, and `scenes/shapes` may use the same with
`@react-three/rapier` 2.2.0, as lazily); our tokens only, no catalogue look;
every state shown on the page (default, loading, empty, error, long content, disabled); durations
inside `delight.md` (press 100–160 ms, a sequence ends by 450 ms, nothing over 500 ms; a scene's ambient loop
is the one exception: one story, a pause control, stopped off screen, for public pages), still
under reduced motion, a press acknowledged at once, undo over a confirm, 44 px targets on touch,
visible focus; neutral sample content; and both measure runs exit 0.

Changed in all of them: backdrop blur and catalogue shadows removed (`--shadow-float` where
something floats); radii to `rounded-lg`/`rounded-xl`; icon packs and injected SVG replaced by
lucide; springs and durations from `src/lib/motion.ts`; touch heights `pointer-coarse:h-11`.

| Piece | Job | States on the page | Changed to pass |
|---|---|---|---|
| `motion/number-ticker` | A figure that rolls to its new value | value, growing, large, zero | roll 600 → 400 ms; instant under reduced motion; resting digits hidden, not only clipped |
| `motion/submit-button` | A press that shows working, done or failed in place | default, pending, success, error, disabled with reason | swap 160 ms, fade 150 ms; `aria-busy`; press scale from the token rule |
| `motion/undo-button` | Act now, undo for a few seconds, instead of a confirm | default, undo window, done, disabled with reason | the draining ring holds still under reduced motion |
| `motion/hold-to-confirm` | Only for what cannot be undone | default, holding, confirmed, disabled with reason | hold 1600 → 1200 ms; drain on the default spring; progress by opacity under reduced motion |
| `motion/status-badge` | A live state word that swaps in place | live, running, failed, static set, long label | success on `--success`; long labels truncate with a title |
| `motion/segmented-control` | Pick one view of the same content | each option, disabled option with reason | thumb ring instead of shadow; label press scale removed; `aria-describedby` |
| `motion/prompt-box` | Ask the assistant; stop a reply | empty, thinking, streaming, error (draft kept), disabled with reason, long | glyphs enter from 0.95 (was 0.6); `error` and `disabledReason` added; stop returns focus to the field |
| `motion/streaming-reply` | An answer arriving word by word | streaming, answered, stopped, long | per-word fade removed (words caught mid-fade failed contrast); caret still under reduced motion; finished answer announced once |
| `motion/thinking-indicator` | The assistant is working, and on what | thinking with changing labels | label swaps by fade only, 160 ms; still under reduced motion; each new label is announced |
| `motion/tool-approval` | Approve or decline an action the agent proposes, with undo | asking, approved (undo window), declined, long action | resize on the default spring; long actions wrap; undo hit area no longer clipped |
| `blocks/agent-run` | Watch an agent work, review its change, see the result | empty, working, waiting for review, writing, failed with retry, rejected, done, long | fixed-height log pane so the page never moves; steps fold when the agent stops, instantly unless pressed; failure shown with retry from the failed step; focus kept in the run |
| `blocks/metrics-dashboard` | Read a workspace's figures and their trend | loaded, loading (skeleton at final size), empty, error with retry, long labels | chart on `primary` (no `--chart-*`); bars by `scaleX`, not width; native radios for the figure picker; download removed |
| `blocks/settings-page` | Edit profile, notifications, security, billing; save or discard | default, unsaved changes, invalid email, save failed with retry, signed out (sign in again, the save resumes), offline (saves by itself once back), edit conflict (theirs beside yours, Keep mine or Use theirs; Discard takes theirs), a draft kept across a reload or a closed tab, a draft opened after someone else saved, saved, long values | built on the kit's Field, Input, Select, Switch; tab content without animation; invalid field focused in its section; Ctrl/Cmd+S saves. Ours: the save is a prop that returns a typed result (`SaveResult`), and every outcome keeps the edits on screen; a `save` that throws counts as a failure; only one save is ever on its way, and a resumed one is checked like any other; a failure is said by an alert that is on the page before it has words, the recovery by a status; the shortcut takes the button's path, so signed out it signs in first; a conflict is said once, by its notice, which takes the fields' place and the focus, so nothing moves and nothing is overwritten unseen; `draftKey` (put the signed-in person's id in it) keeps only the edited fields on the device until they are saved or discarded, for a week at most, so a field someone else saved meanwhile is never put back, and one both changed is asked about |
| `blocks/data-table` | Find, sort, tick and act on rows in a screen people work in | default, sorted, filtered (count announced), nothing matches (Clear filter), rows selected (select all shows a dash), archived with undo, loading (rows at final size), empty with one action, first load failed (retry), refresh failed (the rows on screen stay, with no count claimed), long content (a cut cell opens in place), one row | ours, not adapted: columns and rows are props; a header is a button with `aria-sort`, and order changes only on a press; the selection is only ever rows on screen (a filter, sort or page starts it afresh), and a new sort or filter starts at the first page; the bulk action is undone, never confirmed, and made final even if the table leaves the page first; figures, dates, plurals and sort order come from `Intl` for the `locale` prop, right-aligned in tabular numerals, with a missing value as an en dash, sorted last; every word is a `labels` prop with English defaults; a `currency` column names its own currency; pass `sort` and `onSortChange` to hold the sort in the URL; a changed page keeps focus on its button and says the new range; in a narrow block each row restacks as a labelled card, with no sideways scroll; give a figure column a `width` that fits its longest value, since a longer one is cut and opens on a press |
| `scenes/iso-line` | A product's process drawn as objects on a table: a screen feeds slabs that step down to the right | default, each stage active, paused, reduced motion, long label, two and five stages | ours, not adapted: a 150-line isometric helper (`iso.ts`) and the scene as data (`scene.ts`); faces on theme tokens, ink on paper in light; slabs rise once inside 450 ms; the active object lifts on the default spring; the flowing route pauses off screen and has a 44 px pause control; still under reduced motion |
| `scenes/layer-stack` | An exploded isometric stack of planes, each holding real UI, with labelled leaders and points travelling up dotted connectors | default, a layer focused, a layer lifted, paused, reduced motion, two layers, five layers, long label | new here, not adapted: CSS 3D with no perspective; the scene is data (`layers`, `connectors`); entrance and lift on the default spring with a 40 ms stagger; points loop only on screen, with a 44 px pause control; still and open under reduced motion |
| `scenes/diorama` | A soft clay workshop: items enter, pass the stations, leave finished. Stations and items are data | default (live, with pause), loading (still image), no WebGL, reduced motion, three stations, five stations, long label | our own (no third-party source); palette derived from `--accent` and `--ground` at runtime; three.js only in a lazy chunk; paused off screen and in a hidden tab; still under reduced motion; DPR capped at 2; labels are real text pills, a hidden list names each station |
| `scenes/shapes` | A playful first screen: soft pastel spheres, capsules, rings, rounded boxes and cones drift to the centre, collide, settle, and make room for the pointer. The shapes are data | default (live, with pause), paused, at rest, loading (the still), no WebGL, reduced motion, six shapes, own colours | ours, written new: each shape is a kind, a size and a tone (`data.ts`); six pastels derived from `--accent` and `--ground` at runtime, or a colour of your own; 24 shapes, 12 in a window under 640 px; a long lens (16°) looking slightly down, a studio of light panels with no image file, one key light with soft shadows and a floor shadow; matte paint, a clear coat on a few; no gravity, a capped pull to the centre that never wakes a sleeping body, damping that ends the motion in about six seconds, then every body is put to sleep; the pointer is a kinematic ball; frames are drawn only while a body is awake, nothing runs off screen, in a hidden tab or when paused; DPR capped at 2, 1.5 on a phone; three.js and the engine in two lazy chunks, the second never fetched under reduced motion; loading, no WebGL and a lost context show an SVG still of the same shapes; reduced motion shows the composed arrangement in 3D, nothing simulated; the canvas is `aria-hidden`, so the words and the action stay in the page beside it |
| `scenes/atmosphere` | A living sky behind the first screen: a nebula, a spiral galaxy, an eclipse, a planet's horizon, an aurora or a sky torn open onto light | each of the six, paused, own colours, reduced motion | ours: one fragment shader per atmosphere in plain WebGL 2 (no three.js, no file to load), drawn from four colours (`colors`: the ground and three lights); the ground is painted in CSS first and stays where WebGL is missing or lost; the words sit on a scrim of the ground; drawn only on screen with the tab in front, at 1.5 canvas pixels per pixel at most and smaller when frames run late; leans with a fine pointer; a pause control, and one frame under reduced motion |
| `scenes/product-stage` | One product, or a few of a kind, as the object itself: in front of a word set as large as the stage, on a ground that changes with the item picked | default, each item (light and dark grounds), reduced motion, long content, one item | ours: items are data, each with its word, ground, ink and picture (a cut-out or a drawing); the arrows, one dot per item, the arrow keys and a swipe all change the item, and the change is said; the object leans toward the pointer, and nothing plays by itself; the word is sized to its length, never cut; narrow, the object takes the room the words leave; reduced motion changes items with a fade; the name, line and action are text in the page, never in the picture |
| `scenes/scroll-film` | A place, a making or a journey travelled by scrolling: stills scrubbed by the scroll, a chapter of words for each part | default (start, midway, end), reduced motion, long content | ours: the film is a list of stills at the size shown, not a video; the poster is painted first with its size reserved, and the stills are fetched one after another only when the film is within a screen of the window; the frame drawn is the nearest that has arrived; the stage stays put for one screen of scrolling and the scroll is never taken over; every chapter's words are in the page from the start; reduced motion, or `still`, is the poster with the chapters set out as text. The demo's 48 stills are drawn by us |
