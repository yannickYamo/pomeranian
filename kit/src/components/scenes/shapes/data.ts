// What the scene shows, as data: a list of soft primitives, each with a kind, a size and a
// tone. The live scene, the still and the unit tests all read this list; nothing about a
// shape is decided anywhere else.

/** The primitives. A ring is a torus, a block a rounded box, a cone has a rounded tip and base. */
export type ShapeKind = "ball" | "capsule" | "ring" | "block" | "cone";

/** Clay is matte; gloss adds a thin clear coat, for a few accents only. */
export type Finish = "clay" | "gloss";

export type ShapeSpec = {
  kind: ShapeKind;
  /** Half the shape's reach in world units; the stage is fitted to the whole set, so only ratios matter. */
  size: number;
  /** A palette tone's index (it wraps), or a colour of your own (hex or rgb). */
  tone: number | string;
  finish?: Finish;
};

const shape = (kind: ShapeKind, size: number, tone: number, finish?: Finish): ShapeSpec => ({ kind, size, tone, finish });

/**
 * Twenty-four shapes, ordered so that any first part of the list is still a mix of kinds,
 * sizes and tones: a phone shows the first twelve. A few large, many middling, some small:
 * equal sizes read as a grid, not a composition.
 */
export const DEFAULT_SHAPES: ShapeSpec[] = [
  shape("ball", 1.3, 0),
  shape("ring", 1.15, 1, "gloss"),
  shape("block", 1.0, 2),
  shape("capsule", 0.95, 3),
  shape("cone", 1.05, 4),
  shape("ball", 0.8, 5, "gloss"),
  shape("ring", 0.75, 2),
  shape("capsule", 0.7, 0),
  shape("block", 0.7, 4),
  shape("ball", 0.6, 3),
  shape("cone", 0.7, 1),
  shape("ball", 1.0, 2),
  shape("capsule", 1.1, 5),
  shape("block", 1.15, 1),
  shape("ring", 0.9, 4),
  shape("ball", 0.9, 4, "gloss"),
  shape("cone", 0.85, 0),
  shape("block", 0.6, 5),
  shape("ball", 0.5, 1),
  shape("capsule", 0.6, 2),
  shape("ring", 0.6, 3, "gloss"),
  shape("ball", 0.7, 0),
  shape("cone", 0.6, 3),
  shape("block", 0.85, 3),
];
