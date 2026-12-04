// Soft solids drawn from an outline: an arch the belt runs through, with every edge bevelled
// so it reads as one piece of clay rather than parts bolted together.
import { ExtrudeGeometry, Shape } from "three";

export type ArchSize = {
  /** Half the arch's width across the belt. */
  half: number;
  height: number;
  /** Its thickness along the belt. */
  depth: number;
  /** Half the opening's width, and the height of the opening's crown. */
  openHalf: number;
  openHeight: number;
  bevel: number;
};

/** An arch standing on y = 0, its opening along x, centred on the origin. */
export function archGeometry({ half, height, depth, openHalf, openHeight, bevel }: ArchSize) {
  const w = half - bevel;
  const o = openHalf + bevel;
  const shape = new Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(-o, 0);
  shape.lineTo(-o, openHeight - o);
  shape.absarc(0, openHeight - o, o, Math.PI, 0, true);
  shape.lineTo(w, 0);
  shape.lineTo(w, height - bevel - w);
  shape.absarc(0, height - bevel - w, w, 0, Math.PI, false);
  shape.lineTo(-w, 0);
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 6,
    curveSegments: 40,
  });
  geometry.translate(0, bevel, -(depth - 2 * bevel) / 2);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}
