// The stage scenes on the kit page: a product on a stage, and a film scrubbed by the scroll.
import { useState } from "react";

import { DRINKS, LONG_DRINKS } from "@/components/scenes/product-stage/products";
import { ProductStage } from "@/components/scenes/product-stage/product-stage";
import { DAWN_CHAPTERS, DAWN_FRAMES, DAWN_POSTER, LONG_CHAPTERS } from "@/components/scenes/scroll-film/demo";
import { ScrollFilm } from "@/components/scenes/scroll-film/scroll-film";
import { Button } from "@/components/ui/button";

import { Part, SampleStates } from "../part";

type StageSample = "default" | "still" | "long" | "one";

const STAGE_SAMPLES: { value: StageSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "still", label: "Reduced motion" },
  { value: "long", label: "Long content" },
  { value: "one", label: "One item" },
];

export function ProductStagePart() {
  const [sample, setSample] = useState<StageSample>("default");
  const [added, setAdded] = useState("");
  const items = sample === "long" ? LONG_DRINKS : sample === "one" ? DRINKS.slice(0, 1) : DRINKS;
  return (
    <Part id="product-stage" title="Product stage">
      <SampleStates id="stage" states={STAGE_SAMPLES} value={sample} onChange={setSample} />
      <div id="product-stage-block">
        <ProductStage
          key={sample}
          title="Our smoothies"
          items={items}
          still={sample === "still"}
          action={(item) => (
            <Button variant="secondary" onClick={() => setAdded(`${item.name} added to your bag.`)} className="pointer-coarse:h-11">
              Add to bag
            </Button>
          )}
        />
      </div>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {added}
      </p>
    </Part>
  );
}

type FilmSample = "default" | "still" | "long";

const FILM_SAMPLES: { value: FilmSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "still", label: "Reduced motion" },
  { value: "long", label: "Long content" },
];

export function ScrollFilmPart() {
  const [sample, setSample] = useState<FilmSample>("default");
  return (
    <Part id="scroll-film" title="Scroll film">
      <SampleStates id="film" states={FILM_SAMPLES} value={sample} onChange={setSample} />
      <div id="scroll-film-block">
        <ScrollFilm
          key={sample}
          title="A morning at the cabin"
          alt="A valley of layered ridges at dawn, with a small cabin on one of them and the sun above the far ridge."
          frames={DAWN_FRAMES}
          poster={DAWN_POSTER}
          chapters={sample === "long" ? LONG_CHAPTERS : DAWN_CHAPTERS}
          still={sample === "still"}
        />
      </div>
    </Part>
  );
}
