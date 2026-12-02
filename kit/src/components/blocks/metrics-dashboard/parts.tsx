// From better-design (MIT): the dashboard's small parts, adapted for the Pomeranian kit.
// Changes: the bar list grows by transform on --dur-slow (it animated width with
// `transition: all`); the point card has no backdrop blur and takes the token shadow; the
// delta and the series draw in theme inks; the chart line in the one accent.
import { motion, useReducedMotion } from "motion/react";
import { useId, type CSSProperties } from "react";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";

import { NumberTicker } from "@/components/motion/number-ticker";
import { cn } from "@/lib/utils";
import { INSTANT, SPRING_DEFAULT } from "@/lib/motion";

import { formatPercent } from "../shared/format";
import { areaPath, axisTicks, linePath, paddedExtent, toX, toY } from "./plot";
import type { PointCursor } from "./use-point-cursor";

type VarStyle = CSSProperties & { [name: `--${string}`]: string | number };

export interface BarListItem {
  label: string;
  value: number;
}

/** A ranked list where each row's bar shows its size against the largest row. */
export function BarList({ title, unit, items, format }: { title: string; unit: string; items: BarListItem[]; format: (value: number) => string }) {
  const titleId = useId();
  const largest = Math.max(...items.map((item) => item.value), 1);
  return (
    <div className="flex w-full min-w-0 flex-col text-sm">
      <p id={titleId} className="pb-2 font-medium">
        {title}
      </p>
      <ol aria-labelledby={titleId} className="flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-4">
            <span className="relative flex min-h-9 min-w-0 flex-1 items-center px-3 py-1">
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-left rounded-md bg-muted motion-safe:transition-transform motion-safe:duration-(--dur-slow)"
                style={{ transform: `scaleX(${item.value / largest})` }}
              />
              <span className="relative block [overflow-wrap:anywhere]">{item.label}</span>
            </span>
            <span className="shrink-0 text-right whitespace-nowrap text-muted-foreground tabular-nums">
              <span className="sr-only">{unit}: </span>
              {format(item.value)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A percent change with an arrow. The arrow and the spoken word carry the direction; colour says only whether it is good. */
export function Delta({ value, lowerIsBetter = false }: { value: number; lowerIsBetter?: boolean }) {
  const flat = Math.abs(value) < 0.05;
  const up = value > 0;
  const good = flat ? null : up !== lowerIsBetter;
  const Arrow = up ? ArrowUpIcon : ArrowDownIcon;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium tabular-nums", good === null ? "text-muted-foreground" : good ? "text-success" : "text-destructive")}>
      {flat ? null : <Arrow aria-hidden="true" className="size-3" />}
      <span className="sr-only">{flat ? "No change" : up ? "Up" : "Down"}</span>
      {formatPercent(value)}
    </span>
  );
}

/** A small trend line with no axis. Decorative: the figure beside it carries the number. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("h-8 w-20 shrink-0 overflow-visible text-muted-foreground", className)}>
      <path d={linePath(values, paddedExtent([values], 0.15), 30)} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** A formatted figure whose digits roll; signs, separators and units stay still. */
function RollingText({ text, className }: { text: string; className?: string }) {
  const glyphs = [...text];
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {glyphs.map((glyph, index) => {
          const place = glyphs.length - 1 - index;
          return glyph >= "0" && glyph <= "9" ? (
            <NumberTicker key={place} value={Number(glyph)} />
          ) : (
            <span key={place} className="whitespace-pre">
              {glyph}
            </span>
          );
        })}
      </span>
    </span>
  );
}

export interface PointTipRow {
  label: string;
  value: string;
  /** Draws the marker as a dashed line, for an earlier period. */
  dashed?: boolean;
}

interface PointTipProps {
  x: number;
  y: number;
  title: string;
  rows: PointTipRow[];
  note?: string;
}

/** A small card beside an inspected point, on the side with more room. Decorative: the plot's live readout says the same. */
function PointTip({ x, y, title, rows, note }: PointTipProps) {
  const onLeft = x > 55;
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute top-(--y) z-10", onLeft ? "right-(--side)" : "left-(--side)")}
      style={
        {
          // The card hangs one rem from the point, but never past the plot's edge: 14rem is its widest.
          "--side": `min(calc(${onLeft ? 100 - x : x}% + 1rem), calc(100% - 14rem))`,
          "--y": `${Math.min(78, Math.max(22, y))}%`,
        } as VarStyle
      }
    >
      <div className="flex w-max max-w-56 -translate-y-1/2 flex-col gap-1.5 rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-(--shadow-float)">
        <span className="text-xs text-muted-foreground">{title}</span>
        {rows.map((row) => (
          <span key={row.label} className="flex items-center justify-between gap-6 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className={cn("w-3", row.dashed ? "border-t border-dashed border-current" : "h-0.5 rounded-full bg-primary")} />
              {row.label}
            </span>
            <RollingText text={row.value} className="font-medium text-foreground" />
          </span>
        ))}
        {note ? <span className="border-t border-border pt-1.5 text-xs text-muted-foreground">{note}</span> : null}
      </div>
    </div>
  );
}

export interface TrendChartProps {
  /** Names the chart for screen readers, such as "Tasks completed, last 30 days". */
  label: string;
  values: number[];
  /** The earlier period, drawn as a dashed line. Null hides it. */
  compare: number[] | null;
  axisLabels: [string, string, string];
  formatAxis: (value: number) => string;
  /** The sentence for the inspected point, read to screen readers. */
  describePoint: (index: number) => string;
  pointDetails: (index: number) => Omit<PointTipProps, "x" | "y">;
  /** The sentence shown when no point is inspected. */
  summary: string;
  cursor: PointCursor;
}

/**
 * One line over time with an optional earlier period behind it. The plot is one tab stop:
 * arrows inspect a point, Home and End jump, Escape clears. A tap inspects the point under it.
 */
export function TrendChart({ label, values, compare, axisLabels, formatAxis, describePoint, pointDetails, summary, cursor }: TrendChartProps) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? INSTANT : SPRING_DEFAULT;
  const extent = paddedExtent(compare ? [values, compare] : [values]);
  const ticks = axisTicks(extent).reverse();
  const { index } = cursor;
  const pointValue = index === null ? undefined : values[index];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="min-h-5 text-sm text-muted-foreground">{summary}</p>
      <p aria-live="polite" className="sr-only">
        {index === null ? "" : describePoint(index)}
      </p>
      <div className="flex min-h-0 flex-1 gap-3">
        <div aria-hidden="true" className="mb-6 flex w-9 shrink-0 flex-col justify-between text-right text-xs text-muted-foreground tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="-my-2 leading-4">
              {formatAxis(tick)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div
            {...cursor.plotProps}
            role="application"
            aria-roledescription="chart"
            aria-label={`${label}. Use the arrow keys to read each point.`}
            className="relative min-h-56 flex-1 cursor-crosshair touch-pan-y rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
              {ticks.map((tick) => (
                <span key={tick} className="h-px w-full bg-border" />
              ))}
            </div>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              <motion.path initial={false} animate={{ d: areaPath(values, extent) }} transition={transition} className="fill-primary/10" />
              {compare ? (
                <motion.path
                  initial={{ opacity: 0, d: linePath(compare, extent) }}
                  animate={{ opacity: 1, d: linePath(compare, extent) }}
                  transition={transition}
                  fill="none"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  vectorEffect="non-scaling-stroke"
                  className="stroke-muted-foreground"
                />
              ) : null}
              <motion.path
                initial={false}
                animate={{ d: linePath(values, extent) }}
                transition={transition}
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-primary"
              />
            </svg>
            {index !== null && pointValue !== undefined ? (
              <>
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-(--x)" style={{ "--x": `${toX(index, values.length)}%` } as VarStyle}>
                  <span className="absolute inset-y-0 -left-px w-px bg-foreground/30" />
                  <span className="absolute top-(--y) -left-2 size-4 -translate-y-1/2 rounded-full border-2 border-primary bg-card" style={{ "--y": `${toY(pointValue, extent)}%` } as VarStyle} />
                </div>
                <PointTip x={toX(index, values.length)} y={toY(pointValue, extent)} {...pointDetails(index)} />
              </>
            ) : null}
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-muted-foreground">
            {axisLabels.map((text, position) => (
              <span key={`${text}-${position}`}>{text}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
