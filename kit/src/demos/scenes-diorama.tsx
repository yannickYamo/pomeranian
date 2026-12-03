// The illustration scenes on the kit page, each in every state it can be in.
import { useState } from "react";

import { Diorama, type DioramaProps } from "@/components/scenes/diorama/diorama";
import { DEFAULT_STATIONS, type Station } from "@/components/scenes/diorama/data";

import { Part, SampleStates } from "../part";

type DioramaSample = "default" | "loading" | "nowebgl" | "reduced" | "three" | "five" | "long";

const DIORAMA_SAMPLES: { value: DioramaSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "loading", label: "Loading" },
  { value: "nowebgl", label: "No WebGL" },
  { value: "reduced", label: "Reduced motion" },
  { value: "three", label: "Three stations" },
  { value: "five", label: "Five stations" },
  { value: "long", label: "Long label" },
];

const THREE: Station[] = [
  { label: "In", kind: "gate" },
  { label: "Check", kind: "ring" },
  { label: "Done", kind: "gate" },
];

const FIVE: Station[] = [
  { label: "In", kind: "gate" },
  { label: "Sort", kind: "bowl" },
  { label: "Check", kind: "ring" },
  { label: "Pack", kind: "stack" },
  { label: "Done", kind: "gate" },
];

const LONG: Station[] = DEFAULT_STATIONS.map((station) =>
  station.label === "Check" ? { ...station, label: "Check every seam twice before it ships" } : station,
);

const PROPS: Record<DioramaSample, DioramaProps> = {
  default: {},
  loading: { loading: true },
  nowebgl: { webgl: false },
  reduced: { reducedMotion: true },
  three: { stations: THREE },
  five: { stations: FIVE },
  long: { stations: LONG },
};

export function DioramaPart() {
  const [sample, setSample] = useState<DioramaSample>("default");
  return (
    <Part id="diorama" title="Workshop diorama">
      <SampleStates id="diorama" states={DIORAMA_SAMPLES} value={sample} onChange={setSample} />
      <Diorama key={sample} {...PROPS[sample]} />
    </Part>
  );
}
