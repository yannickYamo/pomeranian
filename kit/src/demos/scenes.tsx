// The scenes on the kit page, each in every state it can be in.
import { useState } from "react";

import { SegmentedControl } from "@/components/motion/segmented-control";
import { DEFAULT_STAGES, IsoLineScene, PART_SETS, type SceneSource, type SceneStage } from "@/components/scenes/iso-line";

import { Part, SampleStates } from "../part";

type SceneSample = "default" | "still" | "long" | "two" | "five" | "detail";

const stagesFrom = (labels: string[]): SceneStage[] =>
  labels.map((label, i) => ({ label, parts: PART_SETS[i % PART_SETS.length] }));

/** A caller's own detail: each step counted in the product's figures. */
const DETAIL_STAGES: SceneStage[] = [
  { label: "Received", figure: "240 today", parts: PART_SETS[0] },
  { label: "Checked", figure: "12 held", parts: PART_SETS[1] },
  { label: "Shipped", figure: "228 sent", parts: PART_SETS[2] },
];

const SAMPLES: Record<SceneSample, SceneStage[]> = {
  default: DEFAULT_STAGES,
  still: DEFAULT_STAGES,
  long: stagesFrom(["Draft", "Check every change against the agreed list before it goes anywhere", "Ship"]),
  two: stagesFrom(["Draft", "Ship"]),
  five: stagesFrom(["Draft", "Check", "Review", "Ship", "Learn"]),
  detail: DETAIL_STAGES,
};

const sampleStates: { value: SceneSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "still", label: "Reduced motion" },
  { value: "long", label: "Long label" },
  { value: "two", label: "Two stages" },
  { value: "five", label: "Five stages" },
  { value: "detail", label: "Product detail" },
];

const ORDERS = [
  { name: "Order 1042", done: true },
  { name: "Order 1043", done: true },
  { name: "Order 1044", done: false },
];

/** The product's own screen on the laptop: a tiny list of today's orders. Few, large shapes, so it reads at any size. */
function OrdersScreen() {
  return (
    <div className="flex h-full flex-col gap-1.5 p-2.5 text-[13px] leading-none">
      <div className="flex items-baseline justify-between font-semibold">
        <span>Orders</span>
        <span className="text-muted-foreground tabular-nums">240</span>
      </div>
      {ORDERS.map((order) => (
        <div key={order.name} className="flex min-h-0 flex-1 items-center gap-2 rounded-md bg-muted px-2">
          <span className={order.done ? "size-2.5 rounded-full bg-primary" : "size-2.5 rounded-full border-2 border-muted-foreground"} />
          <span className="truncate">{order.name}</span>
        </div>
      ))}
    </div>
  );
}

const DETAIL_SOURCE: SceneSource = { kind: "laptop", screen: <OrdersScreen /> };

export function IsoLinePart() {
  const [sample, setSample] = useState<SceneSample>("default");
  const [active, setActive] = useState("0");
  const stages = SAMPLES[sample];
  const step = Math.min(Number(active), stages.length - 1);
  const show = (next: SceneSample) => {
    setSample(next);
    setActive(String(Math.min(Number(active), SAMPLES[next].length - 1)));
  };
  const detail = sample === "detail";
  return (
    <Part id="iso-line" title="Isometric line scene">
      <SampleStates id="scene" states={sampleStates} value={sample} onChange={show} />
      <SegmentedControl
        id="scene-step"
        aria-label="Active stage"
        className="self-start"
        options={stages.map((stage, i) => ({ value: String(i), label: stage.label.length > 12 ? `Step ${i + 1}` : stage.label }))}
        value={String(step)}
        onValueChange={setActive}
      />
      <IsoLineScene
        id="iso-scene"
        stages={stages}
        active={step}
        still={sample === "still"}
        source={detail ? DETAIL_SOURCE : "laptop"}
        aria-label={detail ? "How an order moves through the shop today, from the orders screen." : undefined}
      />
    </Part>
  );
}
