// From better-design (MIT), adapted for the Pomeranian kit: no blur, the roll on
// --spring-fast, success drawn in the theme's --success ink rather than the primary.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { CheckIcon, CircleIcon, Loader2Icon, XIcon, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { FADE, SPRING_FAST } from "@/lib/motion";

/** Where the job behind a status badge stands. */
export type BadgeStatus = "idle" | "pending" | "success" | "failure";

/** Props for a status badge. The children are the visible label, such as "Publishing". */
export type StatusBadgeProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  status: BadgeStatus;
  children: ReactNode;
  /** Reads each change aloud through a polite live region. Turn it off when many badges change together. */
  announce?: boolean;
};

const GLYPHS = {
  idle: CircleIcon,
  pending: Loader2Icon,
  success: CheckIcon,
  failure: XIcon,
} satisfies Record<BadgeStatus, LucideIcon>;

// The glyph and the word carry the meaning; colour only reinforces it.
const TONES = {
  idle: "border-border bg-muted text-muted-foreground",
  pending: "border-border bg-muted text-foreground",
  success: "border-success/40 bg-success/10 text-foreground [&_svg]:text-success",
  failure: "border-destructive/40 bg-destructive/10 text-destructive",
} satisfies Record<BadgeStatus, string>;

/**
 * The state of a running job, such as an export or a sync. When the status changes, the
 * icon and the label roll to the new state.
 */
export function StatusBadge({ status, children, announce = true, className, ...spanProps }: StatusBadgeProps) {
  const reduceMotion = useReducedMotion();
  const Glyph = GLYPHS[status];
  const swap = reduceMotion ? FADE : SPRING_FAST;
  const enter = reduceMotion ? { opacity: 0 } : { opacity: 0, y: "60%" };
  const leave = reduceMotion ? { opacity: 0 } : { opacity: 0, y: "-60%" };

  return (
    <span
      {...spanProps}
      role={announce ? "status" : spanProps.role}
      data-status={status}
      className={cn(
        "inline-flex h-7 max-w-full items-center overflow-hidden rounded-full border px-2.5 text-xs font-medium whitespace-nowrap motion-safe:transition-colors",
        TONES[status],
        className,
      )}
    >
      {/* The rolling layer is decoration. The live region reads the plain label beside it. */}
      <span aria-hidden="true" className="relative inline-flex min-w-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={status} initial={enter} animate={{ opacity: 1, y: "0%" }} exit={leave} transition={swap} className="inline-flex min-w-0 items-center gap-1.5">
            <Glyph className={cn("shrink-0", status === "idle" ? "size-2 fill-current" : "size-3.5", status === "pending" && "motion-safe:animate-spin")} />
            <span className="truncate">{children}</span>
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="sr-only">{children}</span>
    </span>
  );
}
