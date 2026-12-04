import type { ReactNode } from "react";

/**
 * How a plane is drawn. `solid`: an opaque screen, for a real interface. `faint`: a
 * see-through plane with a dashed edge, for what sits in between. `accent`: the one plane
 * the story is about, edged in the accent.
 */
export type LayerTone = "solid" | "faint" | "accent";

/** One plane of the stack. Layers are listed from the bottom up. */
export interface StackLayer {
  id: string;
  /** Shown beside the stack in real text, never tilted. */
  label: string;
  /** Read by screen readers after the label, in the list of layers. */
  description?: string;
  /** A figure from the product for this layer (say "6 apps"), shown under its label and read with it. */
  figure?: string;
  /** Anything: a kit component, a small screen. It is decoration (aria-hidden), so the label carries the meaning. */
  content?: ReactNode;
  tone?: LayerTone;
}

/**
 * A dotted line from a point on layer `from` straight up to the same point on the layer
 * above it. `x` and `y` run from 0 to 1 across the plane, from its back-left corner.
 */
export interface StackConnector {
  from: number;
  x: number;
  y: number;
}
