// From better-design (MIT), adapted for the Pomeranian kit. Changes: neutral sample data
// (a workspace's tasks); the selected figure shown by a fill, not a bar down its left edge;
// native radios instead of a radio-group dependency; the kit's switch; the dead "Download
// data" button removed; the chart in the one accent, since the theme defines no chart
// palette; and the states the source lacked: loading at final size, empty with one action,
// error at the place with a retry, and long labels.
import { useId, useState } from "react";

import { NumberTicker } from "@/components/motion/number-ticker";
import { SegmentedControl } from "@/components/motion/segmented-control";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { BlockFrame } from "../shared/block-frame";
import { formatDay, formatOnePlace, formatWeekday, formatWhole, ROLL_ONE_PLACE, ROLL_WHOLE, sampleDate } from "../shared/format";
import { BarList, Delta, Sparkline, TrendChart, type BarListItem } from "./parts";
import { makeSeries, mean, percentChange, sum } from "./plot";
import { usePointCursor } from "./use-point-cursor";

type Range = "7" | "30" | "90";
type MetricId = "completed" | "created" | "overdue" | "cycle";

/** What the dashboard shows: the figures, or the moment before or instead of them. */
export type DashboardState = "loaded" | "loading" | "empty" | "error" | "long";

interface Metric {
  id: MetricId;
  label: string;
  /** The last 180 days: the newest 90 are the period, the 90 before are the comparison. */
  days: number[];
  /** A total adds the days up. An average takes their mean. */
  kind: "total" | "average";
  lowerIsBetter: boolean;
  format: (value: number) => string;
  roll: Intl.NumberFormatOptions;
  unit?: string;
}

const RANGES: { value: Range; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const days = (value: number) => `${formatOnePlace(value)} days`;

const METRICS: Metric[] = [
  { id: "completed", label: "Tasks completed", days: makeSeries(11, 180, 40, 64, 14), kind: "total", lowerIsBetter: false, format: formatWhole, roll: ROLL_WHOLE },
  { id: "created", label: "Tasks created", days: makeSeries(23, 180, 52, 70, 16), kind: "total", lowerIsBetter: false, format: formatWhole, roll: ROLL_WHOLE },
  { id: "overdue", label: "Overdue tasks", days: makeSeries(37, 180, 9, 5, 4), kind: "total", lowerIsBetter: true, format: formatWhole, roll: ROLL_WHOLE },
  { id: "cycle", label: "Average cycle time", days: makeSeries(53, 180, 3.4, 2.6, 0.8), kind: "average", lowerIsBetter: true, format: days, roll: ROLL_ONE_PLACE, unit: "days" },
];

// Each list splits the completed total, so its rows always add up to the headline figure.
const PROJECT_SHARES: [string, number][] = [
  ["Website refresh", 0.3],
  ["Onboarding guide", 0.25],
  ["Quarterly plan", 0.2],
  ["Mobile app", 0.15],
  ["Help pages", 0.1],
];
const LONG_PROJECT_SHARES: [string, number][] = [
  ["A project whose name runs long enough to wrap onto a second line in a narrow list", 0.4],
  ["Averyverylongprojectnamewithnospacesthatcannotwrapatawordboundary", 0.35],
  ["Q", 0.25],
];
const SOURCE_SHARES: [string, number][] = [
  ["Board", 0.52],
  ["Email", 0.24],
  ["Chat", 0.13],
  ["Imported", 0.07],
  ["Forms", 0.04],
];

/** Splits a whole-number total by shares. The largest row takes the rounding remainder. */
function splitTotal(total: number, shares: [string, number][]): BarListItem[] {
  const whole = Math.round(total);
  const rows = shares.map(([label, share]) => ({ label, value: Math.round(whole * share) }));
  const first = rows[0];
  if (first) first.value += whole - rows.reduce((acc, row) => acc + row.value, 0);
  return rows;
}

function readMetric(metric: Metric, range: Range) {
  const length = Number(range);
  const current = metric.days.slice(-length);
  const previous = metric.days.slice(-length * 2, -length);
  const headline = metric.kind === "total" ? sum : mean;
  const now = headline(current);
  const before = headline(previous);
  return { current, previous, now, before, change: percentChange(before, now) };
}

/** A placeholder one line of `className` text tall: the space sets the line box, the bar sits on it. */
function SkeletonLine({ className, width }: { className: string; width: string }) {
  return (
    <span className={cn("flex items-center", className)}>
      {" "}
      <Skeleton className={cn("h-[0.7em]", width)} />
    </span>
  );
}

export interface MetricsDashboardProps {
  state?: DashboardState;
  /** Called by the error state's retry and the empty state's action. */
  onRetry?: () => void;
  className?: string;
}

/**
 * A dense analytics view: pick a range and one of four figures, read its trend against the
 * period before, then see where it came from. The summary sentence states the result in
 * words, so the chart is never the only source.
 */
export function MetricsDashboard({ state = "loaded", onRetry, className }: MetricsDashboardProps) {
  const [range, setRange] = useState<Range>("30");
  const [metricId, setMetricId] = useState<MetricId>("completed");
  const [compare, setCompare] = useState(true);
  const titleId = useId();
  const compareId = useId();
  const groupName = useId();

  const metric = METRICS.find((item) => item.id === metricId) ?? METRICS[0]!;
  const figures = readMetric(metric, range);
  const cursor = usePointCursor(figures.current.length);
  const length = figures.current.length;
  const completed = readMetric(METRICS[0]!, range).now;
  const long = state === "long";

  const busiest = figures.current.indexOf(Math.max(...figures.current));
  const summary = `${metric.label} peaked on ${formatWeekday(sampleDate(length - 1 - busiest))}, ${formatDay(sampleDate(length - 1 - busiest))}.`;

  const describePoint = (index: number) => {
    const value = figures.current[index] ?? 0;
    const earlier = figures.previous[index] ?? 0;
    const base = `${formatDay(sampleDate(length - 1 - index))}: ${metric.format(value)}`;
    return compare ? `${base}, against ${metric.format(earlier)} on the same day of the period before.` : `${base}.`;
  };

  const pointDetails = (index: number) => {
    const value = figures.current[index] ?? 0;
    const earlier = figures.previous[index] ?? 0;
    const day = sampleDate(length - 1 - index);
    const change = percentChange(earlier, value);
    return {
      title: `${formatWeekday(day)}, ${formatDay(day)}`,
      rows: compare
        ? [
            { label: metric.label, value: metric.format(value) },
            { label: `${range} days before`, value: metric.format(earlier), dashed: true },
          ]
        : [{ label: metric.label, value: metric.format(value) }],
      note: compare ? `${change >= 0 ? "Up" : "Down"} ${formatOnePlace(Math.abs(change))}% on that day` : undefined,
    };
  };

  return (
    <BlockFrame aria-labelledby={titleId} aria-busy={state === "loading" || undefined} className={className}>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h3 id={titleId} className="text-base font-medium">
            Workspace activity
          </h3>
          <p className="text-sm text-muted-foreground">
            {formatDay(sampleDate(length - 1))} to {formatDay(sampleDate(0))}
          </p>
        </div>
        <SegmentedControl aria-label="Date range" options={RANGES} value={range} onValueChange={setRange} />
      </header>

      {state === "loading" ? (
        // Final size: the tiles, the chart and the lists hold their place while figures load.
        // Each placeholder takes the line height of the text it stands for (the space carries it), so
        // nothing moves when the figures land.
        <div aria-label="Loading figures">
          <div className="grid grid-cols-2 gap-px border-b border-border bg-border">
            {METRICS.map((item) => (
              <div key={item.id} className="flex flex-col gap-1 bg-card px-4 py-4">
                <SkeletonLine className="text-sm" width="w-24" />
                <SkeletonLine className="text-2xl" width="w-16" />
                <SkeletonLine className="text-xs" width="w-10" />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-4 p-4">
            {/* The title and the switch wrap onto two lines in a narrow block, as the loaded row does. */}
            <div className="flex min-h-14 items-center @lg:min-h-6">
              <SkeletonLine className="text-sm" width="w-40" />
            </div>
            <div className="flex flex-col gap-3">
              <div className="min-h-10 @lg:min-h-5">
                <SkeletonLine className="text-sm" width="w-56 max-w-full" />
              </div>
              <Skeleton className="h-62 w-full" />
            </div>
          </div>
          <div className="grid gap-x-8 gap-y-6 border-t border-border p-4 @2xl:grid-cols-2">
            {[0, 1].map((list) => (
              <div key={list} className="flex flex-col">
                <SkeletonLine className="pb-2 text-sm" width="w-32" />
                <div className="flex flex-col gap-1">
                  {[0, 1, 2, 3, 4].map((row) => (
                    <Skeleton key={row} className="h-9 w-full" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {state === "error" ? (
        <div role="alert" className="flex min-h-80 flex-col items-start justify-center gap-3 p-4">
          <p className="text-sm font-medium">The figures could not be loaded.</p>
          <p className="text-sm text-muted-foreground">Nothing changed in the workspace. Check the connection and try again.</p>
          <Button variant="outline" onClick={onRetry} className="pointer-coarse:h-11">
            Try again
          </Button>
        </div>
      ) : null}

      {state === "empty" ? (
        <div className="flex min-h-80 flex-col items-start justify-center gap-3 p-4">
          <p className="text-sm font-medium">No tasks were completed in the last {range} days</p>
          <p className="text-sm text-muted-foreground">Figures show up here once tasks in this workspace are done.</p>
          <Button
            variant="outline"
            onClick={() => {
              setRange("90");
              onRetry?.();
            }}
            className="pointer-coarse:h-11"
          >
            Show the last 90 days
          </Button>
        </div>
      ) : null}

      {state === "loaded" || long ? (
        <>
          <fieldset className="grid grid-cols-2 gap-px border-b border-border bg-border">
            <legend className="sr-only">Figure to chart</legend>
            {METRICS.map((item) => {
              const reading = readMetric(item, range);
              const checked = item.id === metricId;
              return (
                <label
                  key={item.id}
                  className={cn(
                    "flex min-w-0 cursor-pointer items-end justify-between gap-3 px-4 py-4 motion-safe:transition-colors",
                    "has-focus-visible:relative has-focus-visible:z-10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-focus-visible:ring-inset",
                    checked ? "bg-muted" : "bg-card hover:bg-muted/50",
                  )}
                >
                  <input
                    type="radio"
                    name={groupName}
                    value={item.id}
                    checked={checked}
                    onChange={() => setMetricId(item.id)}
                    className="sr-only"
                  />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
                      {long && item.id === "completed" ? "Tasks completed across every project in the workspace, including archived ones" : item.label}
                    </span>
                    <span className="flex items-baseline gap-1 text-2xl font-medium tracking-tight">
                      <NumberTicker value={item.kind === "total" ? Math.round(reading.now) : reading.now} format={item.roll} />
                      {item.unit ? <span className="text-sm text-muted-foreground">{item.unit}</span> : null}
                    </span>
                    <Delta value={reading.change} lowerIsBetter={item.lowerIsBetter} />
                  </span>
                  <Sparkline values={reading.current} className={cn("hidden @md:block", checked && "text-primary")} />
                </label>
              );
            })}
          </fieldset>

          <div className="flex min-w-0 flex-col gap-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-sm font-medium">{metric.label} by day</h4>
              <Field orientation="horizontal" className="w-auto">
                <Switch id={compareId} checked={compare} onCheckedChange={setCompare} />
                <FieldLabel htmlFor={compareId} className="text-muted-foreground">
                  Compare with the {range} days before
                </FieldLabel>
              </Field>
            </div>
            <TrendChart
              label={`${metric.label}, last ${range} days`}
              values={figures.current}
              compare={compare ? figures.previous : null}
              axisLabels={[formatDay(sampleDate(length - 1)), formatDay(sampleDate(Math.floor((length - 1) / 2))), formatDay(sampleDate(0))]}
              formatAxis={metric.kind === "average" ? formatOnePlace : formatWhole}
              describePoint={describePoint}
              pointDetails={pointDetails}
              summary={summary}
              cursor={cursor}
            />
          </div>

          <div className="grid gap-x-8 gap-y-6 border-t border-border p-4 @2xl:grid-cols-2">
            <BarList title="Busiest projects" unit="Tasks completed" items={splitTotal(completed, long ? LONG_PROJECT_SHARES : PROJECT_SHARES)} format={formatWhole} />
            <BarList title="Where tasks came from" unit="Tasks completed" items={splitTotal(completed, SOURCE_SHARES)} format={formatWhole} />
          </div>
        </>
      ) : null}
    </BlockFrame>
  );
}
