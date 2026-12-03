// The illustration scenes on the kit page, each in every state it can be in.
import { useState } from "react";

import { Diorama, type DioramaProps } from "@/components/scenes/diorama/diorama";
import { DEFAULT_STATIONS, type DecorPiece, type Station } from "@/components/scenes/diorama/data";

import { Part, SampleStates } from "../part";

type DioramaSample = "default" | "loading" | "nowebgl" | "reduced" | "three" | "five" | "long" | "detail";

const DIORAMA_SAMPLES: { value: DioramaSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "loading", label: "Loading" },
  { value: "nowebgl", label: "No WebGL" },
  { value: "reduced", label: "Reduced motion" },
  { value: "three", label: "Three stations" },
  { value: "five", label: "Five stations" },
  { value: "long", label: "Long label" },
  { value: "detail", label: "Product detail" },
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

/** A caller's own detail: stations named and counted in the product's words, its own caption and objects. */
const DETAIL_STATIONS: Station[] = [
  { label: "Received", kind: "gate", spoken: "where new orders arrive", figure: "240 today" },
  { label: "Sorted", kind: "bowl", spoken: "where orders are grouped by size", figure: "3 sizes" },
  { label: "Checked", kind: "ring", spoken: "where each order is checked", figure: "12 checked" },
  { label: "Shipped", kind: "gate", spoken: "where packed orders leave", figure: "228 sent" },
];

const DETAIL_DECOR: DecorPiece[] = [
  { shape: "parcel", at: [4.65, 2.3], tone: 2 },
  { shape: "block", at: [-4.9, 2.3], tone: 1 },
  { shape: "block", at: [-4.05, 2.55], tone: 3 },
  { shape: "stack", at: [1.5, -2.4] },
  { shape: "plant", at: [5.05, -2.35] },
];

const DETAIL: DioramaProps = {
  stations: DETAIL_STATIONS,
  description: "How an order moves through the shop today: received, sorted by size, checked, and shipped.",
  decor: DETAIL_DECOR,
};

const PROPS: Record<DioramaSample, DioramaProps> = {
  default: {},
  loading: { loading: true },
  nowebgl: { webgl: false },
  reduced: { reducedMotion: true },
  three: { stations: THREE },
  five: { stations: FIVE },
  long: { stations: LONG },
  detail: DETAIL,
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
