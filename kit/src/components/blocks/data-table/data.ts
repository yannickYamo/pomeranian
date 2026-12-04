// The shape of a data table, its words, and its sample: a workspace's invoices. Ours, with neutral content.
import { sampleDate, type CellFormat, type CellValue } from "../shared/format";

export type Cell = CellValue;

/** One row. `id` is unique; every other key is a column's. */
export interface DataRow {
  id: string;
  [key: string]: Cell;
}

export interface DataColumn extends CellFormat {
  key: string;
  label: string;
  /** A CSS width on a wide table, such as "18%"; the rest share what is left. */
  width?: string;
  /** Left out of the filter, as a date or an amount usually is. */
  unsearchable?: boolean;
}

/** What the rows are, for the count and the messages: "48 invoices", "No invoices yet". */
export interface Noun {
  one: string;
  many: string;
}

export interface Sort {
  key: string;
  descending: boolean;
}

/**
 * Every word the table says, so it can be written in another language. Counts arrive
 * already written for the locale ("1,204"), and `rows` already counted ("48 invoices").
 */
export interface DataTableLabels {
  filter: (many: string) => string;
  loading: (many: string) => string;
  matches: (matches: string, rows: string) => string;
  selected: (count: string) => string;
  archived: (count: string) => string;
  archive: string;
  archivedSaid: (rows: string) => string;
  restored: string;
  range: (from: string, to: string, total: string) => string;
  previous: string;
  next: string;
  selectPage: (rows: string) => string;
  selectRow: (name: string) => string;
  sorted: (column: string, descending: boolean) => string;
  showAll: (text: string) => string;
  noRows: (many: string) => string;
  noMatch: (one: string, query: string) => string;
  /** Under "no match": which columns the filter reads, when it leaves some out. */
  noMatchHint?: string;
  clearFilter: string;
  loadError: (many: string) => string;
  /** What was kept when a load fails: the filter and sort, and the rows already shown if there are any. */
  loadErrorKept: (rowsShown: boolean) => string;
  tryAgain: string;
}

export const ENGLISH: DataTableLabels = {
  filter: (many) => `Filter ${many}`,
  loading: (many) => `Loading ${many}`,
  matches: (matches, rows) => `${matches} of ${rows}`,
  selected: (count) => `${count} selected`,
  archived: (count) => `${count} archived`,
  archive: "Archive",
  archivedSaid: (rows) => `${rows} archived. You can undo this for a few seconds.`,
  restored: "Restored",
  range: (from, to, total) => `${from}–${to} of ${total}`,
  previous: "Previous",
  next: "Next",
  selectPage: (rows) => `Select all ${rows} on this page`,
  selectRow: (name) => `Select ${name}`,
  sorted: (column, descending) => `Sorted by ${column}, ${descending ? "descending" : "ascending"}.`,
  showAll: (text) => `${text}. Press to read it all.`,
  noRows: (many) => `No ${many} yet`,
  noMatch: (one, query) => `No ${one} matches “${query}”`,
  clearFilter: "Clear filter",
  loadError: (many) => `The ${many} could not be loaded.`,
  loadErrorKept: (rowsShown) =>
    rowsShown
      ? "The rows below are the last ones loaded. Check the connection and try again."
      : "Nothing was changed, and your filter and sort are kept. Check the connection and try again.",
  tryAgain: "Try again",
};

export const INVOICE_COLUMNS: DataColumn[] = [
  { key: "invoice", label: "Invoice", width: "17%" },
  { key: "customer", label: "Customer" },
  { key: "status", label: "Status", width: "14%" },
  { key: "issued", label: "Issued", kind: "date", timeZone: "UTC", width: "19%", unsearchable: true },
  { key: "amount", label: "Amount", kind: "currency", currency: "USD", width: "18%", unsearchable: true },
];

const CUSTOMERS = [
  "Corner bakery",
  "Riverside dental",
  "Hilltop garage",
  "Old town bookshop",
  "Station cafe",
  "Harbour florist",
  "Market street tailor",
  "Lakeside nursery",
];
const STATUSES = ["Paid", "Paid", "Due", "Paid", "Overdue", "Paid"];

/** Forty-eight invoices, the same on every render. */
export const INVOICES: DataRow[] = Array.from({ length: 48 }, (_, index) => {
  const number = `INV-${2048 - index}`;
  return {
    id: number,
    invoice: number,
    customer: CUSTOMERS[(index * 5) % CUSTOMERS.length]!,
    status: STATUSES[index % STATUSES.length]!,
    issued: sampleDate(index * 2),
    amount: 180 + ((index * 7919) % 4200) + ((index * 37) % 100) / 100,
  };
});

/** Every cell at its worst length, for the long-content state. */
export const LONG_INVOICES: DataRow[] = [
  {
    id: "long-1",
    invoice: "INV-2048-REISSUED-AFTER-THE-ADDRESS-CHANGE-0003",
    customer: "The second-floor workshop behind the old town bookshop, accounts payable for the regional group",
    status: "Overdue since the reminder",
    issued: sampleDate(0),
    amount: 1_284_650.75,
  },
  { id: "long-2", invoice: "INV-2047", customer: "Maximiliana-Konstantinopoulou-Vandersteen-and-partners-holding", status: "Due", issued: sampleDate(3), amount: 0.5 },
  { id: "long-3", invoice: "INV-2046", customer: "A", status: "Paid", issued: sampleDate(400), amount: 0 },
];

export const INVOICE_NOUN: Noun = { one: "invoice", many: "invoices" };
