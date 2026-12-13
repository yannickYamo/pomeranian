// Where the shapes are, with no three.js and no physics engine: how many a stage of a given
// width shows, where they start, the composed arrangement the still draws, the pull that
// brings them to the centre, and the zoom that fits them to the stage. Pure functions, so
// the unit tests can hold every number.
import type { ShapeKind, ShapeSpec } from "./data.ts";

export type Vec3 = [x: number, y: number, z: number];

/** A shape's place and turn. Rotation is Euler x, y, z in radians. */
export type Placed = { at: Vec3; rotation: Vec3 };

/** Below this window width the scene is a phone's: half the bodies, a lower pixel ratio. */
export const NARROW = 640;
export const COUNT = { wide: 24, narrow: 12 } as const;

/** How many shapes a window this wide shows. A width not known (zero) counts as wide. */
export function countFor(width: number): number {
  return width > 0 && width < NARROW ? COUNT.narrow : COUNT.wide;
}

/** The first `count` shapes; a list shorter than the count repeats from its start. */
export function pick(shapes: ShapeSpec[], count: number): ShapeSpec[] {
  if (shapes.length === 0) return [];
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => shapes[i % shapes.length]);
}

/**
 * Each kind's proportions as multiples of its size. The meshes, the colliders and the
 * still are all cut from these, so what is drawn is what collides.
 */
export const PROPORTIONS = {
  ball: { radius: 1 },
  capsule: { radius: 0.5, half: 0.55 },
  ring: { radius: 0.72, tube: 0.28 },
  block: { half: 0.7, round: 0.24 },
  cone: { radius: 0.8, half: 0.82, round: 0.2 },
} as const;

const REACH: Record<ShapeKind, number> = { ball: 1, capsule: 1.05, ring: 1, block: 0.95, cone: 0.95 };

/** The radius of the circle a shape needs in the composed arrangement. */
export const reach = (spec: ShapeSpec): number => spec.size * REACH[spec.kind];

/** A small seeded generator (mulberry32): the same seed always scatters the same way. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const TURN = Math.PI * 2;

/** The first free spot on a sunflower spiral out from the centre: big shapes go first, so they sit in the middle. */
function freeSpot(radius: number, taken: { x: number; y: number; r: number }[], gap: number): { x: number; y: number } {
  for (let step = 0; ; step++) {
    const distance = 0.3 * Math.sqrt(step);
    const x = Math.cos(step * GOLDEN_ANGLE) * distance;
    const y = Math.sin(step * GOLDEN_ANGLE) * distance;
    if (taken.every((other) => Math.hypot(other.x - x, other.y - y) >= other.r + radius + gap)) return { x, y };
  }
}

/**
 * The composed arrangement: every shape placed, none overlapping, the largest near the
 * middle, centred on the origin. The still draws it, and reduced motion shows it in 3D
 * with no simulation. Deterministic: the same list gives the same picture.
 */
export function compose(shapes: ShapeSpec[], seed = 7, gap = 0.08): Placed[] {
  const random = seeded(seed);
  const order = shapes.map((_, i) => i).sort((a, b) => reach(shapes[b]) - reach(shapes[a]) || a - b);
  const taken: { x: number; y: number; r: number }[] = [];
  const placed: Placed[] = new Array(shapes.length);
  for (const i of order) {
    const r = reach(shapes[i]);
    const spot = freeSpot(r, taken, gap);
    taken.push({ ...spot, r });
    // A little depth and a free turn, so the 3D still is not a flat sheet of stickers.
    placed[i] = { at: [spot.x, spot.y, (random() - 0.5) * 0.6], rotation: [(random() - 0.5) * 1.2, (random() - 0.5) * 1.2, random() * TURN] };
  }
  const xs = taken.map((t) => [t.x - t.r, t.x + t.r]).flat();
  const ys = taken.map((t) => [t.y - t.r, t.y + t.r]).flat();
  const cx = taken.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0;
  const cy = taken.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0;
  for (const place of placed) place.at = [place.at[0] - cx, place.at[1] - cy, place.at[2]];
  return placed;
}

/** The radius of the circle that holds the whole arrangement. */
export function clusterRadius(shapes: ShapeSpec[], placed: Placed[]): number {
  return placed.reduce((most, place, i) => Math.max(most, Math.hypot(place.at[0], place.at[1]) + reach(shapes[i])), 0);
}

/**
 * Where the live scene starts: a loose ring outside `radius`, each body stepped outward
 * along its own bearing until it is clear of those before it. Two bodies that start inside
 * each other are thrown apart at the first step, and the scene opens with an explosion.
 */
export function scatter(shapes: ShapeSpec[], radius: number, seed = 11): Placed[] {
  const random = seeded(seed);
  const taken: { x: number; y: number; r: number }[] = [];
  return shapes.map((spec, i) => {
    const angle = i * GOLDEN_ANGLE + random() * 0.4;
    const r = reach(spec);
    let distance = radius + r;
    const clear = () => taken.every((other) => Math.hypot(other.x - Math.cos(angle) * distance, other.y - Math.sin(angle) * distance) >= other.r + r);
    while (!clear()) distance += 0.25;
    const at: Vec3 = [Math.cos(angle) * distance, Math.sin(angle) * distance, (random() - 0.5) * radius * 0.4];
    taken.push({ x: at[0], y: at[1], r });
    return { at, rotation: [random() * TURN, random() * TURN, random() * TURN] };
  });
}

export type Pull = {
  /** Acceleration toward the centre per unit of distance, in 1/s². */
  strength: number;
  /** How much harder depth is pulled than width and height: the cluster ends as a thick disc facing the camera, so few shapes hide. */
  flatten: number;
  /** The largest acceleration, so a shape far out drifts in and is never fired in. */
  most: number;
};

export const PULL: Pull = { strength: 5, flatten: 8, most: 14 };

/** The acceleration on a body at `at`: a spring to the origin, stiffer in depth, capped. */
export function pullOn(at: Vec3, pull: Pull = PULL): Vec3 {
  const a: Vec3 = [-at[0] * pull.strength, -at[1] * pull.strength, -at[2] * pull.strength * pull.flatten];
  const size = Math.hypot(...a);
  if (size <= pull.most) return a;
  const scale = pull.most / size;
  return [a[0] * scale, a[1] * scale, a[2] * scale];
}

/** The share of the pull a body at rest still feels, and the speed (world units a second) at which it feels all of it. */
export const HOLD = { atRest: 0.3, fullAt: 1.5 } as const;

/**
 * How much of the pull a body moving at `speed` feels. A moving shape is pulled in full; a
 * resting one is only held. The full pull on a resting pile squeezes it, and a squeezed
 * pile keeps slipping and never settles.
 */
export function holdOf(speed: number): number {
  return HOLD.atRest + (1 - HOLD.atRest) * Math.min(1, Math.max(0, speed) / HOLD.fullAt);
}

/** The long lens: a narrow field of view from far back flattens perspective, so sizes read true across the stage. */
export const LENS = { fov: 16, distance: 60, tilt: 0.3 } as const;

/** The height in world units the lens sees at the centre, at zoom 1. */
export const VIEW_HEIGHT = 2 * LENS.distance * Math.tan((LENS.fov * Math.PI) / 360);

/** The zoom at which a square of `span` world units fits the stage's shorter side. */
export function zoomFor(width: number, height: number, span: number): number {
  if (width <= 0 || height <= 0 || span <= 0) return 1;
  return (Math.min(width, height) * VIEW_HEIGHT) / (span * height);
}

/**
 * The settled cluster is a pile, not a flat arrangement: shapes sit in front of each other,
 * so it comes to rest about this much smaller than the composed arrangement of the same list.
 */
export const PACKED = 0.8;

/** The world span the stage is fitted to: the cluster and room around it for the pointer to push into. */
export const spanOf = (radius: number): number => radius * 2.5;
