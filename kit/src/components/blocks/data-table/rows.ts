// Which rows the table shows: the filter, the sort and the page. No React and no DOM, so
// each rule is tested on its own (kit/test/rows.test.ts).
import { compareCells, formatCell } from "../shared/format.ts";
import type { DataColumn, DataRow, Sort } from "./data.ts";

/** The rows a filter keeps: any searchable cell, as shown, holds the words typed. */
export function matching(rows: DataRow[], columns: DataColumn[], query: string, locale?: string) {
  const wanted = query.trim().toLocaleLowerCase(locale);
  if (!wanted) return rows;
  const searched = columns.filter((column) => !column.unsearchable);
  return rows.filter((row) => searched.some((column) => formatCell(row[column.key], column, locale).toLocaleLowerCase(locale).includes(wanted)));
}

/** The rows in the order asked for; with no sort, as they were given. The rows given are never reordered. */
export function sortRows(rows: DataRow[], sort: Sort | null, locale?: string) {
  return sort ? [...rows].sort((a, b) => compareCells(a[sort.key], b[sort.key], locale, sort.descending)) : rows;
}

/** One page of the rows. A page past the end (rows were filtered or archived away) is the last one. */
export function pageOf(rows: DataRow[], page: number, pageSize: number) {
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(page, 0), pages - 1);
  return { pages, current, pageRows: rows.slice(current * pageSize, (current + 1) * pageSize) };
}
