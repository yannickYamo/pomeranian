// A small isometric projection for line scenes: a few solids, each a list of filled faces,
// one silhouette (its convex hull) and a few marks. Not an engine: x runs down-right,
// y down-left, z up, and the viewer looks along (1, 1, 1), so the faces drawn are the
// top, the +x side ("right") and the +y side ("left").

export type V3 = [number, number, number];
export type Pt = [number, number];
export type Tone = "top" | "left" | "right" | "glass";
export interface Face {
  d: string;
  tone: Tone;
}
/** One solid: faces back to front, the outline (drawn bright), marks (drawn dim), its depth. */
export interface Solid {
  faces: Face[];
  outline: string;
  marks: string[];
  depth: number;
  /** Round dots that number the solid, drawn bright. */
  dots?: string;
}

/** viewBox units per world unit. */
export const UNIT = 14;
const COS30 = Math.cos(Math.PI / 6);

export const project = ([x, y, z]: V3): Pt => [(x - y) * COS30 * UNIT, ((x + y) / 2 - z) * UNIT];
const num = (n: number) => String(Math.round(n * 100) / 100);
const pt = (p: Pt) => `${num(p[0])} ${num(p[1])}`;
export const line = (points: V3[], close = false) =>
  points.map((p, i) => `${i ? "L" : "M"}${pt(project(p))}`).join("") + (close ? "Z" : "");
const face = (tone: Tone, points: V3[]): Face => ({ d: line(points, true), tone });

/** The convex hull of the projected points, as a closed path: a convex solid's silhouette. */
function hull(points: V3[]): string {
  const ps = points.map(project).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]) =>
    list.reduce<Pt[]>((out, p) => {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      return [...out, p];
    }, []);
  const lower = half(ps);
  const upper = half([...ps].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)].map((p, i) => `${i ? "L" : "M"}${pt(p)}`).join("") + "Z";
}

const solid = (faces: Face[], points: V3[], depth: number, marks: string[] = []): Solid => ({
  faces,
  outline: hull(points),
  marks,
  depth,
});

/** A box: its two near sides and its top. */
export function block(x: number, y: number, z: number, w: number, d: number, h: number): Solid {
  const [x1, y1, z1] = [x + w, y + d, z + h];
  const pts: V3[] = [[x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z], [x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]];
  return solid(
    [face("right", [pts[1], pts[2], pts[6], pts[5]]), face("left", [pts[3], pts[2], pts[6], pts[7]]), face("top", pts.slice(4))],
    pts,
    x + y + w / 2 + d / 2,
  );
}

/** A flat sheet lying on z. */
export function plane(x: number, y: number, z: number, w: number, d: number): Solid {
  const pts: V3[] = [[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]];
  return solid([face("top", pts)], pts, x + y + w / 2 + d / 2);
}

/** A slab whose top edge is bevelled by b; `dots` round dots on its left side number it. */
export function slab(x: number, y: number, w: number, d: number, h: number, b: number, dots = 0): Solid {
  const [x1, y1, zb] = [x + w, y + d, h - b];
  const rim: V3[] = [[x + b, y + b, h], [x1 - b, y + b, h], [x1 - b, y1 - b, h], [x + b, y1 - b, h]];
  const base: V3[] = [[x, y, 0], [x1, y, 0], [x1, y1, 0], [x, y1, 0], [x, y, zb], [x1, y, zb], [x1, y1, zb], [x, y1, zb]];
  const numbers = Array.from({ length: dots }, (_, i) => line([[x + 0.8 + i * 0.5, y1, zb / 2], [x + 0.8 + i * 0.5, y1, zb / 2]]));
  const made = solid(
    [
      face("right", [base[1], base[2], base[6], base[5]]),
      face("left", [base[3], base[2], base[6], base[7]]),
      face("right", [base[5], base[6], rim[2], rim[1]]),
      face("left", [base[7], base[6], rim[2], rim[3]]),
      face("top", rim),
    ],
    [...base, ...rim],
    x + y + w / 2 + d / 2,
  );
  return { ...made, dots: numbers.join("") };
}

/** A quarter of a cylinder standing at (cx, cy): quadrant q covers angles q·90° to q·90° + 90°. */
export function quarterCylinder(cx: number, cy: number, z: number, r: number, h: number, q: 0 | 1 | 2 | 3): Solid {
  const a0 = (q * Math.PI) / 2 - (q === 3 ? 2 * Math.PI : 0);
  const a1 = a0 + Math.PI / 2;
  const at = (a: number, zz: number): V3 => [cx + r * Math.cos(a), cy + r * Math.sin(a), zz];
  const arc = (from: number, to: number, zz: number) =>
    Array.from({ length: 13 }, (_, i) => at(from + ((to - from) * i) / 12, zz));
  const seen = (a: number) => Math.cos(a) + Math.sin(a) > 0.001; // a normal at angle a faces the viewer
  const faces: Face[] = [];
  const radial = (a: number, normal: number) =>
    seen(normal) && faces.push(face("left", [[cx, cy, z], at(a, z), at(a, z + h), [cx, cy, z + h]]));
  radial(a0, a0 - Math.PI / 2);
  radial(a1, a1 + Math.PI / 2);
  const [s0, s1] = [Math.max(a0, -Math.PI / 4), Math.min(a1, (3 * Math.PI) / 4)];
  if (s1 > s0) faces.push(face("right", [...arc(s0, s1, z), ...arc(s0, s1, z + h).reverse()]));
  const top: V3[] = [[cx, cy, z + h], ...arc(a0, a1, z + h)];
  faces.push(face("top", top));
  const mid = (a0 + a1) / 2;
  return solid(faces, [[cx, cy, z], ...arc(a0, a1, z), ...top], cx + cy + Math.cos(mid) * r * 0.6 + Math.sin(mid) * r * 0.6);
}

export type ScreenKind = "laptop" | "monitor";

/** The lid of a screen: where it stands, and a point on its face (u across, v up, dy off the face). */
function lidOf(x: number, y: number, w: number, d: number, kind: ScreenKind) {
  const laptop = kind === "laptop";
  const zb = laptop ? 0.3 : 1.4;
  const [hgt, tilt, t] = [d * 0.85, laptop ? 0.45 : 0.15, 0.18];
  const back = laptop ? y : y + d / 2;
  const lid = (u: number, v: number, dy = t): V3 => [x + u * w, back + dy - v * tilt, zb + v * hgt];
  return { laptop, zb, back, lid };
}

/** The glass's inner area, in u and v from 0 to 1 across the lid's face. */
const GLASS = { u0: 0.05, v0: 0.08, u1: 0.95, v1: 0.93 };

/** Where the glass lands in the drawing: its top-left, top-right and bottom-left corners. */
export function glassCorners(x: number, y: number, w: number, d: number, kind: ScreenKind): [Pt, Pt, Pt] {
  const { lid } = lidOf(x, y, w, d, kind);
  return [project(lid(GLASS.u0, GLASS.v1)), project(lid(GLASS.u1, GLASS.v1)), project(lid(GLASS.u0, GLASS.v0))];
}

/**
 * A laptop, or a monitor on a foot: a lid standing at the back edge. Its glass carries a
 * small drawing of steps, or nothing when `blank` (the caller draws its own screen there).
 */
export function screen(x: number, y: number, w: number, d: number, kind: ScreenKind, blank = false): Solid[] {
  const { laptop, zb, back, lid } = lidOf(x, y, w, d, kind);
  const glass = (u0: number, v0: number, u1: number, v1: number): V3[] => [lid(u0, v0), lid(u1, v0), lid(u1, v1), lid(u0, v1)];
  const steps = blank ? [] : [0, 1, 2].map((i) => line(glass(0.2 + i * 0.22, 0.62 - i * 0.16, 0.32 + i * 0.22, 0.72 - i * 0.16), true));
  const panel = solid(
    [
      face("right", [lid(1, 0, 0), lid(1, 0), lid(1, 1), lid(1, 1, 0)]),
      face("top", [lid(0, 1, 0), lid(1, 1, 0), lid(1, 1), lid(0, 1)]),
      face("left", glass(0, 0, 1, 1)),
      face("glass", glass(GLASS.u0, GLASS.v0, GLASS.u1, GLASS.v1)),
    ],
    [lid(0, 0, 0), lid(1, 0, 0), lid(1, 1, 0), lid(0, 1, 0), lid(0, 0), lid(1, 0), lid(1, 1), lid(0, 1)],
    x + back,
    steps,
  );
  if (!laptop) return [block(x + w * 0.3, y + d * 0.25, 0, w * 0.4, d * 0.5, 0.15), block(x + w * 0.47, back - 0.1, 0.15, w * 0.06, 0.2, zb), panel];
  const base = block(x, y, 0, w, d, zb);
  const keys = Array.from({ length: 5 }, (_, i) => line([[x + 0.5, y + 0.4 + i * 0.36, zb], [x + w - 0.5, y + 0.4 + i * 0.36, zb]]));
  const cols = Array.from({ length: 12 }, (_, i) => line([[x + 0.5 + (i * (w - 1)) / 11, y + 0.4, zb], [x + 0.5 + (i * (w - 1)) / 11, y + 1.84, zb]]));
  const pad: V3[] = [[x + w * 0.35, y + 2.2, zb], [x + w * 0.65, y + 2.2, zb], [x + w * 0.65, y + d - 0.35, zb], [x + w * 0.35, y + d - 0.35, zb]];
  return [panel, { ...base, marks: [...keys, ...cols, line(pad, true)] }];
}

/** A dashed route on the ground from a to b, along the grid: out to a lane at y = lane, across, and in. */
export function dashedPath(a: Pt, b: Pt, lane: number): string {
  return line([[a[0], a[1], 0], [a[0], lane, 0], [b[0], lane, 0], [b[0], b[1], 0]]);
}
