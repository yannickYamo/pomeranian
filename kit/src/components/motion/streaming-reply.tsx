// From better-design (MIT), adapted for the Pomeranian kit: words appear as they arrive
// instead of each fading in over 400 ms (a stream is read as it comes and is seen many
// times a day, so it does not animate, and a word mid-fade fails contrast); the height
// follows on --dur-base; under reduced motion the caret holds still.
import { motion, useReducedMotion, type Transition } from "motion/react";
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { BASE, INSTANT } from "@/lib/motion";

/** Props for a streaming reply. */
export type StreamingReplyProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** The answer so far. Pass the whole text each time, not only the new piece. */
  text: string;
  /** True while more text can arrive. The caret shows and the screen reader waits. */
  streaming?: boolean;
};

// The caret is an oscillation, so it eases both ways. It shows only while text arrives.
const BLINK: Transition = { duration: 1, ease: "easeInOut", repeat: Infinity };

/**
 * An answer that arrives in pieces. A caret marks the end while it streams, and the block
 * grows to fit without a jump. Screen readers hear the answer once, when it is complete.
 */
export function StreamingReply({ text, streaming = false, className, ...divProps }: StreamingReplyProps) {
  const reduceMotion = useReducedMotion();
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const node = inner.current;
    if (!node || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // The height follows a measurement only while text arrives; at rest it is `auto`, so a narrower window re-wraps freely.
  const follow = streaming && !reduceMotion && height !== null;

  return (
    <div {...divProps} data-streaming={streaming || undefined} className={cn("text-sm leading-6 text-foreground", className)}>
      <motion.div
        initial={false}
        animate={{ height: follow ? height : "auto" }}
        transition={follow ? BASE : INSTANT}
        className={cn(streaming && "overflow-hidden")}
      >
        {/* Hidden from screen readers while it changes; the line below carries the answer once it is whole. */}
        <div ref={inner} aria-hidden="true" className="wrap-break-word whitespace-pre-wrap">
          {text}
          {streaming && (
            <motion.span
              data-caret=""
              animate={reduceMotion ? { opacity: 1 } : { opacity: [1, 0.2, 1] }}
              transition={reduceMotion ? INSTANT : BLINK}
              className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 rounded-full bg-foreground"
            />
          )}
        </div>
      </motion.div>
      {/* Empty while it streams: a live region that changed with every word would talk over itself. */}
      <p role="status" className="sr-only">
        {streaming ? "" : text}
      </p>
    </div>
  );
}
