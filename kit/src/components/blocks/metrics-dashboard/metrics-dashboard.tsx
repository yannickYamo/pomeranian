// From better-design (MIT), adapted for the Pomeranian kit. Changes: neutral sample data
// (a workspace's tasks); the selected figure shown by a fill, not a bar down its left edge;
// native radios instead of a radio-group dependency; the kit's switch; the dead "Download
// data" button removed; the chart in the one accent, since the theme defines no chart
// palette; and the states the source lacked: loading at final size, empty with one action,
// error at the place with a retry, and long labels.
import { useId, useState } from "react";

import { SegmentedControl } from "@/components/motion/segmented-control";

import { BlockFrame } from "../shared/block-frame";
import { formatDay, formatWhole, sampleDate } from "../shared/format";
import { MetricPicker, MetricTrend } from "./metric-panels";
import { LONG_PROJECT_SHARES, METRICS, PROJECT_SHARES, RANGES, readMetric, SOURCE_SHARES, splitTotal, type MetricId, type Range } from "./metrics";
import { BarList } from "./parts";
import { FiguresError, LoadingFigures, NoFigures } from "./states";
import { usePointCursor } from "./use-point-cursor";

/** What the dashboard shows: the figures, or the moment before or instead of them. */
export type DashboardState = "loaded" | "loading" | "empty" | "error" | "long";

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

  const metric = METRICS.find((item) => item.id === metricId) ?? METRICS[0]!;
  const figures = readMetric(metric, range);
  const cursor = usePointCursor(figures.current.length);
  const length = figures.current.length;
  const completed = readMetric(METRICS[0]!, range).now;
  const long = state === "long";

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

      {state === "loading" ? <LoadingFigures /> : null}
      {state === "error" ? <FiguresError onRetry={onRetry} /> : null}
      {state === "empty" ? (
        <NoFigures
          range={range}
          onWiden={() => {
            setRange("90");
            onRetry?.();
          }}
        />
      ) : null}

      {state === "loaded" || long ? (
        <>
          <MetricPicker range={range} metricId={metricId} onPick={setMetricId} long={long} />
          <MetricTrend metric={metric} figures={figures} range={range} compare={compare} onCompareChange={setCompare} cursor={cursor} />
          <div className="grid gap-x-8 gap-y-6 border-t border-border p-4 @2xl:grid-cols-2">
            <BarList title="Busiest projects" unit="Tasks completed" items={splitTotal(completed, long ? LONG_PROJECT_SHARES : PROJECT_SHARES)} format={formatWhole} />
            <BarList title="Where tasks came from" unit="Tasks completed" items={splitTotal(completed, SOURCE_SHARES)} format={formatWhole} />
          </div>
        </>
      ) : null}
    </BlockFrame>
  );
}
