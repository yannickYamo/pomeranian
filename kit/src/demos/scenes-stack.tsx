// The illustration scenes on the kit page, each in every state it can be in.
import { useState } from "react";

import { LayerStack } from "@/components/scenes/layer-stack/layer-stack";
import { DEFAULT_SCENE, FIVE_SCENE, LONG_SCENE, TWO_SCENE } from "@/components/scenes/layer-stack/scenes";

import { Part, SampleStates } from "../part";

type StackSample = "default" | "focused" | "still" | "two" | "five" | "long" | "detail";

const STACK_SAMPLES: { value: StackSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "focused", label: "A layer lifted" },
  { value: "still", label: "Reduced motion" },
  { value: "two", label: "Two layers" },
  { value: "five", label: "Five layers" },
  { value: "long", label: "Long label" },
  { value: "detail", label: "Product detail" },
];

/** A caller's own detail: each layer counted in the product's figures. */
const DETAIL_SCENE = {
  layers: DEFAULT_SCENE.layers.map((layer, i) => ({ ...layer, figure: ["6 apps connected", "48,210 records", "4 steps, 2 s each"][i] })),
  connectors: DEFAULT_SCENE.connectors,
};

const SCENES = { two: TWO_SCENE, five: FIVE_SCENE, long: LONG_SCENE, detail: DETAIL_SCENE };

export function LayerStackPart() {
  const [sample, setSample] = useState<StackSample>("default");
  const scene = sample in SCENES ? SCENES[sample as keyof typeof SCENES] : DEFAULT_SCENE;
  return (
    <Part id="layer-stack" title="Layer stack">
      <SampleStates id="stack" states={STACK_SAMPLES} value={sample} onChange={setSample} />
      <div id="layer-stack-block">
        <LayerStack
          key={sample}
          title="How the assistant sits on your tools"
          layers={scene.layers}
          connectors={scene.connectors}
          lifted={sample === "focused" ? scene.layers.length - 1 : null}
          still={sample === "still"}
        />
      </div>
    </Part>
  );
}
