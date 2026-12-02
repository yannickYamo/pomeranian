// From better-design (MIT), adapted for the Pomeranian kit: the roll takes the kit's
// value-moment timing (400 ms, --ease-out) instead of 600 ms, and the nine other digits of
// a column are hidden at rest rather than only clipped.
import { motion, useReducedMotion, type Transition } from "motion/react";
import { type ComponentPropsWithoutRef, useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import { INSTANT, ROLL } from "@/lib/motion";

/** Props for a read-only number whose digits roll when it changes. */
export type NumberTickerProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  value: number;
  /** A BCP 47 locale such as "en-GB". It defaults to "en-US", so the server and the browser render the same text. */
  locale?: string;
  /** Formats the number, for example `{ style: "percent" }`. Pass a module constant: it is memoised on identity. */
  format?: Intl.NumberFormatOptions;
};

function DigitColumn({ digit, digits, transition }: { digit: number; digits: string[]; transition: Transition }) {
  // The other nine digits show only while the column rolls; at rest they are hidden, not just clipped.
  const [rolling, setRolling] = useState(false);
  return (
    <span className="relative inline-block overflow-hidden">
      {/* The invisible zero sizes the window, so the column needs no measured height. */}
      <span className="invisible">{digits[0]}</span>
      <motion.span
        initial={false}
        animate={{ y: `${-digit * 10}%` }}
        transition={transition}
        onAnimationStart={() => setRolling(true)}
        onAnimationComplete={() => setRolling(false)}
        className="absolute inset-x-0 top-0 flex flex-col items-center"
      >
        {digits.map((glyph, index) => (
          <span key={glyph} className={rolling || index === digit ? undefined : "invisible"}>
            {glyph}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/**
 * A figure whose digits roll to the new value when it changes. The first value shows at
 * once: no count-up on entrance, because the number is already known.
 */
export function NumberTicker({ value, locale = "en-US", format, className, ...spanProps }: NumberTickerProps) {
  const reduceMotion = useReducedMotion();
  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [locale, format]);
  const text = formatter.format(value);
  // A locale may write digits in another script; the columns roll through that script's ten digits.
  const digits = useMemo(() => {
    const plain = new Intl.NumberFormat(locale, { numberingSystem: formatter.resolvedOptions().numberingSystem, useGrouping: false });
    return Array.from({ length: 10 }, (_, digit) => plain.format(digit));
  }, [formatter, locale]);
  // Each glyph is keyed by its place from the right, so a digit keeps its column and a growing number adds columns on the left.
  const glyphs = [...text].map((char, index, all) => ({ char, place: all.length - 1 - index }));
  const transition = reduceMotion ? INSTANT : ROLL;

  return (
    <span {...spanProps} className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {glyphs.map(({ char, place }) =>
          digits.includes(char) ? (
            <DigitColumn key={place} digit={digits.indexOf(char)} digits={digits} transition={transition} />
          ) : (
            <span key={place} className="whitespace-pre">
              {char}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
