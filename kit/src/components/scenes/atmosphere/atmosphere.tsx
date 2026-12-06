// A living background drawn on the spot: a nebula, a galaxy, an eclipse, a planet's
// horizon, an aurora, or a sky torn open onto light. No picture and no film to load: one
// small shader, four colours. The ground is painted in CSS before the first frame and
// stays when WebGL is missing; the words sit on a scrim so they read over the brightest
// part; it rests when off screen, paused, or when motion is reduced.
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { PauseIcon, PlayIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { type AtmosphereColors, type AtmosphereKind, PALETTES } from "./shaders";
import { useAtmosphere } from "./use-atmosphere";

export type { AtmosphereColors, AtmosphereKind } from "./shaders";

export interface AtmosphereProps {
  kind: AtmosphereKind;
  /** The project's own colours; any left out keep the atmosphere's own. */
  colors?: Partial<AtmosphereColors>;
  /** Where the words sit, so the scrim goes under them. */
  words?: "bottom" | "center";
  /** Draw it as reduced motion does: one frame, no pause control. */
  still?: boolean;
  className?: string;
  children?: ReactNode;
}

const SCRIMS = {
  bottom: "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--ground)_88%,transparent),transparent_62%)]",
  center: "bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--ground)_72%,transparent),transparent_70%)]",
};

export function Atmosphere({ kind, colors, words = "bottom", still = false, className, children }: AtmosphereProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = Boolean(useReducedMotion()) || still;
  const [paused, setPaused] = useState(false);
  const palette = { ...PALETTES[kind], ...colors };
  const state = useAtmosphere(root, canvas, { kind, colors: palette, still: reduced, paused });
  const drawn = state !== "waiting" && state !== "plain";
  const vars = { "--ground": palette.ground, "--glow": palette.a } as CSSProperties;
  return (
    <div
      ref={root}
      data-atmosphere={kind}
      data-state={state}
      style={vars}
      className={cn(
        "dark @container relative isolate flex min-h-[min(34rem,125cqw)] overflow-hidden rounded-xl bg-(--ground) text-white",
        "bg-[radial-gradient(ellipse_at_50%_38%,color-mix(in_oklab,var(--glow)_34%,var(--ground)),var(--ground)_70%)]",
        words === "center" ? "items-center justify-center text-center" : "items-end",
        className,
      )}
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={cn("absolute inset-0 -z-20 size-full transition-opacity duration-(--dur-slow) ease-(--ease-out)", drawn ? "opacity-100" : "opacity-0")}
      />
      <div aria-hidden="true" className={cn("absolute inset-0 -z-10", SCRIMS[words])} />
      <div className="relative w-full p-6 @2xl:p-10">{children}</div>
      {!reduced && state !== "plain" && (
        <Button
          variant="outline"
          size="icon"
          className="absolute top-3 right-3 size-11 border-white/25 bg-black/30 text-white backdrop-blur-sm hover:bg-black/50 hover:text-white"
          aria-label={paused ? "Play the background" : "Pause the background"}
          aria-pressed={paused}
          onClick={() => setPaused((now) => !now)}
        >
          {paused ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
        </Button>
      )}
    </div>
  );
}
