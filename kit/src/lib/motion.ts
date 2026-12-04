import type { Transition } from "motion/react";

// The motion values of skills/pomeranian/assets/tokens.css, for Motion's JS transitions.
// CSS reads the tokens directly; Motion needs numbers, so they are restated here once.
// Springs are the tokens' "damping-ratio stiffness" pairs: damping = 2 * ratio * sqrt(stiffness).

/** --ease-out: arriving, leaving, a press. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** --dur-press (160 ms): a label or icon swapping inside a control. */
export const SWAP: Transition = { duration: 0.16, ease: EASE_OUT };
/** --dur-base (200 ms): a small region opening, a card changing face. */
export const BASE: Transition = { duration: 0.2, ease: EASE_OUT };
/** A value rolling to its new figure: the value moment, inside the 450 ms a tool allows. */
export const ROLL: Transition = { duration: 0.4, ease: EASE_OUT };
/** Reduced motion keeps a fade of 150 ms or under, and nothing else. */
export const FADE: Transition = { duration: 0.15 };
export const INSTANT: Transition = { duration: 0 };

/** --spring-fast (0.9 1400): small things such as a thumb or a badge. Settles in about 120 ms. */
export const SPRING_FAST: Transition = { type: "spring", stiffness: 1400, damping: 67, mass: 1 };
/** --spring-default (0.9 700): a card resizing, a bar rising, a line morphing. Settles in about 170 ms. */
export const SPRING_DEFAULT: Transition = { type: "spring", stiffness: 700, damping: 48, mass: 1 };

/** --enter-scale: what enters starts near full size, never from nothing. */
export const ENTER_SCALE = 0.95;
