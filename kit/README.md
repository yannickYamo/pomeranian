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

Adding a part: `npx shadcn@4.23.0 add <part>` in `kit/`, show it in `src/App.tsx` in each of its
states, open and close it in `kit.walk.mjs` with a `check()` per state. It enters the floor only
when both runs exit 0; a shadcn default that fails is fixed in `src/components/ui/`, not in measure.
