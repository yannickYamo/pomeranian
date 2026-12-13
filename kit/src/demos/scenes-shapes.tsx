// The physics shapes on the kit page, in every state they can be in. The words and the
// action sit beside the picture in the page, as they would in a hero: the canvas is decoration.
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { ShapeSpec } from "@/components/scenes/shapes/data";
import { Shapes, type ShapesProps } from "@/components/scenes/shapes/shapes";

import { Part, SampleStates } from "../part";

type ShapesSample = "default" | "loading" | "nowebgl" | "reduced" | "six" | "own";

const SHAPES_SAMPLES: { value: ShapesSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "loading", label: "Loading" },
  { value: "nowebgl", label: "No WebGL" },
  { value: "reduced", label: "Reduced motion" },
  { value: "six", label: "Six shapes" },
  { value: "own", label: "Own colours" },
];

/** A caller's own set: one of each kind and a second ball, in colours that are not the palette's. */
const OWN: ShapeSpec[] = [
  { kind: "ball", size: 1.2, tone: "#f2c9a0" },
  { kind: "ring", size: 1.0, tone: "#b9d8c2", finish: "gloss" },
  { kind: "block", size: 0.9, tone: "#c9c3ea" },
  { kind: "capsule", size: 0.9, tone: "#f1b8c4" },
  { kind: "cone", size: 0.9, tone: "#a9d3e6" },
  { kind: "ball", size: 0.7, tone: "#f0dfa0", finish: "gloss" },
];

const PROPS: Record<ShapesSample, ShapesProps> = {
  default: {},
  loading: { loading: true },
  nowebgl: { webgl: false },
  reduced: { reducedMotion: true },
  six: { count: 6 },
  own: { shapes: OWN, count: 6 },
};

export function ShapesPart() {
  const [sample, setSample] = useState<ShapesSample>("default");
  return (
    <Part id="shapes" title="Physics shapes">
      <SampleStates id="shapes" states={SHAPES_SAMPLES} value={sample} onChange={setSample} />
      <div id="shapes-hero" className="grid items-center gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col items-start gap-3">
          <h3 className="text-2xl font-medium text-balance">Everything in its place</h3>
          <p className="text-muted-foreground text-pretty">Move the pointer through the shapes: they make room, then settle again.</p>
          <Button id="shapes-action">Get started</Button>
        </div>
        <Shapes key={sample} {...PROPS[sample]} />
      </div>
    </Part>
  );
}
