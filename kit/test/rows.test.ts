// The data table's rows: what a filter keeps, how a column sorts, and which page is shown.
import assert from "node:assert/strict";
import { test } from "node:test";

import type { DataColumn, DataRow } from "../src/components/blocks/data-table/data.ts";
import { matching, pageOf, sortRows } from "../src/components/blocks/data-table/rows.ts";
import { compareCells, formatCell, pluralOf } from "../src/components/blocks/shared/format.ts";

const COLUMNS: DataColumn[] = [
  { key: "name", label: "Name" },
  { key: "amount", label: "Amount", kind: "currency", currency: "USD", unsearchable: true },
  { key: "seats", label: "Seats", kind: "number" },
];
const ROWS: DataRow[] = [
  { id: "a", name: "Item 10", amount: 1200, seats: 1500 },
  { id: "b", name: "item 9", amount: 80, seats: null },
  { id: "c", name: "Élan", amount: 950.5, seats: 3 },
];
const ids = (rows: DataRow[]) => rows.map((row) => row.id).join("");

test("an empty filter keeps every row", () => {
  assert.equal(matching(ROWS, COLUMNS, "  ", "en"), ROWS);
});

test("a filter matches a cell as it is shown, whatever the case", () => {
  assert.equal(ids(matching(ROWS, COLUMNS, "ITEM", "en")), "ab");
  assert.equal(ids(matching(ROWS, COLUMNS, "1,500", "en")), "a");
});

test("a column marked unsearchable is not searched", () => {
  assert.equal(ids(matching(ROWS, COLUMNS, "950", "en")), "");
});

test("text sorts as the locale reads it, with 10 after 9", () => {
  assert.equal(ids(sortRows(ROWS, { key: "name", descending: false }, "en")), "cba");
  assert.equal(ids(sortRows(ROWS, { key: "name", descending: true }, "en")), "abc");
});

test("a missing value sorts last whichever way the column goes", () => {
  assert.equal(ids(sortRows(ROWS, { key: "seats", descending: false }, "en")), "cab");
  assert.equal(ids(sortRows(ROWS, { key: "seats", descending: true }, "en")), "acb");
});

test("with no sort the rows are as given, and sorting never reorders the rows given", () => {
  assert.equal(sortRows(ROWS, null, "en"), ROWS);
  sortRows(ROWS, { key: "amount", descending: false }, "en");
  assert.equal(ids(ROWS), "abc");
});

test("numbers sort by value and before text", () => {
  assert.ok(compareCells(9, 10, "en") < 0);
  assert.ok(compareCells(3, "3", "en") < 0);
});

test("pages are cut by size, and a page past the end is the last one", () => {
  const rows = Array.from({ length: 23 }, (_, i) => ({ id: String(i) }));
  assert.deepEqual({ ...pageOf(rows, 0, 10), pageRows: pageOf(rows, 0, 10).pageRows.length }, { pages: 3, current: 0, pageRows: 10 });
  assert.equal(pageOf(rows, 2, 10).pageRows.length, 3);
  assert.equal(pageOf(rows, 9, 10).current, 2);
  assert.equal(pageOf(rows, -1, 10).current, 0);
});

test("no rows is one empty page", () => {
  assert.deepEqual(pageOf([], 4, 10), { pages: 1, current: 0, pageRows: [] });
});

test("a cell is written for the locale, and a missing one is an en dash", () => {
  assert.equal(formatCell(1200, { kind: "currency", currency: "USD" }, "en-US"), "$1,200.00");
  assert.equal(formatCell(1234.5, { kind: "number" }, "de-DE"), "1.234,5");
  assert.equal(formatCell(2026, {}, "en-US"), "2026");
  assert.equal(formatCell(null, {}, "en-US"), "–");
  assert.equal(formatCell(new Date(Date.UTC(2026, 0, 5)), { kind: "date", timeZone: "UTC" }, "en-GB"), "5 Jan 2026");
});

test("a count takes the word the locale's rules ask for", () => {
  assert.equal(pluralOf(1, "invoice", "invoices", "en"), "invoice");
  assert.equal(pluralOf(0, "invoice", "invoices", "en"), "invoices");
  assert.equal(pluralOf(0, "facture", "factures", "fr"), "facture");
});
