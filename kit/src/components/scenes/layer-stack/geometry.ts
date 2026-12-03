// The stack's one camera: an orthographic isometric view, rotateX(55deg) rotateZ(-45deg),
// with no perspective. Every plane is W by H world pixels; layers sit a gap apart along Z.
// Because the camera is orthographic, a point on a layer lands on screen by plain
// arithmetic, so the labels beside the stack are placed without measuring the page.

export const W = 320;
export const H = 224;
/** The distance between two open layers: wide for a few, closer for many, so the stack keeps its height. */
export const gapFor = (count: number) => (count <= 2 ? 120 : count === 3 ? 100 : 78);
/** The distance between two layers of the closed stack, before the entrance. */
export const CLOSED = 6;
/** How far a layer rises when its label is hovered, focused or pressed. */
export const LIFT = 18;

const TILT = (55 * Math.PI) / 180;
const COS = Math.cos(TILT);
const SIN = Math.sin(TILT);

/** Half the stack's width on screen: a plane's corner to corner, seen at 45 degrees. */
export const HALF_WIDE = (W + H) / (2 * Math.SQRT2);
/** Half a plane's height on screen. */
export const HALF_TALL = HALF_WIDE * COS;
/** Where a plane's left corner lands, from the stack's origin, before its height on Z. */
const CORNER_Y = ((W - H) / (2 * Math.SQRT2)) * COS;

/** Room above the top layer for its lift, and a margin round the drawing. */
const PAD = 16;

/** The screen rise of a height on Z. */
export const rise = (z: number) => z * SIN;

/** The layout of a stack of `count` layers at full size, in screen pixels. */
export function stackLayout(count: number) {
  const gap = gapFor(count);
  const top = (count - 1) * gap;
  const originY = PAD + rise(LIFT) + HALF_TALL + rise(top);
  return {
    gap,
    originY,
    height: originY + HALF_TALL + PAD,
    width: 2 * HALF_WIDE + 2 * PAD,
    /** The left corner of layer `index`, where its leader line ends. */
    corner: (index: number) => ({ x: -HALF_WIDE, y: originY + CORNER_Y - rise(index * gap) }),
  };
}
