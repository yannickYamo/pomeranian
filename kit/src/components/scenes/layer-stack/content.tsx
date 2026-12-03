// What the demo puts on the planes: a small real interface at the bottom, quiet structure
// in between, the assistant's four steps on top. All of it is decoration (the plane is
// aria-hidden); the labels beside the stack carry the meaning. Swap any of it for a kit part.
import { BookOpenIcon, CircleCheckIcon, ScaleIcon, SignpostIcon } from "lucide-react";

import { H, W } from "./geometry";

const BARS = [0.42, 0.58, 0.36, 0.7, 0.52, 0.8, 0.64, 0.92];
const ROWS = [
  { name: "Draft outline", when: "Today" },
  { name: "Shared folder", when: "Mon" },
  { name: "Meeting notes", when: "Fri" },
  { name: "Quarter plan", when: "Next week" },
];

/** A small working screen: a side rail, a week's figures as bars, and a short list. */
export function ToolsScreen() {
  return (
    <div className="grid h-full grid-cols-[3.25rem_1fr] text-xs">
      <div className="flex flex-col gap-2.5 border-r border-foreground/15 p-3">
        <span className="mb-1 size-5 rounded-md bg-primary" />
        {[0.9, 0.65, 0.8, 0.55].map((width) => (
          <span key={width} className="h-1.5 rounded-full bg-foreground/20" style={{ width: `${width * 100}%` }} />
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-2.5 p-3">
        <div className="flex items-baseline justify-between">
          <span className="font-medium">This week</span>
          <span className="text-muted-foreground tabular-nums">12 open</span>
        </div>
        <div className="flex h-14 items-end gap-1.5 border-b border-foreground/20">
          {BARS.map((height, index) => (
            <span
              key={index}
              className={index === BARS.length - 1 ? "flex-1 rounded-t-sm bg-primary" : "flex-1 rounded-t-sm bg-foreground/20"}
              style={{ height: `${height * 100}%` }}
            />
          ))}
        </div>
        <ul className="flex flex-col">
          {ROWS.map((row) => (
            <li key={row.name} className="flex justify-between border-b border-foreground/10 py-1 last:border-0">
              <span>{row.name}</span>
              <span className="text-muted-foreground">{row.when}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Quiet structure: a few record sets drawn as rows, no words. `sets` gives each set's row count. */
export function RecordsPlane({ sets = [5, 3, 6] }: { sets?: number[] }) {
  return (
    <div className="flex h-full items-start gap-3 p-4">
      {sets.map((rows, set) => (
        <div key={set} className="flex flex-1 flex-col gap-1.5 rounded-md border border-foreground/25 p-2 dark:border-primary/30">
          <span className="h-1.5 w-1/2 rounded-full bg-foreground/40 dark:bg-primary/60" />
          {Array.from({ length: rows }, (_, row) => (
            <span key={row} className="h-1 rounded-full bg-foreground/15" style={{ width: `${55 + ((row * 37 + set * 11) % 45)}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

const STEPS = [
  { word: "Read", Icon: BookOpenIcon },
  { word: "Weigh", Icon: ScaleIcon },
  { word: "Decide", Icon: SignpostIcon },
  { word: "Check", Icon: CircleCheckIcon },
];

// The step cards sit in the plane's four corners, 18 px in, round a small hub; each takes
// its connector at a ring 14 px in from its top-right corner.
const INSET = 18;
const CARD_W = 112;
const CARD_H = 72;
const RING = 14;
const cardLeft = (step: number) => (step % 2 ? W - INSET - CARD_W : INSET);
const cardTop = (step: number) => (step < 2 ? INSET : H - INSET - CARD_H);

/** Where each step card takes its connector, as plane fractions, Read, Weigh, Decide, Check. */
export const STEP_POINTS = [0, 1, 2, 3].map((step) => ({
  x: (cardLeft(step) + CARD_W - RING) / W,
  y: (cardTop(step) + RING) / H,
}));

/** The assistant's four steps as small cards round a hub, with a thin line from the hub to each. */
export function StepCards() {
  const hub = { x: W / 2, y: H / 2 };
  return (
    <div className="relative h-full">
      <svg className="absolute inset-0 text-primary" width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none">
        {[0, 1, 2, 3].map((step) => (
          <path
            key={step}
            d={`M${hub.x} ${hub.y} L${cardLeft(step) + CARD_W / 2} ${hub.y} L${cardLeft(step) + CARD_W / 2} ${cardTop(step) + (step < 2 ? CARD_H : 0)}`}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="2 3"
          />
        ))}
        <circle cx={hub.x} cy={hub.y} r={13} stroke="currentColor" strokeWidth={1.5} className="fill-card" />
        <circle cx={hub.x} cy={hub.y} r={4} fill="currentColor" />
      </svg>
      {STEPS.map(({ word, Icon }, step) => (
        <div
          key={word}
          className="absolute flex flex-col justify-end gap-1 rounded-lg border border-primary/50 bg-card px-3 py-2.5"
          style={{ left: cardLeft(step), top: cardTop(step), width: CARD_W, height: CARD_H }}
        >
          <Icon className="size-4 text-primary" aria-hidden="true" />
          <span className="text-sm leading-tight font-medium">{word}</span>
        </div>
      ))}
    </div>
  );
}
