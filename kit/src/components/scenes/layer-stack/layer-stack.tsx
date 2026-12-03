// An exploded isometric stack of thin planes, in CSS 3D (no WebGL). Each plane holds real
// content; dotted connectors join points on adjacent planes and small points travel up
// them. Labels sit beside the stack in real text with leader lines. The scene is data:
// pass `layers` (bottom up) and `connectors`; everything else is drawn from them.
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useInView, useReducedMotion, type Transition } from "motion/react";
import { PauseIcon, PlayIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { INSTANT, SPRING_DEFAULT } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { CLOSED, HALF_WIDE, LIFT, stackLayout } from "./geometry";
import { Labels } from "./labels";
import { Plane } from "./plane";
import type { StackConnector, StackLayer } from "./types";
import { useTravel } from "./use-travel";

export type { LayerTone, StackConnector, StackLayer } from "./types";

/** The width wide labels and their leaders take, up to the planes' left corner. */
const LEAD = 264;
/** A stagger step of the entrance (--stagger), from the bottom layer up. */
const STAGGER = 0.04;

export interface LayerStackProps {
  layers: StackLayer[];
  connectors?: StackConnector[];
  /** The figure's accessible name. */
  title: string;
  /** A layer held up from the start, as if its label had been pressed. */
  lifted?: number | null;
  /** Draw it as reduced motion does: open, still, no pause control. */
  still?: boolean;
  className?: string;
}

/** Which layer is up, from the pointer, the keyboard or a press, and whether the stack has opened. */
function useStackState(root: RefObject<HTMLElement | null>, lifted: number | null) {
  const seen = useInView(root, { once: true, amount: 0.35 });
  const visible = useInView(root);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(lifted);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!seen) return;
    const timer = window.setTimeout(() => setSettled(true), 450);
    return () => window.clearTimeout(timer);
  }, [seen]);
  const events = {
    onHover: setHover,
    onFocus: setFocus,
    onToggle: (index: number) => setPinned((now) => (now === index ? null : index)),
  };
  return { seen, visible, settled, pinned, events, active: hover ?? focus ?? pinned };
}

export function LayerStack({ layers, connectors = [], title, lifted = null, still = false, className }: LayerStackProps) {
  const root = useRef<HTMLElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const reduced = Boolean(useReducedMotion()) || still;
  const { seen, visible, settled, pinned, events, active } = useStackState(root, lifted);
  const [paused, setPaused] = useState(false);
  const open = reduced || seen;
  const loops = !reduced && connectors.length > 0;
  const layout = stackLayout(layers.length);
  // Keyed on every point, not only the count: a connector moved restarts the loop on its new dot.
  const travelKey = `${layers.length}:${JSON.stringify(connectors.map(({ from, x, y }) => [from, x, y]))}`;
  useTravel(world, loops, open && visible && !paused, travelKey);

  const transitionOf = (index: number): Transition =>
    reduced ? INSTANT : { ...SPRING_DEFAULT, delay: settled ? 0 : index * STAGGER };
  const zOf = (index: number) => (open ? index * layout.gap : index * CLOSED) + (active === index && !reduced ? LIFT : 0);
  const vars = { "--ox-wide": `${LEAD + HALF_WIDE}px`, "--oy": `${layout.originY}px`, "--h": `${layout.height}px` } as CSSProperties;

  return (
    <figure ref={root} aria-label={title} className={cn("@container min-w-0", className)}>
      <div className="relative [--ox:50%] [--s:0.8] @min-[42rem]:[--ox:var(--ox-wide)] @min-[42rem]:[--s:1]" style={vars}>
        <div className="relative h-[calc(var(--s)*var(--h))]">
          <div
            ref={world}
            aria-hidden="true"
            className="absolute top-[calc(var(--s)*var(--oy))] left-(--ox) [transform-style:preserve-3d] [transform:scale(var(--s))_rotateX(55deg)_rotateZ(-45deg)]"
          >
            {layers.map((layer, index) => (
              <Plane
                key={layer.id}
                layer={layer}
                z={zOf(index)}
                gap={layout.gap}
                open={open}
                active={active === index}
                transition={transitionOf(index)}
                connectors={index < layers.length - 1 ? connectors.filter((at) => at.from === index) : []}
                arrivals={connectors.filter((at) => at.from === index - 1)}
                still={reduced}
              />
            ))}
          </div>
          {loops && (
            <Button
              variant="outline"
              size="icon"
              className="absolute right-0 bottom-0 size-11"
              aria-label={paused ? "Play the moving points" : "Pause the moving points"}
              aria-pressed={paused}
              onClick={() => setPaused((now) => !now)}
            >
              {paused ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
            </Button>
          )}
        </div>
        <Labels layers={layers} corners={layers.map((_, i) => layout.corner(i).y)} lead={LEAD} active={active} pinned={pinned} events={events} />
      </div>
      <ol className="sr-only" aria-label="The layers, from the bottom up">
        {layers.map((layer) => (
          <li key={layer.id}>{layer.description ? `${layer.label}: ${layer.description}` : layer.label}</li>
        ))}
      </ol>
    </figure>
  );
}
