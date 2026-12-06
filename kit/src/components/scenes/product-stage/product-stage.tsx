import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type CSSProperties, type PointerEvent, type ReactNode, useId, useRef } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { EASE_OUT, FADE } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { StageItem } from "./types";
import { useStage } from "./use-stage";

export interface ProductStageProps {
  /** What the stage shows, for a screen reader: "Our three smoothies". */
  title: string;
  items: StageItem[];
  /** The item shown first. */
  initial?: number;
  /** The one action, for the item on the stage. */
  action?: (item: StageItem) => ReactNode;
  /** No movement at all: items change with a fade. Reduced motion sets this by itself. */
  still?: boolean;
  className?: string;
}

/** The object arrives from the side it was asked from, a little turned, and leaves by the other. */
const ARRIVE = { duration: 0.4, ease: EASE_OUT };
const turned = (way: number) => ({ opacity: 0, x: `${way * 28}%`, rotate: way * 10 });

/** A round arrow on the stage's ground, in its ink. */
function Arrow({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onPress}
      className="grid size-11 place-items-center rounded-full border border-current/40 outline-none transition-transform duration-(--dur-press) ease-(--ease-out) hover:bg-current/10 focus-visible:ring-3 focus-visible:ring-current/50 active:scale-(--press-scale)"
    >
      {children}
    </button>
  );
}

interface PickerProps extends Pick<ReturnType<typeof useStage>, "index" | "show" | "step" | "onKeyDown"> {
  items: StageItem[];
}

/** The ways to change the item by a press: an arrow each side of one dot per item. */
function Picker({ items, index, show, step, onKeyDown }: PickerProps) {
  return (
    <div className="flex items-center gap-3">
      <Arrow label="Previous" onPress={() => step(-1)}>
        <ChevronLeftIcon aria-hidden="true" className="size-5" />
      </Arrow>
      <div role="group" aria-label="Choose one" onKeyDown={onKeyDown} className="flex items-center">
        {items.map((other, i) => (
          <button
            key={other.id}
            type="button"
            aria-label={other.name}
            aria-current={i === index ? "true" : undefined}
            onClick={() => show(i)}
            className="group grid size-6 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-current/50 pointer-coarse:size-11"
          >
            <span className="size-2 rounded-full bg-current opacity-40 transition-[opacity,scale] duration-(--dur-base) ease-(--ease-out) group-aria-[current]:scale-150 group-aria-[current]:opacity-100" />
          </button>
        ))}
      </div>
      <Arrow label="Next" onPress={() => step(1)}>
        <ChevronRightIcon aria-hidden="true" className="size-5" />
      </Arrow>
    </div>
  );
}

/** The object leans toward the pointer and the word away from it: depth, with no loop. */
function useLean(calm: boolean) {
  const frame = useRef<HTMLDivElement>(null);
  const set = (x: string, y: string) => {
    frame.current?.style.setProperty("--lean-x", x);
    frame.current?.style.setProperty("--lean-y", y);
  };
  const lean = (event: PointerEvent) => {
    const box = frame.current?.getBoundingClientRect();
    if (calm || !box || event.pointerType !== "mouse") return;
    set(((event.clientX - box.left) / box.width - 0.5).toFixed(3), ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
  };
  return { frame, lean, rest: () => set("0", "0") };
}

/**
 * One product on a stage: the object in front of a word set as large as the stage, on a
 * ground that changes with the item. The picker, the arrows, the arrow keys and a swipe all
 * change the item; the object leans a little toward the pointer. Nothing plays by itself.
 * Every word is in the page whatever the picture does, and the change is said.
 */
export function ProductStage({ title, items, initial = 0, action, still = false, className }: ProductStageProps) {
  const reduced = useReducedMotion();
  const calm = still || Boolean(reduced);
  const stage = useStage(items.length, initial);
  // A list that got shorter shows its last item; an empty one shows nothing.
  const item = items[Math.min(stage.index, items.length - 1)];
  const { frame, lean, rest } = useLean(calm);
  const nameId = useId();

  if (!item) return null;
  return (
    <section aria-roledescription="carousel" aria-label={title} data-product-stage={calm ? "still" : "live"} className={cn("@container", className)}>
      <div
        ref={frame}
        onPointerMove={lean}
        onPointerLeave={rest}
        onPointerDown={stage.onPointerDown}
        onPointerUp={stage.onPointerUp}
        style={{ backgroundColor: item.ground, color: item.ink, "--lean-x": 0, "--lean-y": 0 } as CSSProperties}
        className="relative isolate flex aspect-[4/5] touch-pan-y flex-col justify-end overflow-hidden rounded-xl transition-colors duration-(--dur-overlay) ease-(--ease-out) @2xl:aspect-[16/9]"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-[36%] -z-10 grid place-items-center">
          {/* As large as the stage allows for its length: a longer word is set smaller, never cut. */}
          <span
            key={item.id}
            style={{ "--chars": Math.max(item.word.length, 1) } as CSSProperties}
            className="translate-x-[calc(var(--lean-x)*-2%)] text-[min(30cqw,calc(125cqw/var(--chars)))] leading-none font-black tracking-tighter whitespace-nowrap uppercase transition-transform duration-(--dur-slow) ease-(--ease-out) @2xl:text-[min(22cqw,calc(125cqw/var(--chars)))]"
          >
            {item.word}
          </span>
        </div>
        {/* Narrow, the object takes the room the words leave, so a long name never runs over it. */}
        <div aria-hidden="true" className="pointer-events-none relative -z-10 grid min-h-0 flex-1 place-items-center pt-[6%] @2xl:absolute @2xl:inset-x-0 @2xl:top-[6%] @2xl:bottom-[8%] @2xl:pt-0">
          <AnimatePresence initial={false} custom={stage.direction} mode="popLayout">
            <motion.div
              key={item.id}
              custom={stage.direction}
              variants={{ enter: (way: number) => (calm ? { opacity: 0 } : turned(way)), exit: (way: number) => (calm ? { opacity: 0 } : turned(-way)) }}
              initial="enter"
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              exit="exit"
              transition={calm ? FADE : ARRIVE}
              className="h-full min-h-0 translate-x-[calc(var(--lean-x)*4%)] translate-y-[calc(var(--lean-y)*3%)] transition-transform duration-(--dur-slow) ease-(--ease-out) *:h-full *:w-auto"
            >
              {item.picture}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 p-4 @2xl:p-6">
          <div className="max-w-[22rem] min-w-0">
            <h3 id={nameId} className="text-xl font-medium [overflow-wrap:anywhere]">
              {item.name}
            </h3>
            <p className="text-sm [overflow-wrap:anywhere]">{item.line}</p>
            {item.detail || action ? (
              <p className="mt-3 flex flex-wrap items-center gap-3">
                {item.detail ? <span className="text-lg font-medium tabular-nums">{item.detail}</span> : null}
                {action?.(item)}
              </p>
            ) : null}
          </div>
          {items.length > 1 ? <Picker items={items} index={stage.index} show={stage.show} step={stage.step} onKeyDown={stage.onKeyDown} /> : null}
        </div>
      </div>
      <p role="status" className="sr-only">
        {item.name}, {stage.index + 1} of {items.length}
      </p>
    </section>
  );
}
