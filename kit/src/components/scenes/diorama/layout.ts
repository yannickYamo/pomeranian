// Where everything sits and when it moves, in plain numbers. No three.js here: the still
// image's labels are placed with the same projection the live camera uses, so this file is
// shared by the page and the lazily loaded scene.
import type { StationKind } from "./data";

export type Vec3 = [number, number, number];

/** The board: its size, and the top its tiles sit on (y = 0). */
export const BOARD = { width: 12, depth: 6.6, thickness: 0.7, radius: 0.95 };

/** The belt runs along x; items ride on its top. */
export const BELT = { from: -4.5, to: 4.5, z: 0.15, top: 0.78, width: 1.15 };

/** The camera looks at TARGET from this direction, a three-quarter view from the front right. */
export const TARGET: Vec3 = [0.1, 0.2, 0];
export const VIEW_DIRECTION: Vec3 = normalize([0.5, 0.78, 1]);
/** How many world units fit across the stage's width: the camera zooms to keep the board in view. */
export const SPAN = 15.2;

/** One cycle: items rest at a station, then glide to the next one together. */
export const REST = 0.9;
export const GLIDE = 1.7;
export const CYCLE = REST + GLIDE;
/** The moment the still frame shows: items resting at their stations, mid-way through the stream. */
export const STILL_TIME = 3 * CYCLE + 0.55;

/** The height a station's label floats at, by kind; alternate stations float a little higher. */
const LABEL_HEIGHT: Record<StationKind, number> = { gate: 2.55, bowl: 2.35, ring: 2.25, stack: 1.95 };

export function stationX(index: number, count: number): number {
  if (count < 2) return 0;
  return BELT.from + (index * (BELT.to - BELT.from)) / (count - 1);
}

/** Below this stage width the labels stagger further apart, so neighbours never touch. */
export const NARROW = 480;

export function labelAnchor(index: number, count: number, kind: StationKind, width: number): Vec3 {
  const lift = index % 2 === 1 ? (width < NARROW ? 1.5 : 0.45) : 0;
  const behind = kind === "bowl" || kind === "stack" ? -0.95 : 0;
  return [stationX(index, count), LABEL_HEIGHT[kind] + lift, BELT.z + behind];
}

export function easeInOut(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
}

/** Where in its cycle the stream is: which cycle, the time into it, and how far the glide has gone (0 to 1). */
export function phaseAt(time: number) {
  const cycle = Math.floor(time / CYCLE);
  const into = time - cycle * CYCLE;
  const glide = into < REST ? 0 : easeInOut((into - REST) / GLIDE);
  return { cycle, into, glide };
}

/** A soft wobble that dies away: 1 at its peak, back to 0 by `length` seconds. */
export function bob(since: number, length = 0.7): number {
  if (since < 0 || since > length) return 0;
  const k = since / length;
  return Math.sin(k * Math.PI * 2) * (1 - k) * (1 - k);
}

function normalize([x, y, z]: Vec3): Vec3 {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The pixel a world point lands on in a stage of this size, as the orthographic camera draws it. */
export function project(point: Vec3, width: number, height: number): { x: number; y: number } {
  const forward: Vec3 = [-VIEW_DIRECTION[0], -VIEW_DIRECTION[1], -VIEW_DIRECTION[2]];
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const rel: Vec3 = [point[0] - TARGET[0], point[1] - TARGET[1], point[2] - TARGET[2]];
  const zoom = width / SPAN;
  return { x: width / 2 + dot(rel, right) * zoom, y: height / 2 - dot(rel, up) * zoom };
}
