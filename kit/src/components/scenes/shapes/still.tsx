// The still: the composed arrangement drawn as SVG, in the same tones, lit from the same
// side, over the same soft floor shadow. It is the loading state, and the whole picture
// where WebGL is missing or was lost. No three.js, no image file: it follows the tokens and
// the list of shapes, so it can never show a scene the page does not have.
import { useId, useMemo } from "react";

import type { ShapeSpec } from "./data";
import { PROPORTIONS, clusterRadius, compose, spanOf } from "./layout";
import { conePath, marksOf, type Mark } from "./marks";
import type { Palette } from "./palette";

/** A mark's outline, centred on the origin, painted with whatever `paint` is: its tone, its shading or its shadow. */
function Glyph({ mark, paint }: { mark: Mark; paint: string }) {
  const s = mark.size;
  if (mark.kind === "ball") return <circle r={s * PROPORTIONS.ball.radius} fill={paint} />;
  if (mark.kind === "ring") {
    const { radius, tube } = PROPORTIONS.ring;
    return <circle r={s * radius} fill="none" stroke={paint} strokeWidth={s * tube * 2} />;
  }
  if (mark.kind === "capsule") {
    const { radius, half } = PROPORTIONS.capsule;
    return <rect x={-s * radius} y={-s * (half + radius)} width={s * radius * 2} height={s * (half + radius) * 2} rx={s * radius} fill={paint} />;
  }
  if (mark.kind === "block") {
    const { half, round } = PROPORTIONS.block;
    return <rect x={-s * half} y={-s * half} width={s * half * 2} height={s * half * 2} rx={s * round} fill={paint} />;
  }
  const { radius, half, round } = PROPORTIONS.cone;
  return <path d={conePath(s * radius, s * half, s * round)} fill={paint} />;
}

/** Light from the upper left on every mark, whatever its turn: the shading is turned back by the mark's own angle. */
function Shade({ id, mark, palette }: { id: string; mark: Mark; palette: Palette }) {
  return (
    <radialGradient id={id} cx="0.34" cy="0.28" r="0.85" gradientTransform={`rotate(${-mark.turn} 0.5 0.5)`}>
      <stop offset="0" stopColor="#fff" stopOpacity={mark.gloss ? 0.5 : 0.3} />
      <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor={palette.shadow} stopOpacity={palette.dark ? 0.5 : 0.3} />
    </radialGradient>
  );
}

const place = (mark: Mark) => `translate(${mark.x} ${mark.y}) rotate(${mark.turn})`;

export function StillFrame({ shapes, palette }: { shapes: ShapeSpec[]; palette: Palette }) {
  const id = useId();
  const { marks, radius } = useMemo(() => {
    const placed = compose(shapes);
    return { marks: marksOf(shapes, placed, palette), radius: clusterRadius(shapes, placed) };
  }, [shapes, palette]);
  const span = spanOf(radius);
  return (
    <svg viewBox={`${-span / 2} ${-span / 2} ${span} ${span}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full" focusable="false">
      <defs>
        <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={radius * 0.035} />
        </filter>
        <filter id={`${id}-floor`} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation={radius * 0.06} />
        </filter>
        {marks.map((mark, i) => (
          <Shade key={i} id={`${id}-shade-${i}`} mark={mark} palette={palette} />
        ))}
      </defs>
      <ellipse cy={radius * 1.02} rx={radius * 0.78} ry={radius * 0.1} fill={palette.shadow} opacity={palette.dark ? 0.6 : 0.28} filter={`url(#${id}-floor)`} />
      {marks.map((mark, i) => (
        <g key={i} transform={place(mark)}>
          {/* The shadow each shape lays on its neighbours: down and to the right, away from the key light. */}
          <g transform={`rotate(${-mark.turn}) translate(${mark.size * 0.1} ${mark.size * 0.16}) rotate(${mark.turn})`} opacity={palette.dark ? 0.55 : 0.3} filter={`url(#${id}-soft)`}>
            <Glyph mark={mark} paint={palette.shadow} />
          </g>
          <Glyph mark={mark} paint={mark.color} />
          <Glyph mark={mark} paint={`url(#${id}-shade-${i})`} />
        </g>
      ))}
    </svg>
  );
}
