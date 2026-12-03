import { useId } from "react";

import { NumberTicker } from "@/components/motion/number-ticker";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { formatDay, formatOnePlace, formatWeekday, formatWhole, sampleDate } from "../shared/format";
import { METRICS, readMetric, type Metric, type MetricId, type MetricReading, type Range } from "./metrics";
import { Delta, Sparkline, TrendChart } from "./parts";
import { percentChange } from "./plot";
import type { PointCursor } from "./use-point-cursor";

/** The four figures as tiles; the one chosen is charted below. Native radios, shown as tiles. */
export function MetricPicker({ range, metricId, onPick, long }: { range: Range; metricId: MetricId; onPick: (id: MetricId) => void; long: boolean }) {
  const groupName = useId();
  return (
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
            <input type="radio" name={groupName} value={item.id} checked={checked} onChange={() => onPick(item.id)} className="sr-only" />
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
  );
}

interface MetricTrendProps {
  metric: Metric;
  figures: MetricReading;
  range: Range;
  compare: boolean;
  onCompareChange: (compare: boolean) => void;
  cursor: PointCursor;
}

/** The chosen figure by day, against the period before when asked, with a sentence that states the result. */
export function MetricTrend({ metric, figures, range, compare, onCompareChange, cursor }: MetricTrendProps) {
  const compareId = useId();
  const length = figures.current.length;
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
    <div className="flex min-w-0 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-medium">{metric.label} by day</h4>
        <Field orientation="horizontal" className="w-auto">
          <Switch id={compareId} checked={compare} onCheckedChange={onCompareChange} />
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
  );
}
