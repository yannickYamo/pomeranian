import { formatOnePlace, formatWhole, ROLL_ONE_PLACE, ROLL_WHOLE } from "../shared/format";
import type { BarListItem } from "./parts";
import { makeSeries, mean, percentChange, sum } from "./plot";

export type Range = "7" | "30" | "90";
export type MetricId = "completed" | "created" | "overdue" | "cycle";

export interface Metric {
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

export const RANGES: { value: Range; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const days = (value: number) => `${formatOnePlace(value)} days`;

export const METRICS: Metric[] = [
  { id: "completed", label: "Tasks completed", days: makeSeries(11, 180, 40, 64, 14), kind: "total", lowerIsBetter: false, format: formatWhole, roll: ROLL_WHOLE },
  { id: "created", label: "Tasks created", days: makeSeries(23, 180, 52, 70, 16), kind: "total", lowerIsBetter: false, format: formatWhole, roll: ROLL_WHOLE },
  { id: "overdue", label: "Overdue tasks", days: makeSeries(37, 180, 9, 5, 4), kind: "total", lowerIsBetter: true, format: formatWhole, roll: ROLL_WHOLE },
  { id: "cycle", label: "Average cycle time", days: makeSeries(53, 180, 3.4, 2.6, 0.8), kind: "average", lowerIsBetter: true, format: days, roll: ROLL_ONE_PLACE, unit: "days" },
];

// Each list splits the completed total, so its rows always add up to the headline figure.
export const PROJECT_SHARES: [string, number][] = [
  ["Website refresh", 0.3],
  ["Onboarding guide", 0.25],
  ["Quarterly plan", 0.2],
  ["Mobile app", 0.15],
  ["Help pages", 0.1],
];
export const LONG_PROJECT_SHARES: [string, number][] = [
  ["A project whose name runs long enough to wrap onto a second line in a narrow list", 0.4],
  ["Averyverylongprojectnamewithnospacesthatcannotwrapatawordboundary", 0.35],
  ["Q", 0.25],
];
export const SOURCE_SHARES: [string, number][] = [
  ["Board", 0.52],
  ["Email", 0.24],
  ["Chat", 0.13],
  ["Imported", 0.07],
  ["Forms", 0.04],
];

/** Splits a whole-number total by shares. The largest row takes the rounding remainder. */
export function splitTotal(total: number, shares: [string, number][]): BarListItem[] {
  const whole = Math.round(total);
  const rows = shares.map(([label, share]) => ({ label, value: Math.round(whole * share) }));
  const first = rows[0];
  if (first) first.value += whole - rows.reduce((acc, row) => acc + row.value, 0);
  return rows;
}

export function readMetric(metric: Metric, range: Range) {
  const length = Number(range);
  const current = metric.days.slice(-length);
  const previous = metric.days.slice(-length * 2, -length);
  const headline = metric.kind === "total" ? sum : mean;
  const now = headline(current);
  const before = headline(previous);
  return { current, previous, now, before, change: percentChange(before, now) };
}

export type MetricReading = ReturnType<typeof readMetric>;
