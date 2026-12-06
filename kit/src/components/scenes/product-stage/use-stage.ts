import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

/** How far a drag travels, in px, before it counts as a swipe to the next item. */
const SWIPE = 48;

/**
 * Which item is on the stage and which way the last change went, with the three ways to
 * change it: the picker (and its arrow keys), the two arrows, and a swipe. A swipe always
 * has a press beside it.
 */
export function useStage(count: number, initial: number) {
  const [index, setIndex] = useState(Math.max(0, Math.min(initial, count - 1)));
  const [direction, setDirection] = useState<1 | -1>(1);
  const start = useRef<number | null>(null);

  const show = (next: number, way?: 1 | -1) => {
    if (count < 1) return;
    const to = (next + count) % count;
    if (to === index) return;
    setDirection(way ?? (to > index ? 1 : -1));
    setIndex(to);
  };
  const step = (way: 1 | -1) => show(index + way, way);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "Home") show(0, -1);
    else if (event.key === "End") show(count - 1, 1);
    else return;
    event.preventDefault();
  };
  const onPointerDown = (event: PointerEvent) => {
    start.current = event.pointerType === "mouse" ? null : event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    const from = start.current;
    start.current = null;
    if (from === null || Math.abs(event.clientX - from) < SWIPE) return;
    step(event.clientX < from ? 1 : -1);
  };
  return { index, direction, show, step, onKeyDown, onPointerDown, onPointerUp };
}
