// A soft clay workshop: items come in on the left, pass the stations, leave finished on the
// right. This shell carries no three.js: it shows the still image (with real labels) until
// the lazily loaded scene has drawn its first frame, and stays on the still when WebGL is
// missing. It pauses off screen and in a hidden tab, holds a still frame under reduced
// motion, and offers a pause button whenever it moves.
import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";

import { DEFAULT_ITEMS, DEFAULT_STATIONS, KIND_WORDS, type DecorPiece, type Item, type Station } from "./data";
import { hasWebGL, useInView, usePalette, usePrefersReducedMotion, useSize } from "./hooks";
import { StillFrame } from "./still";
import "./diorama.css";

const Scene = lazy(() => import("./scene"));

export type DioramaProps = {
  /** The product's steps, in order: each one's name, kind, spoken words and figure. */
  stations?: Station[];
  items?: Item[];
  /**
   * The sentence a screen reader hears before the list of stations: what the product does,
   * in its own words. By default a plain account of the workshop, from the first station to the last.
   */
  description?: string;
  /**
   * The secondary objects on the board, to show what the product handles (parcels for a
   * shop, blocks for a warehouse). The live scene draws them; the still image keeps the default set.
   */
  decor?: DecorPiece[];
  /** false draws the still image as if this browser had no WebGL. */
  webgl?: boolean;
  /** Overrides the reader's setting: true holds a still frame. */
  reducedMotion?: boolean;
  /** Holds the loading state (the still image) and never starts the scene. */
  loading?: boolean;
  className?: string;
};

/** A failed WebGL start (a lost or refused context) falls back to the still image. */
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
      data-diorama-pause=""
      aria-label={paused ? "Play the workshop" : "Pause the workshop"}
      aria-pressed={paused}
      onClick={onToggle}
      className="absolute right-3 bottom-3 inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-card-foreground shadow-[var(--shadow-float)] transition-colors hover:bg-muted"
    >
      <Icon aria-hidden="true" className="size-4" fill="currentColor" strokeWidth={0} />
    </button>
  );
}

function Described({ stations, description }: { stations: Station[]; description?: string }) {
  const first = stations[0]?.label ?? "the start";
  const last = stations[stations.length - 1]?.label ?? "the end";
  return (
    <figcaption className="sr-only">
      {description ??
        `A small workshop drawn in clay: items enter at ${first}, ride a belt past each station, and leave finished at ${last}.`}
      <ol>
        {stations.map((station, i) => (
          <li key={i}>
            {station.label}: {station.spoken ?? KIND_WORDS[station.kind]}
            {station.figure ? `, ${station.figure}` : ""}
          </li>
        ))}
      </ol>
    </figcaption>
  );
}

export function Diorama(props: DioramaProps) {
  const { stations = DEFAULT_STATIONS, items = DEFAULT_ITEMS, description, decor, webgl, reducedMotion, loading, className } = props;
  const stage = useRef<HTMLDivElement>(null);
  const size = useSize(stage);
  const inView = useInView(stage);
  const prefersReduced = usePrefersReducedMotion();
  const palette = usePalette();
  const still = reducedMotion ?? prefersReduced;
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [wanted, setWanted] = useState(false);
  const live = webgl !== false && !loading && !failed && hasWebGL();

  // The scene's code is fetched the first time the stage comes into view, not before.
  useEffect(() => {
    if (inView && live) setWanted(true);
  }, [inView, live]);

  const playing = live && ready && !still && !paused && inView;
  const mode = !live ? (loading ? "loading" : "still") : !ready ? "loading" : still ? "reduced" : "live";

  return (
    <figure className={className} data-diorama={mode}>
      <div
        ref={stage}
        // Busy only while the scene is actually on its way; off screen, the still is simply the picture.
        aria-busy={Boolean(loading) || (live && wanted && !ready)}
        className="diorama-stage relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border sm:aspect-[16/10]"
      >
        <div aria-hidden="true" className="absolute inset-0">
          {live && wanted && (
            <Fallback onFail={() => setFailed(true)}>
              <Suspense fallback={null}>
                <Scene stations={stations} items={items} decor={decor} palette={palette} playing={playing} onReady={() => setReady(true)} onLost={() => setFailed(true)} />
              </Suspense>
            </Fallback>
          )}
          {!(live && ready) && <StillFrame stations={stations} palette={palette} size={size} />}
        </div>
        {live && ready && !still && <PauseButton paused={paused} onToggle={() => setPaused((value) => !value)} />}
      </div>
      <Described stations={stations} description={description} />
    </figure>
  );
}
