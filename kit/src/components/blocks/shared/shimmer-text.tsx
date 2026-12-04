// From better-design (MIT), adapted: theme inks only; under reduced motion the text stays still.
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

/** A short line, such as the verb of a running step, with a light band sweeping across it while `active`. */
export function ShimmerText({ text, active, className }: { text: string; active: boolean; className?: string }) {
  const reduceMotion = useReducedMotion();
  if (!active || reduceMotion) return <span className={className}>{text}</span>;
  return (
    <motion.span
      className={cn("bg-linear-to-r from-muted-foreground via-foreground to-muted-foreground bg-size-[200%_100%] bg-clip-text text-transparent", className)}
      initial={{ backgroundPosition: "100% 0" }}
      animate={{ backgroundPosition: "-100% 0" }}
      transition={{ duration: 1.6, ease: "linear", repeat: Infinity }}
    >
      {text}
    </motion.span>
  );
}
