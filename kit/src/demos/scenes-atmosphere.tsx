// The atmospheres on the kit page: six living backgrounds drawn by a shader, each behind
// the same first-screen words.
import { useState } from "react";

import { Atmosphere, type AtmosphereKind } from "@/components/scenes/atmosphere/atmosphere";
import { Button } from "@/components/ui/button";

import { Part, SampleStates } from "../part";

type Sample = AtmosphereKind | "still" | "own";

const SAMPLES: { value: Sample; label: string }[] = [
  { value: "nebula", label: "Nebula" },
  { value: "galaxy", label: "Galaxy" },
  { value: "eclipse", label: "Eclipse" },
  { value: "horizon", label: "Horizon" },
  { value: "aurora", label: "Aurora" },
  { value: "rift", label: "Torn sky" },
  { value: "own", label: "Own colours" },
  { value: "still", label: "Reduced motion" },
];

/** A project's own four colours on the nebula: the same shader, another world. */
const OWN = { ground: "#0c0a09", a: "#0f766e", b: "#a16207", c: "#fef3c7" };

export function AtmospherePart() {
  const [sample, setSample] = useState<Sample>("nebula");
  const kind: AtmosphereKind = sample === "still" || sample === "own" ? "nebula" : sample;
  return (
    <Part id="atmosphere" title="Atmosphere">
      <SampleStates id="atmosphere" states={SAMPLES} value={sample} onChange={setSample} />
      <div id="atmosphere-block">
        <Atmosphere key={sample} kind={kind} colors={sample === "own" ? OWN : undefined} still={sample === "still"}>
          <div className="flex max-w-xl flex-col items-start gap-4">
            <h3 className="text-2xl font-semibold tracking-tight text-balance @2xl:text-3xl">Every order, tracked to the door</h3>
            <p className="text-base text-white/80 text-pretty">One place for what was sent, where it is now and when it arrives.</p>
            <Button className="pointer-coarse:h-11">Track an order</Button>
          </div>
        </Atmosphere>
      </div>
    </Part>
  );
}
