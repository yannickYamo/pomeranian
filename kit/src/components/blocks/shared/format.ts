// From better-design (MIT): number and date formatting shared by the blocks.
const WHOLE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const ONE_PLACE = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** A whole number with thousands separators. */
export const formatWhole = (value: number) => WHOLE.format(Math.round(value));
/** A number with one decimal place. */
export const formatOnePlace = (value: number) => ONE_PLACE.format(value);
/** A percent with one decimal place and no sign. */
export const formatPercent = (value: number) => `${ONE_PLACE.format(Math.abs(value))}%`;
/** Seconds of a run, such as "4.2 s". */
export const formatSeconds = (ms: number) => `${ONE_PLACE.format(ms / 1000)} s`;

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const WEEKDAY = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });

/** The sample data ends on this day, so every render shows the same dates. */
const SAMPLE_END = Date.UTC(2026, 9, 31);
/** The date `daysBeforeEnd` days before the last sample day. */
export const sampleDate = (daysBeforeEnd: number) => new Date(SAMPLE_END - daysBeforeEnd * 86_400_000);
/** A short date, such as Oct 31. */
export const formatDay = (date: Date) => DAY.format(date);
/** A weekday name, such as Tuesday. */
export const formatWeekday = (date: Date) => WEEKDAY.format(date);

/** Roll formats for NumberTicker: module constants, because the ticker memoises on them. */
export const ROLL_WHOLE: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };
export const ROLL_ONE_PLACE: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

/** What a table cell holds: text, a plain number, money or a date. */
export type CellKind = "text" | "number" | "currency" | "date";
export type CellValue = string | number | Date | null | undefined;

export interface CellFormat {
  kind?: CellKind;
  /** The ISO code of a `currency` cell, such as EUR. Left out, the cell reads as a plain number. */
  currency?: string;
  /** The zone a `date` cell is shown in; the reader's own when left out. */
  timeZone?: string;
}

/** The language the page declares, else the browser's own. */
export const pageLocale = () => (typeof document === "undefined" ? undefined : document.documentElement.lang || undefined);

type Formatter = Intl.NumberFormat | Intl.DateTimeFormat | Intl.Collator | Intl.PluralRules;
const FORMATTERS = new Map<string, Formatter>();

function formatter<T extends Formatter>(key: string, make: () => T): T {
  if (!FORMATTERS.has(key)) FORMATTERS.set(key, make());
  return FORMATTERS.get(key) as T;
}

/** No value to show: nothing given, an empty text, a number that is not one, a date that is not one. */
const missing = (value: CellValue) =>
  value === null || value === undefined || value === "" || (typeof value === "number" && Number.isNaN(value)) || (value instanceof Date && Number.isNaN(value.getTime()));

/**
 * A cell as the reader's locale writes it: separators, currency and date order come from
 * `Intl`, never by hand. A missing value is an en dash. A number in a text column (an id, a
 * year) is written without grouping.
 */
export function formatCell(value: CellValue, { kind = "text", currency, timeZone }: CellFormat = {}, locale = pageLocale()): string {
  if (missing(value)) return "–";
  if (value instanceof Date)
    return formatter(`date|${locale}|${timeZone}`, () => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone })).format(value);
  if (typeof value !== "number") return String(value);
  if (kind === "currency" && currency)
    return formatter(`currency|${locale}|${currency}`, () => new Intl.NumberFormat(locale, { style: "currency", currency })).format(value);
  const grouped = kind !== "text";
  return formatter(`number|${locale}|${grouped}`, () => new Intl.NumberFormat(locale, { useGrouping: grouped })).format(value);
}

/**
 * Orders two cells: numbers and dates by value and before text, text as the locale sorts it
 * with "10" after "9". A missing value comes last whichever way the column is sorted.
 */
export function compareCells(a: CellValue, b: CellValue, locale = pageLocale(), descending = false): number {
  if (missing(a) || missing(b)) return Number(missing(a)) - Number(missing(b));
  const way = descending ? -1 : 1;
  const textA = typeof a === "string";
  const textB = typeof b === "string";
  if (textA !== textB) return textA ? 1 : -1;
  if (!textA) return way * (Number(a) - Number(b));
  const collator = formatter(`collator|${locale}`, () => new Intl.Collator(locale, { numeric: true, sensitivity: "base" }));
  return way * collator.compare(a as string, b as string);
}

/** The word for a count as the locale counts: `one` where its rules say one, else `many`. */
export function pluralOf(count: number, one: string, many: string, locale = pageLocale()): string {
  return formatter(`plural|${locale}`, () => new Intl.PluralRules(locale)).select(count) === "one" ? one : many;
}
