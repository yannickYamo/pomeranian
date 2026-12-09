// From better-design (MIT), adapted: the height on --spring-default, the content fading on
// --dur-base with no rise; under reduced motion it appears at once.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { BASE, INSTANT, SPRING_DEFAULT } from "@/lib/motion";

export interface RevealProps {
  open: boolean;
  children: ReactNode;
  /** So the control that opens it can point at it with `aria-controls`. */
  id?: string;
  className?: string;
  /** False opens and closes at once, for a change the person did not press for. */
  animate?: boolean;
}

/** A region that opens to its full height, as a disclosure does. It never shrinks: in a
 * fixed-height column that scrolls, a box that clips would otherwise be squeezed to fit and
 * cut its last rows instead of letting the column scroll to them. */
export function Reveal({ open, children, id, className, animate = true }: RevealProps) {
  const reduceMotion = useReducedMotion() || !animate;
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          key="reveal"
          id={id}
          initial={reduceMotion ? false : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={reduceMotion ? { height: 0, transition: INSTANT } : { height: 0, opacity: 0 }}
          transition={reduceMotion ? INSTANT : { height: SPRING_DEFAULT, opacity: BASE }}
          className="shrink-0 overflow-hidden"
        >
          <div className={cn(className)}>{children}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
