// The scenes on the kit page, each in every state it can be in.
import { useState } from "react";

import { SegmentedControl } from "@/components/motion/segmented-control";
import { DEFAULT_STAGES, IsoLineScene, PART_SETS, type SceneStage } from "@/components/scenes/iso-line";

import { Part, SampleStates } from "../part";

type SceneSample = "default" | "still" | "long" | "two" | "five";

const stagesFrom = (labels: string[]): SceneStage[] =>
  labels.map((label, i) => ({ label, parts: PART_SETS[i % PART_SETS.length] }));

const SAMPLES: Record<SceneSample, SceneStage[]> = {
  default: DEFAULT_STAGES,
  still: DEFAULT_STAGES,
  long: stagesFrom(["Draft", "Check every change against the agreed list before it goes anywhere", "Ship"]),
  two: stagesFrom(["Draft", "Ship"]),
  five: stagesFrom(["Draft", "Check", "Review", "Ship", "Learn"]),
};

const sampleStates: { value: SceneSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "still", label: "Reduced motion" },
  { value: "long", label: "Long label" },
  { value: "two", label: "Two stages" },
  { value: "five", label: "Five stages" },
];

export function IsoLinePart() {
  const [sample, setSample] = useState<SceneSample>("default");
  const [active, setActive] = useState("0");
  const stages = SAMPLES[sample];
  const step = Math.min(Number(active), stages.length - 1);
  const show = (next: SceneSample) => {
    setSample(next);
    setActive(String(Math.min(Number(active), SAMPLES[next].length - 1)));
  };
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
      <IsoLineScene id="iso-scene" stages={stages} active={step} still={sample === "still"} />
    </Part>
  );
}
