// A hero picture: soft pastel primitives that drift to the centre, collide, settle and are
// pushed by the pointer. This shell carries no three.js and no physics: it shows the still
// until the lazily loaded scene has drawn a frame, and stays on the still when WebGL is
// missing or lost. The simulation stops off screen, in a hidden tab and when paused; under
// reduced motion the composed arrangement is shown with nothing simulated.
//
// The picture is decoration. It is hidden from screen readers and says nothing the page
// needs: the heading, the words and the action belong in the DOM beside or above it.
import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";

import { DEFAULT_SHAPES, type ShapeSpec } from "./data";
import { hasWebGL, useInView, useNarrow, usePalette, usePrefersReducedMotion } from "./hooks";
import { NARROW, countFor, pick } from "./layout";
import { StillFrame } from "./still";
import "./shapes.css";

const Scene = lazy(() => import("./scene"));

export type ShapesProps = {
  /** The shapes, in order: each one's kind, size and tone. A list shorter than the count repeats. */
  shapes?: ShapeSpec[];
  /** How many to show. By default 24, and 12 in a window narrower than 640 px. */
  count?: number;
  /** false draws the still as if this browser had no WebGL. */
  webgl?: boolean;
  /** Overrides the reader's setting: true shows the composed arrangement, nothing simulated. */
  reducedMotion?: boolean;
  /** Holds the loading state (the still) and never starts the scene. */
  loading?: boolean;
  /** Sizes the stage; by default a square, 4:3 from 640 px up. */
  className?: string;
};

/** A failed start (a refused context, an engine that will not load) falls back to the still. */
class Fallback extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function PauseButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  const Icon = paused ? PlayIcon : PauseIcon;
  return (
    <button
      type="button"
      data-shapes-pause=""
      aria-label={paused ? "Play the shapes" : "Pause the shapes"}
      aria-pressed={paused}
      onClick={onToggle}
      className="absolute right-3 bottom-3 inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-card-foreground shadow-[var(--shadow-float)] transition-colors hover:bg-muted"
    >
      <Icon aria-hidden="true" className="size-4" fill="currentColor" strokeWidth={0} />
    </button>
  );
}

export function Shapes({ shapes = DEFAULT_SHAPES, count, webgl, reducedMotion, loading, className = "aspect-square w-full sm:aspect-[4/3]" }: ShapesProps) {
  const stage = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(NARROW);
  const inView = useInView(stage);
  const prefersReduced = usePrefersReducedMotion();
  const palette = usePalette();
  const still = reducedMotion ?? prefersReduced;
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [rest, setRest] = useState(false);
  const live = webgl !== false && !loading && !failed && hasWebGL();
  const shown = useMemo(() => pick(shapes, count ?? countFor(narrow ? NARROW - 1 : NARROW)), [shapes, count, narrow]);

  // The scene's code is fetched the first time the stage comes into view, not before: the page's words paint first.
  useEffect(() => {
    if (inView && live) setWanted(true);
  }, [inView, live]);

  const playing = live && !still && !paused && inView;
  const mode = !live ? (loading ? "loading" : "still") : !ready ? "loading" : still ? "reduced" : "live";

  return (
    <div
      ref={stage}
      data-shapes={mode}
      data-shapes-rest={mode === "live" ? rest : undefined}
      // Busy only while the scene is actually on its way; off screen, the still is simply the picture.
      aria-busy={Boolean(loading) || (live && wanted && !ready)}
      className={`shapes-stage relative overflow-hidden rounded-xl border border-border ${className}`}
    >
      <div aria-hidden="true" className="absolute inset-0">
        {live && wanted && (
          <Fallback onFail={() => setFailed(true)}>
            <Suspense fallback={null}>
              {/* A new count is a new scene: the bodies start again from the ring. */}
              <Scene key={shown.length} shapes={shown} palette={palette} playing={playing} still={still} narrow={narrow} onReady={() => setReady(true)} onLost={() => setFailed(true)} onRest={setRest} />
            </Suspense>
          </Fallback>
        )}
        {!(live && ready) && <StillFrame shapes={shown} palette={palette} />}
      </div>
      {live && ready && !still && <PauseButton paused={paused} onToggle={() => setPaused((value) => !value)} />}
    </div>
  );
}
