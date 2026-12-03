// From better-design (MIT), adapted for the Pomeranian kit: the hold is 1200 ms instead of
// 1600, the drain uses --spring-default, the kit's radius and 44 px on touch, and under
// reduced motion the fill shows progress by opacity instead of growing across.
// Use it only for what cannot be undone; anything reversible takes UndoButton instead.
import {
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { animate, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { SPRING_DEFAULT } from "@/lib/motion";

/** Whether the person confirmed by pointer or by keyboard, so the caller can answer in kind. */
export type ConfirmationInput = "keyboard" | "pointer";

/** Where the button is in its hold cycle. */
export type HoldStatus = "idle" | "holding" | "confirmed";

export type HoldToConfirmButtonProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "onClick"> & {
  children?: ReactNode;
  confirmedContent?: ReactNode;
  /** How long the press must be held, in milliseconds. */
  duration?: number;
  onConfirm: (input: ConfirmationInput) => void;
  /** How long the confirmed face stays before the button resets. Zero keeps it. */
  resetAfter?: number;
};

/** Paints the fill straight onto its element; `drain` springs it back instead of setting it. */
function paintFill(fill: HTMLSpanElement | null, drainRef: RefObject<AnimationPlaybackControls | null>, progress: number, reduceMotion: boolean, drain = false) {
  if (!fill) return;
  drainRef.current?.stop();
  drainRef.current = null;
  if (reduceMotion) {
    // Progress by strength of colour: nothing grows or moves.
    fill.style.transform = "scaleX(1)";
    fill.style.opacity = String(progress);
    return;
  }
  fill.style.opacity = "1";
  if (drain) {
    drainRef.current = animate(fill, { scaleX: progress }, SPRING_DEFAULT);
    return;
  }
  fill.style.transform = `scaleX(${progress})`;
}

/** One pending animation frame at a time, cancelled on demand and on unmount. */
function useAnimationFrame() {
  const frameRef = useRef<number | null>(null);
  const cancel = useCallback(() => {
    if (frameRef.current === null) return;
    window.cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);
  const request = useCallback((callback: FrameRequestCallback) => {
    frameRef.current = window.requestAnimationFrame(callback);
  }, []);
  useEffect(() => cancel, [cancel]);
  return { cancel, request };
}

interface HoldOptions {
  disabled?: boolean;
  duration: number;
  onConfirm: (input: ConfirmationInput) => void;
  resetAfter: number;
}

/** The hold cycle: the fill grows over `duration`, confirms when full, and drains when let go early. */
function useHoldProgress({ disabled, duration, onConfirm, resetAfter }: HoldOptions) {
  const [status, setStatus] = useState<HoldStatus>("idle");
  // The fill is painted straight onto its element each frame; a state update per frame would re-render sixty times a second.
  const fillRef = useRef<HTMLSpanElement>(null);
  const drainRef = useRef<AnimationPlaybackControls | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const activeInputRef = useRef<ConfirmationInput | null>(null);
  const activeKeyRef = useRef<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const onConfirmRef = useRef(onConfirm);
  const startedAtRef = useRef(0);
  const confirmedRef = useRef(false);
  const reduceMotion = useReducedMotion() ?? false;

  const paint = useCallback((progress: number, drain = false) => paintFill(fillRef.current, drainRef, progress, reduceMotion, drain), [reduceMotion]);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  const { cancel: clearAnimationFrame, request: requestFrame } = useAnimationFrame();

  const reset = useCallback(() => {
    clearAnimationFrame();
    confirmedRef.current = false;
    activePointerRef.current = null;
    activeInputRef.current = null;
    activeKeyRef.current = null;
    paint(0, true);
    setStatus("idle");
  }, [clearAnimationFrame, paint]);

  const complete = useCallback(() => {
    if (confirmedRef.current) return;
    confirmedRef.current = true;
    const input = activeInputRef.current ?? "pointer";
    activeInputRef.current = null;
    clearAnimationFrame();
    paint(1);
    setStatus("confirmed");
    onConfirmRef.current(input);
    if (resetAfter > 0) resetTimerRef.current = window.setTimeout(reset, resetAfter);
  }, [clearAnimationFrame, paint, reset, resetAfter]);

  const updateProgress = useCallback(() => {
    const progress = Math.min(1, (performance.now() - startedAtRef.current) / Math.max(1, duration));
    paint(progress);
    if (progress >= 1) {
      complete();
      return;
    }
    requestFrame(updateProgress);
  }, [complete, duration, paint, requestFrame]);

  const begin = useCallback(
    (input: ConfirmationInput) => {
      if (disabled || status !== "idle" || activeInputRef.current !== null) return false;
      activeInputRef.current = input;
      confirmedRef.current = false;
      startedAtRef.current = performance.now();
      paint(0);
      setStatus("holding");
      requestFrame(updateProgress);
      return true;
    },
    [disabled, paint, requestFrame, status, updateProgress],
  );

  const cancel = useCallback(() => {
    if (confirmedRef.current) return;
    reset();
  }, [reset]);

  // Disabling the button mid-hold cancels the hold.
  const [wasDisabled, setWasDisabled] = useState(disabled);
  if (disabled !== wasDisabled) {
    setWasDisabled(disabled);
    if (disabled && status === "holding") setStatus("idle");
  }

  useEffect(() => {
    if (status === "idle" && activeInputRef.current !== null) cancel();
  }, [cancel, status]);

  useEffect(
    () => () => {
      drainRef.current?.stop();
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    },
    [],
  );

  return { status, fillRef, activePointerRef, activeInputRef, activeKeyRef, begin, cancel };
}

/** The pointer and the keys that open and end a hold. */
function useHoldInput({ activePointerRef, activeInputRef, activeKeyRef, begin, cancel }: ReturnType<typeof useHoldProgress>) {
  const pointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || activePointerRef.current !== null) return;
    if (!begin("pointer")) return;
    activePointerRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // Only the pointer that opened the hold can end it.
  const pointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    activePointerRef.current = null;
    cancel();
  };

  const keyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.repeat || (event.key !== " " && event.key !== "Enter")) return;
    event.preventDefault();
    // Remember which key opened the hold: releasing the other key must not cancel it.
    if (begin("keyboard")) activeKeyRef.current = event.key;
  };

  const keyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (activeInputRef.current !== "keyboard" || event.key !== activeKeyRef.current) return;
    event.preventDefault();
    activeKeyRef.current = null;
    cancel();
  };

  return { pointerDown, pointerEnd, keyDown, keyUp };
}

/** Runs the caller's handler first; ours runs only if it did not prevent the default. */
function after<E extends { defaultPrevented: boolean }>(theirs: ((event: E) => void) | undefined, ours: (event: E) => void) {
  return (event: E) => {
    theirs?.(event);
    if (!event.defaultPrevented) ours(event);
  };
}

/**
 * A sustained press before an action that cannot be undone, so a stray click cannot set it
 * off. Space or Enter held does the same from the keyboard. Releasing early drains the fill.
 */
export function HoldToConfirmButton({
  children = "Hold to confirm",
  className,
  confirmedContent,
  disabled,
  duration = 1200,
  onConfirm,
  resetAfter = 1800,
  ...buttonProps
}: HoldToConfirmButtonProps) {
  const hold = useHoldProgress({ disabled, duration, onConfirm, resetAfter });
  const input = useHoldInput(hold);
  const { status, cancel } = hold;

  return (
    <button
      {...buttonProps}
      type={buttonProps.type ?? "button"}
      className={cn(
        "relative isolate h-9 min-w-44 cursor-pointer touch-manipulation overflow-hidden rounded-lg border border-destructive/45 bg-destructive/10 px-4 text-sm font-medium text-destructive outline-none select-none pointer-coarse:h-11",
        "focus-visible:ring-3 focus-visible:ring-destructive/30 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      data-status={status}
      disabled={disabled}
      onBlur={after(buttonProps.onBlur, () => cancel())}
      onKeyDown={after(buttonProps.onKeyDown, input.keyDown)}
      onKeyUp={after(buttonProps.onKeyUp, input.keyUp)}
      onLostPointerCapture={after(buttonProps.onLostPointerCapture, input.pointerEnd)}
      onPointerCancel={after(buttonProps.onPointerCancel, input.pointerEnd)}
      onPointerDown={after(buttonProps.onPointerDown, input.pointerDown)}
      // A long press on a phone would open the system menu and end the hold early.
      onContextMenu={(event) => {
        event.preventDefault();
        buttonProps.onContextMenu?.(event);
      }}
      onPointerUp={after(buttonProps.onPointerUp, input.pointerEnd)}
    >
      <span
        ref={hold.fillRef}
        aria-hidden="true"
        // Never a Tailwind scale class here: it sets the CSS `scale` property, which multiplies the painted transform.
        style={{ transform: "scaleX(0)" }}
        className="absolute inset-0 -z-10 origin-left bg-destructive/20"
      />
      <span className="flex items-center justify-center gap-2">
        {status === "confirmed"
          ? (confirmedContent ?? (
              <>
                <CheckIcon aria-hidden="true" className="size-4" />
                Confirmed
              </>
            ))
          : children}
      </span>
    </button>
  );
}
