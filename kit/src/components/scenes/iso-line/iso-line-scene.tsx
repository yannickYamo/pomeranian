// An isometric line scene: a product's process drawn as objects on a table. A source screen
// feeds a row of slabs stepping down to the right; the active stage's object takes the one
// accent and lifts, and dashes flow along the route into it. Every colour is a theme token.
import { animate, motion, useReducedMotion } from "motion/react";
import { PauseIcon, PlayIcon } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useId, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { EASE_OUT, INSTANT, SPRING_DEFAULT } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { Pt, ScreenKind, Solid, Tone } from "./iso";
import { chain, DEFAULT_STAGES, highlightOf, layout, type Layout, type SceneConnector, type SceneStage } from "./scene";

/** The screen that feeds the first stage, and what the product shows on it. */
export interface SceneSource {
  kind: ScreenKind;
  /**
   * The product's own screen, drawn on the glass: a tiny list, a chart, a form. It is laid
   * out at 180 px wide (height to the glass's shape, about 110 px) and mapped onto the tilted
   * glass, so keep it to a few large shapes and short words. It is decoration: hidden from
   * screen readers and never focusable. Left out, the glass shows a small drawing of steps.
   */
  screen?: ReactNode;
}

export interface IsoLineSceneProps {
  /** The steps, in order, each with its name and an optional figure. Defaults to a neutral three-step process: Draft, Check, Ship. */
  stages?: SceneStage[];
  /** Index of the active stage: its object lights up and the route into it flows. */
  active?: number;
  /** Routes between stages, -1 being the source; by default a chain from the source through every stage. */
  connectors?: SceneConnector[];
  /** What feeds the first stage: a laptop or a monitor, optionally with the product's screen on it; null for none. */
  source?: SceneSource | ScreenKind | null;
  /** Holds the final state with nothing moving, as reduced motion does. */
  still?: boolean;
  /** One line on what the process is; the steps themselves are read from the list of names. Written from the stages when left out. */
  "aria-label"?: string;
  id?: string;
  className?: string;
}

// Light is ink on paper (white tops, grey sides, dark lines); dark is lit edges on near-black.
const FACE: Record<Tone, string> = {
  top: "fill-card",
  left: "fill-muted",
  right: "fill-[color-mix(in_oklab,var(--color-muted),var(--color-foreground)_7%)] dark:fill-background",
  glass: "fill-[color-mix(in_oklab,var(--color-muted),var(--color-foreground)_4%)] dark:fill-background",
};
const LIT: Record<Tone, string> = {
  top: "fill-[color-mix(in_oklab,var(--color-primary),var(--color-background)_72%)] dark:fill-[color-mix(in_oklab,var(--color-primary),var(--color-foreground)_35%)]",
  left: "fill-[color-mix(in_oklab,var(--color-primary),var(--color-background)_50%)] dark:fill-primary",
  right: "fill-[color-mix(in_oklab,var(--color-primary),var(--color-background)_28%)] dark:fill-[color-mix(in_oklab,var(--color-primary),var(--color-background)_40%)]",
  glass: "fill-primary",
};
const EDGE = "fill-none stroke-foreground/85 dark:stroke-muted-foreground";
const LIT_EDGE = "fill-none stroke-foreground dark:stroke-[color-mix(in_oklab,var(--color-primary),var(--color-foreground)_55%)]";
const CREASE = "stroke-foreground/25 dark:stroke-muted-foreground/35";
const TONE_CHANGE = "transition-[fill,stroke] duration-200 ease-(--ease-out)";
const DASH = 7; // one dash and its gap, in viewBox units
const LIFT = 7; // how far the lit object rises, in viewBox units

/** Whether the element is on screen now, and whether it has been since it mounted. */
function useOnScreen(ref: RefObject<Element | null>) {
  const [state, setState] = useState({ visible: false, seen: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setState((was) => ({ visible: entry.isIntersecting, seen: was.seen || entry.isIntersecting })),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return state;
}

function SolidShape({ solid, lit = false }: { solid: Solid; lit?: boolean }) {
  return (
    <g>
      {solid.faces.map((face, i) => (
        <path key={i} d={face.d} className={cn((lit ? LIT : FACE)[face.tone], CREASE, TONE_CHANGE)} />
      ))}
      {solid.marks.length > 0 && <path d={solid.marks.join("")} className={cn("fill-none", CREASE)} />}
      <path d={solid.outline} className={cn(lit ? LIT_EDGE : EDGE, TONE_CHANGE)} />
      {solid.dots && <path d={solid.dots} strokeWidth={2.5} className={EDGE} />}
    </g>
  );
}

/**
 * The default name for the figure: one line, without the steps. The list of stage names
 * under the drawing reads the steps in order and marks the active one, so they are heard once.
 */
export function describe(stages: SceneStage[], source: ScreenKind | null = null) {
  const from = source ? `, fed from a ${source}` : "";
  return `A process in ${stages.length} ${stages.length === 1 ? "step" : "steps"}${from}, drawn as objects on a table.`;
}

/** The screen's layout size in CSS px; the drawing maps it onto the glass. */
const SCREEN_WIDTH = 180;

/** The caller's screen, laid out flat and mapped onto the tilted glass by one affine transform. */
function ScreenContent({ glass, children }: { glass: [Pt, Pt, Pt]; children: ReactNode }) {
  const [[ox, oy], [rx, ry], [bx, by]] = glass;
  const [ux, uy, vx, vy] = [rx - ox, ry - oy, bx - ox, by - oy];
  const height = Math.round((SCREEN_WIDTH * Math.hypot(vx, vy)) / Math.hypot(ux, uy));
  const matrix = [ux / SCREEN_WIDTH, uy / SCREEN_WIDTH, vx / height, vy / height, ox, oy].map((n) => n.toFixed(4)).join(" ");
  return (
    <foreignObject data-iso-screen="" x={0} y={0} width={SCREEN_WIDTH} height={height} transform={`matrix(${matrix})`}>
      <div inert className="size-full overflow-hidden bg-card text-card-foreground">
        {children}
      </div>
    </foreignObject>
  );
}

/** The scene: the drawing, the stage names under its route, and a pause control while dashes flow. */
export function IsoLineScene({
  stages = DEFAULT_STAGES,
  active = 0,
  connectors,
  source = "laptop",
  still = false,
  "aria-label": label,
  id,
  className,
}: IsoLineSceneProps) {
  const reduce = (useReducedMotion() ?? false) || still;
  const box = useRef<HTMLDivElement>(null);
  const { visible, seen } = useOnScreen(box);
  const [paused, setPaused] = useState(false);
  const routes = useMemo(() => connectors ?? chain(stages.length), [connectors, stages.length]);
  const kind = typeof source === "string" ? source : (source?.kind ?? null);
  const screen = typeof source === "object" ? source?.screen : undefined;
  const filled = screen != null;
  const scene = useMemo(() => layout(stages, routes, kind, filled), [stages, routes, kind, filled]);
  const flowing = !reduce && visible && !paused;

  return (
    <figure id={id} aria-label={label ?? describe(stages, kind)} className={cn("relative m-0 pb-10", className)} data-active={active} data-flowing={flowing}>
      <div ref={box} className="relative">
        <Drawing scene={scene} stages={stages} routes={routes} active={active} entered={seen || reduce} reduce={reduce} flowing={flowing} screen={screen} />
        <StageNames scene={scene} stages={stages} active={active} />
      </div>
      {!reduce && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-0 right-0 size-11 text-muted-foreground"
          aria-label={paused ? "Play the flow" : "Pause the flow"}
          aria-pressed={paused}
          onClick={() => setPaused((was) => !was)}
        >
          {paused ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
        </Button>
      )}
    </figure>
  );
}

interface DrawingProps {
  scene: Layout;
  stages: SceneStage[];
  routes: SceneConnector[];
  active: number;
  entered: boolean;
  reduce: boolean;
  flowing: boolean;
  screen?: ReactNode;
}

function Drawing({ scene, stages, routes, active, entered, reduce, flowing, screen }: DrawingProps) {
  const fade = `iso-fade-${useId().replace(/[^\w-]/g, "")}`;
  const flow = useRef<SVGPathElement>(null);
  const into = routes.findIndex(([, to]) => to === active);
  const [x0, y0, w, h] = scene.viewBox;
  useEffect(() => {
    const el = flow.current;
    if (!el || !flowing) return;
    const run = animate(el, { strokeDashoffset: [0, -DASH] }, { duration: 0.7, ease: "linear", repeat: Infinity });
    return () => run.stop();
  }, [flowing, into]);
  // Slabs rise into place once, in order, inside 450 ms; reduced motion starts where it ends.
  const rise = (i: number) => ({
    initial: reduce ? false : { opacity: 0, y: 12 },
    animate: entered ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.28, ease: EASE_OUT, delay: Math.min(i, 4) * 0.035 },
  });

  return (
    <svg viewBox={scene.viewBox.join(" ")} aria-hidden="true" className="block h-auto w-full [&_path]:[vector-effect:non-scaling-stroke]" strokeWidth={1} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={`${fade}-g`} cx="50%" cy="50%" r="60%">
          <stop offset="0.35" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </radialGradient>
        <mask id={fade} maskUnits="userSpaceOnUse" x={x0} y={y0} width={w} height={h}>
          <rect x={x0} y={y0} width={w} height={h} fill={`url(#${fade}-g)`} />
        </mask>
      </defs>
      <path d={scene.grid} mask={`url(#${fade})`} className="fill-none stroke-border/70 dark:stroke-border/80" />
      {scene.routes.map((d, i) => (
        <path key={i} ref={i === into ? flow : undefined} d={d} strokeDasharray="2 5" className={cn("fill-none", TONE_CHANGE, i === into ? "stroke-foreground" : "stroke-muted-foreground/60")} />
      ))}
      <motion.g {...rise(0)}>
        {scene.source.map((solid, i) => (
          <SolidShape key={i} solid={solid} />
        ))}
        {scene.glass && screen != null && <ScreenContent glass={scene.glass}>{screen}</ScreenContent>}
      </motion.g>
      {scene.stages.map((stage, i) => (
        <motion.g key={i} {...rise(i + 1)}>
          <SolidShape solid={stage.slab} />
          {stage.parts.map(({ index, solid }) => {
            const lit = i === active && index === highlightOf(stages[i]);
            return (
              <motion.g key={index} initial={false} animate={{ y: lit ? -LIFT : 0 }} transition={reduce ? INSTANT : SPRING_DEFAULT}>
                <SolidShape solid={solid} lit={lit} />
              </motion.g>
            );
          })}
        </motion.g>
      ))}
    </svg>
  );
}

/** The stage names, real text, each hung under its stage's route; the active one reads first. */
function StageNames({ scene, stages, active }: { scene: Layout; stages: SceneStage[]; active: number }) {
  const [x0, y0, w, h] = scene.viewBox;
  return (
    <ol className="pointer-events-none absolute inset-0 m-0 list-none p-0">
      {scene.stages.map((stage, i) => (
        <li
          key={i}
          aria-current={i === active ? "step" : undefined}
          className={cn(
            "absolute flex -translate-x-1/2 flex-col items-center gap-1.5 text-center text-sm text-balance",
            i === active ? "font-medium text-foreground" : "text-muted-foreground",
          )}
          style={{
            left: `${((stage.anchor[0] - x0) / w) * 100}%`,
            top: `${((stage.anchor[1] - y0) / h) * 100}%`,
            width: `${((scene.labelWidth * 1.2) / w) * 100}%`,
          }}
        >
          <span aria-hidden="true" className="flex gap-1">
            {Array.from({ length: i + 1 }, (_, n) => (
              <span key={n} className="size-1 rounded-full bg-current" />
            ))}
          </span>
          <span title={stages[i].label} className="line-clamp-3 max-w-full [overflow-wrap:anywhere]">
            {stages[i].label}
          </span>
          {stages[i].figure && <span className="text-xs font-normal text-muted-foreground tabular-nums">{stages[i].figure}</span>}
        </li>
      ))}
    </ol>
  );
}
