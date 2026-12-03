// The scene as data, and its layout: where each stage stands, what it holds, where the routes run.
import { block, dashedPath, glassCorners, plane, project, quarterCylinder, screen, slab, UNIT, type Pt, type ScreenKind, type Solid } from "./iso";

/** One object on a stage's slab, in the slab's own units (the slab is 6 by 6). */
export type ScenePart =
  | { kind: "block"; x: number; y: number; w: number; d: number; h: number }
  | { kind: "quarter"; x: number; y: number; r: number; h: number; q: 0 | 1 | 2 | 3 }
  | { kind: "plane"; x: number; y: number; w: number; d: number };

/** One step of the process: its name, the objects on its slab, and which of them lights up when it is active. */
export interface SceneStage {
  label: string;
  /** A figure from the product for this step (say "312 today"), shown under its name and read with it. */
  figure?: string;
  parts: ScenePart[];
  /** Index into `parts` of the object that takes the accent; the first block when left out. */
  highlight?: number;
}

/** A route from one stage to another; -1 is the source screen. */
export type SceneConnector = [from: number, to: number];

const SLAB = 6;
const PITCH = 8;
const LANE = SLAB + 1.6;
const SOURCE = { x: -8, y: 1.2, w: 5.2, d: 3.6 };

/** Three neutral sets of objects, reused in turn when a scene has more stages. */
export const PART_SETS: ScenePart[][] = [
  [
    { kind: "quarter", x: 2.9, y: 3.3, r: 2.3, h: 0.55, q: 1 },
    { kind: "quarter", x: 2.9, y: 2.9, r: 2.3, h: 0.55, q: 2 },
    { kind: "block", x: 3.4, y: 1.0, w: 1.9, d: 1.9, h: 1.0 },
  ],
  [
    { kind: "quarter", x: 2.8, y: 3.0, r: 2.1, h: 0.7, q: 1 },
    { kind: "block", x: 0.8, y: 0.7, w: 1.9, d: 1.6, h: 0.7 },
    { kind: "block", x: 3.3, y: 3.3, w: 1.9, d: 1.7, h: 0.45 },
    { kind: "plane", x: 3.3, y: 0.8, w: 1.9, d: 1.6 },
  ],
  [
    { kind: "quarter", x: 3.0, y: 3.2, r: 2.3, h: 0.6, q: 1 },
    { kind: "quarter", x: 3.2, y: 3.0, r: 2.3, h: 0.6, q: 3 },
    { kind: "block", x: 0.9, y: 0.8, w: 1.7, d: 1.7, h: 0.8 },
  ],
];

export const DEFAULT_STAGES: SceneStage[] = ["Draft", "Check", "Ship"].map((label, i) => ({ label, parts: PART_SETS[i] }));

/** The chain: the source feeds the first stage, each stage the next. */
export const chain = (count: number): SceneConnector[] => Array.from({ length: count }, (_, i) => [i - 1, i]);

/** Which part of a stage lights up. */
export const highlightOf = (stage: SceneStage) =>
  stage.highlight ?? Math.max(0, stage.parts.findIndex((part) => part.kind === "block"));

function partSolid(part: ScenePart, ox: number): Solid {
  const z = 0.7;
  if (part.kind === "block") return block(ox + part.x, part.y, z, part.w, part.d, part.h);
  if (part.kind === "plane") return plane(ox + part.x, part.y, z + 0.02, part.w, part.d);
  return quarterCylinder(ox + part.x, part.y, z, part.r, part.h, part.q);
}

export interface LaidStage {
  slab: Solid;
  /** The parts in drawing order, each with its index in the stage's `parts`. */
  parts: { index: number; solid: Solid }[];
  /** Where the label hangs, in viewBox units. */
  anchor: Pt;
}

export interface Layout {
  viewBox: [number, number, number, number];
  source: Solid[];
  /** Where the source's glass lands (top-left, top-right, bottom-left corners), when a caller's screen fills it. */
  glass: [Pt, Pt, Pt] | null;
  stages: LaidStage[];
  routes: string[];
  grid: string;
  /** Horizontal room for one label, in viewBox units. */
  labelWidth: number;
}

const stageX = (i: number) => i * PITCH;
const entry = (i: number, out: boolean): Pt =>
  i < 0 ? [SOURCE.x + SOURCE.w / 2, SOURCE.y + SOURCE.d] : [stageX(i) + SLAB / 2 + (out ? 0.8 : -0.8), SLAB];

/** Every solid, route and label place for a scene; the viewBox fits them with a margin. `filled`: a caller's screen covers the glass. */
export function layout(stages: SceneStage[], connectors: SceneConnector[], source: ScreenKind | null, filled = false): Layout {
  const laid = stages.map((stage, i) => {
    const parts = stage.parts
      .map((part, index) => ({ index, solid: partSolid(part, stageX(i)) }))
      .sort((a, b) => a.solid.depth - b.solid.depth);
    const anchor = project([stageX(i) + SLAB / 2 - 0.8, LANE + 1, 0]);
    return { slab: slab(stageX(i), 0, SLAB, SLAB, 0.7, 0.3, i + 1), parts, anchor };
  });
  const routes = connectors.map(([a, b]) => dashedPath(entry(a, true), entry(b, false), LANE));
  const last = stageX(Math.max(stages.length - 1, 0)) + SLAB;
  const left = source ? SOURCE.x : 0;
  const labelWidth = PITCH * Math.cos(Math.PI / 6) * UNIT * 0.92;
  const [first, end] = [laid[0]?.anchor ?? [0, 0], laid[laid.length - 1]?.anchor ?? [0, 0]];
  const corners: Pt[] = [
    project([0, SLAB, 0]),
    project([0, 0, 2.6]),
    project([last, 0, 0]),
    [first[0] - labelWidth / 2, first[1]],
    [end[0] + labelWidth / 2, end[1] + UNIT * 1.6],
    ...(source ? [project([SOURCE.x, SOURCE.y + SOURCE.d, 0]), project([SOURCE.x, SOURCE.y - 0.6, 3.9])] : []),
  ];
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  const pad = UNIT * 0.6;
  const box: Layout["viewBox"] = [Math.min(...xs) - pad, Math.min(...ys) - pad, 0, 0];
  box[2] = Math.max(...xs) + pad - box[0];
  box[3] = Math.max(...ys) + pad - box[1];
  return {
    viewBox: box,
    source: source ? screen(SOURCE.x, SOURCE.y, SOURCE.w, SOURCE.d, source, filled) : [],
    glass: source && filled ? glassCorners(SOURCE.x, SOURCE.y, SOURCE.w, SOURCE.d, source) : null,
    stages: laid,
    routes,
    grid: gridPath(left - 24, last + 12, -16, LANE + 28),
    labelWidth,
  };
}

/** A ground grid every two units. */
function gridPath(x0: number, x1: number, y0: number, y1: number): string {
  const lines: string[] = [];
  const snap = (n: number) => Math.floor(n / 2) * 2;
  for (let x = snap(x0); x <= x1; x += 2) lines.push(segment([x, y0], [x, y1]));
  for (let y = snap(y0); y <= y1; y += 2) lines.push(segment([x0, y], [x1, y]));
  return lines.join("");
}

const segment = (a: Pt, b: Pt) => {
  const [p, q] = [project([a[0], a[1], 0]), project([b[0], b[1], 0])];
  return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
};
