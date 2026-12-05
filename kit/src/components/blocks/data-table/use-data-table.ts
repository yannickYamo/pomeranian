import { type RefObject, useEffect, useMemo, useRef, useState } from "react";

import { compareCells, formatCell, pluralOf } from "../shared/format";
import type { DataColumn, DataRow, DataTableLabels, Noun, Sort } from "./data";

interface DataTableOptions {
  rows: DataRow[];
  columns: DataColumn[];
  noun: Noun;
  labels: DataTableLabels;
  pageSize: number;
  locale?: string;
  /** The sort when the consumer holds it (in the URL, say); with `onSortChange`. */
  sort?: Sort | null;
  onSortChange?: (sort: Sort) => void;
  /** Runs once the undo window closes and the archive is final. */
  onArchive?: (ids: string[]) => void;
  /** Where focus goes when the control it was on leaves. */
  region: RefObject<HTMLElement | null>;
}

/** The rows a filter keeps: any searchable cell, as shown, holds the words typed. */
function matching(rows: DataRow[], columns: DataColumn[], query: string, locale?: string) {
  const wanted = query.trim().toLocaleLowerCase(locale);
  if (!wanted) return rows;
  const searched = columns.filter((column) => !column.unsearchable);
  return rows.filter((row) => searched.some((column) => formatCell(row[column.key], column, locale).toLocaleLowerCase(locale).includes(wanted)));
}

/** The sort, held here or by the consumer. */
function useSort(given: Sort | null | undefined, onChange?: (sort: Sort) => void) {
  const [own, setOwn] = useState<Sort | null>(null);
  const sort = given === undefined ? own : given;
  const change = (next: Sort) => {
    setOwn(next);
    onChange?.(next);
  };
  return [sort, change] as const;
}

/**
 * An archive done at once and undone for a few seconds. The rows leave the list while it
 * waits. It is made final when the wait ends, and also if the table leaves the page first,
 * so an archive the person saw happen is never dropped.
 */
function useArchive(onArchive?: (ids: string[]) => void) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<string[] | null>(null);
  const latest = useRef({ pending, onArchive });
  useEffect(() => {
    latest.current = { pending, onArchive };
  });
  useEffect(
    () => () => {
      const { pending: left, onArchive: finish } = latest.current;
      if (left?.length) finish?.(left);
    },
    [],
  );
  const start = (ids: string[]) => {
    setPending(ids);
    setHidden((now) => new Set([...now, ...ids]));
  };
  const undo = () => {
    const ids = pending ?? [];
    setHidden((now) => new Set([...now].filter((id) => !ids.includes(id))));
    setPending(null);
    return ids;
  };
  const finish = () => {
    onArchive?.(pending ?? []);
    setPending(null);
  };
  return { hidden, pending, start, undo, finish };
}

/**
 * A table's state: the filter, the sort (only ever changed by a press), the page, the rows
 * ticked, and the archive. The selection is only ever rows on screen: a new filter, sort or
 * page starts it afresh, so a bulk action never touches a row the person cannot see.
 */
export function useDataTable({ rows, columns, noun, labels, pageSize, locale, onArchive, region, ...given }: DataTableOptions) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useSort(given.sort, given.onSortChange);
  const [page, setPage] = useState(0);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [announce, setAnnounce] = useState("");
  const archived = useArchive(onArchive);
  const whole = (value: number) => formatCell(value, { kind: "number" }, locale);
  const named = (count: number) => `${whole(count)} ${pluralOf(count, noun.one, noun.many, locale)}`;

  const kept = useMemo(() => rows.filter((row) => !archived.hidden.has(row.id)), [rows, archived.hidden]);
  const filtered = useMemo(() => matching(kept, columns, query, locale), [kept, columns, query, locale]);
  const sorted = useMemo(
    () => (sort ? [...filtered].sort((a, b) => compareCells(a[sort.key], b[sort.key], locale, sort.descending)) : filtered),
    [filtered, sort, locale],
  );
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages - 1);
  const pageRows = sorted.slice(current * pageSize, (current + 1) * pageSize);
  const selected = new Set(pageRows.filter((row) => ticked.has(row.id)).map((row) => row.id));
  const rangeOf = (index: number) => labels.range(whole(index * pageSize + 1), whole(Math.min(sorted.length, (index + 1) * pageSize)), whole(sorted.length));

  const filter = (next: string) => {
    setQuery(next);
    setPage(0);
    setTicked(new Set());
  };
  const sortBy = (column: DataColumn) => {
    const descending = sort?.key === column.key && !sort.descending;
    setSort({ key: column.key, descending });
    // A new order starts at its first row: page 3 of another order is nowhere the person chose.
    setPage(0);
    setTicked(new Set());
    setAnnounce(labels.sorted(column.label, descending));
  };
  const goTo = (next: number) => {
    const index = Math.max(0, Math.min(pages - 1, next));
    setPage(index);
    setTicked(new Set());
    setAnnounce(rangeOf(index));
  };
  const toggle = (id: string, on: boolean) => setTicked(new Set(on ? [...selected, id] : [...selected].filter((other) => other !== id)));
  const toggleAll = (on: boolean) => setTicked(on ? new Set(pageRows.map((row) => row.id)) : new Set());
  const archive = () => {
    archived.start([...selected]);
    setTicked(new Set());
  };
  // Undo puts the rows back where they were, ticked as they were if they are still on screen.
  const undo = () => setTicked(new Set(archived.undo()));
  // The bar leaves once the archive is final; focus moves to the table first, never to the page.
  const commit = (bar: HTMLElement | null) => {
    if (bar?.contains(document.activeElement)) region.current?.focus();
    archived.finish();
  };

  return {
    query, sort, selected, pending: archived.pending, announce, pageRows, whole, named,
    total: kept.length, matches: sorted.length, pages, page: current,
    range: sorted.length ? rangeOf(current) : "",
    filter, sortBy, goTo, toggle, toggleAll, archive, undo, commit,
  };
}

export type DataTableState = ReturnType<typeof useDataTable>;
