// The still, as data: each shape of the composed arrangement as a flat mark an SVG can
// draw, back to front. No React and no three.js, so the tests can check the still shows
// exactly the shapes the live scene simulates.
import type { ShapeKind, ShapeSpec } from "./data.ts";
import type { Placed } from "./layout.ts";
import { toneOf, type Palette } from "./palette.ts";

export type Mark = {
  kind: ShapeKind;
  /** The centre in the drawing's units, y pointing down as SVG has it. */
  x: number;
  y: number;
  /** The turn in the picture plane, in degrees. */
  turn: number;
  size: number;
  color: string;
  gloss: boolean;
};

const round = (value: number) => Math.round(value * 1000) / 1000;

/** One mark per shape, the farthest first so nearer shapes are painted over it. */
export function marksOf(shapes: ShapeSpec[], placed: Placed[], palette: Palette): Mark[] {
  return shapes
    .map((spec, i) => ({ spec, place: placed[i] }))
    .sort((a, b) => a.place.at[2] - b.place.at[2])
    .map(({ spec, place }) => ({
      kind: spec.kind,
      x: round(place.at[0]),
      y: round(-place.at[1]),
      // A ball and a ring look the same at any turn; leaving them at zero keeps their shading from turning with them.
      turn: spec.kind === "ball" || spec.kind === "ring" ? 0 : round((-place.rotation[2] * 180) / Math.PI),
      size: spec.size,
      color: toneOf(spec.tone, palette),
      gloss: spec.finish === "gloss",
    }));
}

/**
 * A cone seen from the side, as one closed SVG path: a triangle whose three corners are
 * arcs of radius `round`, tip up, `2 * radius` wide and `2 * half` tall. One path, not a
 * stroked triangle: a translucent stroke over its own fill would show as a darker rim.
 */
export function conePath(radius: number, half: number, round: number): string {
  const corners = [
    [0, -(half - round)],
    [radius - round, half - round],
    [-(radius - round), half - round],
  ];
  const n = (value: number) => Math.round(value * 1000) / 1000;
  // The outward normal of the side that leaves each corner, going clockwise on the page.
  const normals = corners.map(([x, y], i) => {
    const [nx, ny] = corners[(i + 1) % 3];
    const length = Math.hypot(nx - x, ny - y);
    return [(ny - y) / length, -(nx - x) / length];
  });
  const point = (corner: number, normal: number) => `${n(corners[corner][0] + normals[normal][0] * round)} ${n(corners[corner][1] + normals[normal][1] * round)}`;
  const arc = (corner: number) => `A ${n(round)} ${n(round)} 0 0 1 ${point(corner, corner)}`;
  return `M ${point(0, 2)} ${arc(0)} L ${point(1, 0)} ${arc(1)} L ${point(2, 1)} ${arc(2)} Z`;
}
