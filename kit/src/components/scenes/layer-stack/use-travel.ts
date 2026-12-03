import { useEffect, useRef, type RefObject } from "react";
import { animate, type AnimationPlaybackControls } from "motion/react";

/** One trip up a connector, in seconds: slow enough to read as ambient, not as a signal. */
const TRIP = 2.6;

/**
 * Sends the points up their connectors in a loop, each at its own phase, and pauses or
 * plays them as `running` changes. Nothing is started while `enabled` is false, so under
 * reduced motion no animation exists at all. Paused points keep their place.
 */
export function useTravel(scope: RefObject<HTMLElement | null>, enabled: boolean, running: boolean, key: string) {
  const controls = useRef<AnimationPlaybackControls[]>([]);
  const runningNow = useRef(running);
  runningNow.current = running;

  useEffect(() => {
    if (!enabled || !scope.current) return;
    const dots = [...scope.current.querySelectorAll<HTMLElement>("[data-travel-dot]")];
    controls.current = dots.map((dot, index) => {
      const gap = Number(dot.dataset.travelDot); // the connector's height, written on the dot
      const trip = animate(
        dot,
        // The whole transform, not `y`: Motion hands it to the compositor, so the loop costs the page nothing.
        { transform: [0, 0.12, 0.88, 1].map((at) => `translateY(${at * gap}px)`), opacity: [0, 1, 1, 0] },
        { duration: TRIP, ease: "linear", times: [0, 0.12, 0.88, 1], repeat: Infinity },
      );
      // Spread the phases with an irregular step, so the points never march in rows.
      trip.time = (index * 0.83) % TRIP;
      if (!runningNow.current) trip.pause();
      return trip;
    });
    return () => {
      for (const trip of controls.current) trip.stop();
      controls.current = [];
    };
  }, [scope, enabled, key]);

  useEffect(() => {
    for (const trip of controls.current) {
      if (running) trip.play();
      else trip.pause();
    }
  }, [running]);
}
