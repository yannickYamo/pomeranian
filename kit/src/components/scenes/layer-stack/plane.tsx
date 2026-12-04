import { motion, type Transition } from "motion/react";

import { cn } from "@/lib/utils";

import { CLOSED, H, W } from "./geometry";
import type { LayerTone, StackConnector, StackLayer } from "./types";

// Ink on paper in light, lit lines in dark: the planes take only theme slots and the accent.
const TONES: Record<LayerTone, string> = {
  solid: "border border-foreground/30 bg-muted shadow-[var(--shadow-float)] dark:border-foreground/20 dark:bg-background",
  faint: "border border-dashed border-foreground/35 bg-foreground/[0.02] dark:border-primary/40 dark:bg-primary/[0.03]",
  accent:
    "border-[1.5px] border-primary bg-[color-mix(in_srgb,var(--accent)_5%,var(--raised))] shadow-[var(--shadow-float)] dark:bg-[color-mix(in_srgb,var(--accent)_10%,var(--ground))] dark:shadow-[0_0_48px_-16px_var(--accent)]",
};

/**
 * A dotted line standing up from its layer to the one above. It is turned to face the
 * camera (45 degrees round Z, then up), so it reads as a line and its point as a dot.
 */
function Connector({ at, gap, open, transition, still }: { at: StackConnector; gap: number; open: boolean; transition: Transition; still: boolean }) {
  return (
    <div
      className="absolute w-px origin-top"
      style={{ left: at.x * W, top: at.y * H, height: gap, transform: "rotateZ(45deg) rotateX(90deg)" }}
    >
      <motion.div
        className="relative h-full w-0 origin-top border-l border-dotted border-foreground/45 dark:border-primary/60"
        initial={false}
        animate={{ scaleY: open ? 1 : CLOSED / gap }}
        transition={transition}
      >
        {/* The point that travels up. Still, it waits half-way; moving, use-travel drives it. */}
        <span
          data-travel-dot={gap}
          className="absolute -top-[3px] -left-[3.5px] size-1.5 rounded-full bg-primary dark:shadow-[0_0_8px_1px_var(--accent)]"
          style={still ? { transform: `translateY(${gap / 2}px)` } : { opacity: 0 }}
        />
      </motion.div>
    </div>
  );
}

/** A small ring flat on the plane where a connector leaves it or arrives. */
function Foot({ at }: { at: StackConnector }) {
  return (
    <span
      className="absolute size-2.5 -translate-1/2 rounded-full border-[1.5px] border-primary bg-card"
      style={{ left: at.x * W, top: at.y * H }}
    />
  );
}

/** A layer of the stack: a tilted plane holding real content, with its connectors to the layer above. */
export function Plane({
  layer,
  z,
  gap,
  open,
  active,
  transition,
  connectors,
  arrivals,
  still,
}: {
  layer: StackLayer;
  z: number;
  gap: number;
  open: boolean;
  active: boolean;
  transition: Transition;
  connectors: StackConnector[];
  /** The connectors that end on this layer, from the one below. */
  arrivals: StackConnector[];
  still: boolean;
}) {
  const place = { left: -W / 2, top: -H / 2, width: W, height: H };
  // Two siblings at the same height: the plane, flat, painted as one surface; and a frame
  // with no paint of its own that holds the connectors standing up from it. A painted
  // element that also keeps its children in 3D is sorted badly by the browser.
  return (
    <>
      <motion.div
        data-layer={layer.id}
        data-active={active || undefined}
        className={cn(
          "absolute rounded-xl will-change-transform",
          "outline-2 outline-offset-6 outline-transparent data-active:outline-primary",
          TONES[layer.tone ?? "solid"],
        )}
        style={place}
        initial={false}
        animate={{ z }}
        transition={transition}
      >
        <div className="absolute inset-0 overflow-hidden rounded-[inherit]">{layer.content}</div>
        {[...arrivals, ...connectors].map((at) => (
          <Foot key={`foot-${at.from}-${at.x}-${at.y}`} at={at} />
        ))}
      </motion.div>
      {connectors.length > 0 && (
        <motion.div className="absolute [transform-style:preserve-3d]" style={place} initial={false} animate={{ z }} transition={transition}>
          {connectors.map((at) => (
            <Connector key={`${at.x}-${at.y}`} at={at} gap={gap} open={open} transition={transition} still={still} />
          ))}
        </motion.div>
      )}
    </>
  );
}
