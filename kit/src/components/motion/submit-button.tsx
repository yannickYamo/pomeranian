// From better-design (MIT), adapted for the Pomeranian kit: no blur (never in a tool), the
// swap on --dur-press, the kit's radius and 44 px on touch, and the press scale left to the
// tokens' global :active rule.
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useRef, useState } from "react";
import { CheckIcon, Loader2Icon, RotateCwIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { FADE, SWAP } from "@/lib/motion";

const STATUSES = ["idle", "pending", "success", "failure"] as const;

/** Where a submit button is in its cycle. */
export type SubmitStatus = (typeof STATUSES)[number];

/** Props for a submit button. Pass `status` to control it, or let it follow the promise `onSubmit` returns. */
export type SubmitButtonProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "onSubmit"> & {
  /** The resting label, such as "Save changes". */
  children: ReactNode;
  /** Runs on press. Return a promise: the button shows the spinner until it settles, then success or failure. */
  onSubmit: () => void | Promise<void>;
  status?: SubmitStatus;
  defaultStatus?: SubmitStatus;
  onStatusChange?: (status: SubmitStatus) => void;
  /** Shown beside the spinner. Defaults to the resting label, so the person still reads what is running. */
  pendingLabel?: ReactNode;
  successLabel?: string;
  /** Names the next step, because the button stays pressable after a failure. */
  failureLabel?: string;
  /** Read out when the action fails. The visible label alone would only say "Try again". */
  failureMessage?: string;
  /** How long the success label stays, in milliseconds. Zero keeps it. A failure stays until the next press. */
  resetAfter?: number;
};

type StatusOptions = Pick<SubmitButtonProps, "onSubmit" | "status" | "defaultStatus" | "onStatusChange" | "resetAfter">;

/** The cycle: pending while the promise runs, then success (back to idle after `resetAfter`) or failure. */
function useSubmitStatus({ onSubmit, status, defaultStatus = "idle", onStatusChange, resetAfter = 2000 }: StatusOptions) {
  const [ownStatus, setOwnStatus] = useState<SubmitStatus>(defaultStatus);
  const current = status ?? ownStatus;
  const running = useRef(false);
  const mounted = useRef(true);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const goTo = (next: SubmitStatus) => {
    if (!mounted.current) return;
    if (status === undefined) setOwnStatus(next);
    onStatusChange?.(next);
  };

  const submit = async () => {
    if (running.current || current === "pending") return;
    running.current = true;
    if (timer.current !== null) window.clearTimeout(timer.current);
    goTo("pending");
    try {
      await onSubmit();
      goTo("success");
      if (resetAfter > 0 && mounted.current) timer.current = window.setTimeout(() => goTo("idle"), resetAfter);
    } catch {
      goTo("failure");
    } finally {
      running.current = false;
    }
  };

  return { current, submit };
}

/** Every state sits in one grid cell, so the cell is as wide as the widest and the button never resizes. */
function SubmitFaces({ current, faces }: { current: SubmitStatus; faces: Record<SubmitStatus, ReactNode> }) {
  const reduceMotion = useReducedMotion();
  const hidden = reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 };
  return (
    <span className="grid">
      {STATUSES.map((key) => (
        <motion.span
          key={key}
          aria-hidden={key !== current}
          initial={false}
          animate={key === current ? { opacity: 1, y: 0 } : hidden}
          transition={reduceMotion ? FADE : SWAP}
          className="col-start-1 row-start-1 flex items-center justify-center gap-2 whitespace-nowrap"
        >
          {faces[key]}
        </motion.span>
      ))}
    </span>
  );
}

/**
 * A button for an action that takes time. The spinner, the check and the retry label all
 * appear inside it, and it keeps the width of its longest state, so nothing beside it moves.
 */
export function SubmitButton({
  children,
  onSubmit,
  status,
  defaultStatus = "idle",
  onStatusChange,
  pendingLabel,
  successLabel = "Saved",
  failureLabel = "Try again",
  failureMessage = "That did not work. Try again.",
  resetAfter = 2000,
  className,
  type = "button",
  onClick,
  ...buttonProps
}: SubmitButtonProps) {
  const { current, submit } = useSubmitStatus({ onSubmit, status, defaultStatus, onStatusChange, resetAfter });

  const faces = {
    idle: children,
    pending: (
      <>
        <Loader2Icon aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-spin" />
        {pendingLabel ?? children}
      </>
    ),
    success: (
      <>
        <CheckIcon aria-hidden="true" className="size-4 shrink-0" />
        {successLabel}
      </>
    ),
    failure: (
      <>
        <RotateCwIcon aria-hidden="true" className="size-4 shrink-0" />
        {failureLabel}
      </>
    ),
  } satisfies Record<SubmitStatus, ReactNode>;
  const announcement = { idle: "", pending: "", success: successLabel, failure: failureMessage }[current];

  return (
    <>
      <button
        {...buttonProps}
        type={type}
        data-status={current}
        // Not `disabled` while it runs: a disabled button drops keyboard focus.
        aria-disabled={current === "pending" || buttonProps["aria-disabled"]}
        aria-busy={current === "pending" || undefined}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void submit();
        }}
        className={cn(
          "inline-flex h-9 cursor-pointer touch-manipulation items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none pointer-coarse:h-11",
          "aria-disabled:cursor-progress",
          "focus-visible:ring-3 focus-visible:ring-ring/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      >
        <SubmitFaces current={current} faces={faces} />
      </button>
      {/* Outside the button, so the result is not also read as part of its name. */}
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </>
  );
}
