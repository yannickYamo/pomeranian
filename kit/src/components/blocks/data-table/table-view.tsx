import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { formatCell } from "../shared/format";
import type { DataColumn, DataRow, DataTableLabels } from "./data";
import type { DataTableState } from "./use-data-table";

// In a narrow block each row restacks as a card of labelled values, so the page never
// scrolls sideways. The table parts stop laying out as a table there, so each keeps its
// role by name and is still read as a table.
const ROW =
  "@2xl:h-12 @2xl:pointer-coarse:h-14 @max-2xl:grid @max-2xl:grid-cols-[auto_minmax(0,1fr)] @max-2xl:gap-x-3 @max-2xl:px-4 @max-2xl:py-3";
const TICK = "w-12 pl-4 @max-2xl:block @max-2xl:w-auto @max-2xl:p-0";
const CELL = "overflow-hidden @max-2xl:overflow-visible @max-2xl:col-start-2 @max-2xl:flex @max-2xl:justify-between @max-2xl:gap-4 @max-2xl:px-0 @max-2xl:py-0.5";
const TARGET = "pointer-coarse:after:-inset-3";
const figures = (column: DataColumn) => column.kind === "number" || column.kind === "currency";

interface ViewProps {
  columns: DataColumn[];
  table: DataTableState;
  locale?: string;
  /** While loading, placeholder rows hold the final size. */
  loadingRows?: number;
  label: string;
  labels: DataTableLabels;
}

function SortHeader({ column, table }: { column: DataColumn; table: DataTableState }) {
  const sorted = table.sort?.key === column.key ? (table.sort.descending ? "descending" : "ascending") : undefined;
  const Icon = sorted === "descending" ? ArrowDownIcon : sorted === "ascending" ? ArrowUpIcon : ChevronsUpDownIcon;
  return (
    <TableHead role="columnheader" scope="col" aria-sort={sorted} className={cn("@max-2xl:block @max-2xl:h-auto @max-2xl:p-0", figures(column) && "text-right")}>
      <Button variant="ghost" size="sm" onClick={() => table.sortBy(column)} className="-mx-2 h-8 px-2 text-sm pointer-coarse:h-11 @max-2xl:mx-0">
        {column.label}
        <Icon aria-hidden="true" className={cn("size-3.5", !sorted && "text-muted-foreground")} />
      </Button>
    </TableHead>
  );
}

function HeadRow({ columns, table, labels, loading }: Pick<ViewProps, "columns" | "table" | "labels"> & { loading: boolean }) {
  const ticked = table.pageRows.filter((row) => table.selected.has(row.id)).length;
  const all = ticked > 0 && ticked === table.pageRows.length;
  return (
    <TableHeader role="rowgroup" className="@max-2xl:block">
      <TableRow role="row" className="hover:bg-transparent @max-2xl:flex @max-2xl:flex-wrap @max-2xl:items-center @max-2xl:gap-x-3 @max-2xl:gap-y-1 @max-2xl:px-4 @max-2xl:py-2">
        <TableHead role="columnheader" scope="col" className={TICK}>
          {loading ? (
            <Skeleton className={cn(STILL, "size-6")} />
          ) : (
            <Checkbox
              aria-label={labels.selectPage(table.named(table.pageRows.length))}
              checked={all}
              indeterminate={ticked > 0 && !all}
              onCheckedChange={(on) => table.toggleAll(Boolean(on))}
              className={TARGET}
            />
          )}
        </TableHead>
        {columns.map((column) => (
          <SortHeader key={column.key} column={column} table={table} />
        ))}
      </TableRow>
    </TableHeader>
  );
}

// Placeholders hold still: a page of rows pulsing at once is noise, most of it off screen
// on a phone, and the count beside the filter already says the rows are loading.
const STILL = "animate-none";

/** One line of the row's text tall: the space sets the line box, so nothing moves when the value lands. */
function Placeholder({ wide, end }: { wide: boolean; end: boolean }) {
  return (
    <span className={cn("flex items-center @max-2xl:justify-end", end && "justify-end")}>
      {" "}
      <Skeleton className={cn(STILL, "h-[0.7em]", wide ? "w-32 max-w-full" : "w-16")} />
    </span>
  );
}

/**
 * A cell's text on one line. Where the column is too narrow for it, it is a button that
 * opens the whole text in place, so the rest is reached by key and by touch as well as by
 * hovering. In a narrow block every value wraps in full and nothing is cut.
 */
function CellText({ text, labels }: { text: string; labels: DataTableLabels }) {
  const line = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);
  const measure = () => {
    const el = line.current;
    if (el && !open) setCut(el.scrollWidth > el.clientWidth + 1);
  };
  // Measured again whenever the column changes width, so a text newly cut gets its button.
  useLayoutEffect(() => {
    measure();
    const el = line.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [text, open, cut]);
  const shape = "block @max-2xl:min-w-0 @max-2xl:overflow-visible @max-2xl:text-right @max-2xl:whitespace-normal @max-2xl:[overflow-wrap:anywhere]";
  if (!cut && !open)
    return (
      <span ref={line} className={cn(shape, "truncate")}>
        {text}
      </span>
    );
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={open ? undefined : labels.showAll(text)}
      title={open ? undefined : text}
      onClick={() => setOpen(!open)}
      className={cn(
        "relative min-h-6 w-full rounded-sm [text-align:inherit] outline-none after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:after:-inset-y-3",
        open ? "[overflow-wrap:anywhere] whitespace-normal" : "truncate",
      )}
    >
      <span ref={line} className={cn(shape, !open && "truncate")}>
        {text}
      </span>
    </button>
  );
}

function BodyRow({ columns, row, table, locale, labels }: Pick<ViewProps, "columns" | "table" | "locale" | "labels"> & { row: DataRow | null }) {
  const checked = row ? table.selected.has(row.id) : false;
  return (
    <TableRow role="row" data-state={checked ? "selected" : undefined} className={ROW}>
      <TableCell role="cell" className={TICK}>
        {row ? (
          <Checkbox
            aria-label={labels.selectRow(formatCell(row[columns[0]!.key] ?? row.id, columns[0], locale))}
            checked={checked}
            onCheckedChange={(on) => table.toggle(row.id, Boolean(on))}
            className={TARGET}
          />
        ) : (
          <Skeleton className={cn(STILL, "size-6")} />
        )}
      </TableCell>
      {columns.map((column, index) => (
        <TableCell key={column.key} role="cell" className={cn(CELL, figures(column) && "text-right tabular-nums", index === 0 && "font-medium")}>
          <span aria-hidden="true" className="hidden shrink-0 font-normal text-muted-foreground @max-2xl:inline">
            {column.label}
          </span>
          {row ? <CellText text={formatCell(row[column.key], column, locale)} labels={labels} /> : <Placeholder wide={index === 1} end={figures(column)} />}
        </TableCell>
      ))}
    </TableRow>
  );
}

/** The header, with a sort button per column, and the rows of the page shown. */
export function TableView({ columns, table, locale, loadingRows, label, labels }: ViewProps) {
  const loading = loadingRows !== undefined;
  const rows: (DataRow | null)[] = loading ? Array.from({ length: loadingRows }, () => null) : table.pageRows;
  return (
    <Table role="table" aria-label={label} aria-busy={loading || undefined} className="table-fixed @max-2xl:block">
      <colgroup>
        <col style={{ width: "3rem" }} />
        {columns.map((column) => (
          <col key={column.key} style={{ width: column.width }} />
        ))}
      </colgroup>
      <HeadRow columns={columns} table={table} labels={labels} loading={loading} />
      <TableBody role="rowgroup" className="@max-2xl:block">
        {rows.map((row, index) => (
          <BodyRow key={row?.id ?? index} columns={columns} row={row} table={table} locale={locale} labels={labels} />
        ))}
      </TableBody>
    </Table>
  );
}
