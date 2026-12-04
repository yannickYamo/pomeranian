// The workshop's own time. It runs only while the scene plays, so a pause, a hidden tab or
// a scroll away freezes the stream where it was, and reduced motion keeps the still moment.
import { createContext, useContext, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";

import { STILL_TIME } from "./layout";

const TimeContext = createContext<RefObject<number>>({ current: STILL_TIME });

export const useTime = () => useContext(TimeContext);

export function Clock({ playing, children }: { playing: boolean; children: ReactNode }) {
  const time = useRef(STILL_TIME);
  const live = useRef(playing);
  useEffect(() => {
    live.current = playing;
  }, [playing]);
  // Runs before every other frame callback, and never jumps: a long gap counts as one short step.
  useFrame((_, delta) => {
    if (live.current) time.current += Math.min(delta, 0.05);
  }, -1);
  return <TimeContext.Provider value={time}>{children}</TimeContext.Provider>;
}
