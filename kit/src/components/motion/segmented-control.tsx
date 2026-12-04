// From better-design (MIT), adapted for the Pomeranian kit: the thumb on --spring-fast, the
// kit's radius, 44 px on touch (by pointer, not by width), a hairline instead of a shadow on
// the thumb, and the label's own press scale dropped (the tokens' :active rule answers it).
import { motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { INSTANT, SPRING_FAST } from "@/lib/motion";

/** One choice in a segmented control. */
export interface SegmentedControlOption<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

/** Props for a segmented control. Pass `value` to control it, or `defaultValue` to let it hold its own state. */
export interface SegmentedControlProps<T extends string> {
  options: SegmentedControlOption<T>[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  /** Names the group for screen readers, for example "Date range". */
  "aria-label": string;
  /** Points at a line that says why an option is unavailable. */
  "aria-describedby"?: string;
  id?: string;
  className?: string;
}

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as const;
const isStepKey = (key: string): key is keyof typeof STEP => key in STEP;

/** The enabled option a key moves to, or null for a key the group does not handle. */
function indexForKey(key: string, current: number, count: number): number | null {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (!isStepKey(key)) return null;
  if (current === -1) return STEP[key] > 0 ? 0 : count - 1;
  return (current + STEP[key] + count) % count;
}

/**
 * One of a few options, with a thumb that slides to the choice. It is a radio group: Tab
 * reaches the checked option, arrow keys move and select.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  defaultValue,
  onValueChange,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  id,
  className,
}: SegmentedControlProps<T>) {
  const [ownValue, setOwnValue] = useState<T | undefined>(defaultValue ?? options.find((option) => !option.disabled)?.value);
  const selected = value ?? ownValue;
  // Tab must always reach the group: if the chosen option is disabled, the first enabled one holds the tab stop.
  const enabled = options.filter((option) => !option.disabled);
  const tabStop = enabled.some((option) => option.value === selected) ? selected : enabled[0]?.value;
  const reduceMotion = useReducedMotion();
  // Each instance needs its own layout id, or two controls would pass one thumb between them.
  const layoutId = useId();
  const buttons = useRef(new Map<T, HTMLButtonElement>());

  const select = (next: T) => {
    if (value === undefined) setOwnValue(next);
    onValueChange?.(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = enabled.findIndex((option) => option.value === selected);
    const index = indexForKey(event.key, current, enabled.length);
    if (index === null) return;

    event.preventDefault();
    const next = enabled[index];
    if (!next) return;
    buttons.current.get(next.value)?.focus();
    select(next.value);
  };

  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      onKeyDown={handleKeyDown}
      className={cn("inline-flex max-w-full rounded-lg bg-muted p-1", className)}
    >
      {options.map((option) => {
        const checked = option.value === selected;
        return (
          <button
            key={option.value}
            ref={(node) => {
              if (node) buttons.current.set(option.value, node);
              else buttons.current.delete(option.value);
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={option.value === tabStop ? 0 : -1}
            disabled={option.disabled}
            onClick={() => select(option.value)}
            className={cn(
              "relative min-h-8 min-w-0 cursor-pointer touch-manipulation rounded-md px-3 text-sm font-medium outline-none motion-safe:transition-colors pointer-coarse:min-h-11",
              "focus-visible:ring-3 focus-visible:ring-ring/50",
              "disabled:cursor-not-allowed disabled:opacity-50",
              checked ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {checked ? (
              <motion.span
                layoutId={layoutId}
                aria-hidden="true"
                transition={reduceMotion ? INSTANT : SPRING_FAST}
                className="absolute inset-0 rounded-md bg-background ring-1 ring-border"
              />
            ) : null}
            <span className="relative block truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
