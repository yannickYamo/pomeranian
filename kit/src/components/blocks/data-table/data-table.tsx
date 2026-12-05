// Ours, not adapted from any source. A table for a screen people work in: a filter with its
// count announced, sort only on a press, rows ticked for one bulk action that is undone and
// never confirmed, pages, and every state a list can be in. Figures and dates are written
// by Intl for the reader's locale. In a narrow block each row restacks as a labelled card.
import { useId, useRef } from "react";

import { BlockFrame } from "../shared/block-frame";
import { pageLocale } from "../shared/format";
import { ENGLISH, type DataColumn, type DataRow, type DataTableLabels, type Noun, type Sort } from "./data";
import { LoadError, NoMatch, NoRows } from "./states";
import { TableView } from "./table-view";
import { Pager, Toolbar } from "./toolbar";
import { useDataTable } from "./use-data-table";

export interface DataTableProps {
  title: string;
  description?: string;
  /** The first column names the row. */
  columns: DataColumn[];
  rows: DataRow[];
  noun: Noun;
  /** `loading` holds the final size; `error` keeps the filter, the sort and any rows already shown. */
  state?: "ready" | "loading" | "error";
  pageSize?: number;
  /** A BCP 47 tag for figures, dates, plurals and sort order; the page's language when left out. */
  locale?: string;
  /** Any of the table's words, to replace the English ones. */
  labels?: Partial<DataTableLabels>;
  /** Hold the sort yourself (in the URL, so a link reopens it) with these two; left out, the table holds it. */
  sort?: Sort | null;
  onSortChange?: (sort: Sort) => void;
  onRetry?: () => void;
  /** Runs once an archive can no longer be undone. */
  onArchive?: (ids: string[]) => void;
  /** Under the empty message: what belongs here, and the one action that adds it. */
  emptyHint?: string;
  emptyAction?: { label: string; onPress: () => void };
  className?: string;
}

export function DataTable({ title, description, columns, rows, noun, state = "ready", pageSize = 10, locale = pageLocale(), className, ...rest }: DataTableProps) {
  const titleId = useId();
  // Focus lands here when the control it was on leaves: a retry, an empty table filled, an archive made final.
  const region = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const labels = { ...ENGLISH, ...rest.labels };
  const table = useDataTable({ rows, columns, noun, labels, pageSize, locale, sort: rest.sort, onSortChange: rest.onSortChange, onArchive: rest.onArchive, region });
  const loading = state === "loading";
  const failed = state === "error";
  const words = { noun, labels };
  const view = { columns, table, locale, label: title, labels };
  // The control pressed is about to leave: focus goes to the table, then the action runs.
  const fromRegion = (action?: () => void) => () => {
    region.current?.focus();
    action?.();
  };

  const body = () => {
    if (loading) return <TableView {...view} loadingRows={pageSize} />;
    if (table.total === 0 && failed) return null;
    if (table.total === 0) {
      const action = rest.emptyAction && { label: rest.emptyAction.label, onPress: fromRegion(rest.emptyAction.onPress) };
      return <NoRows {...words} hint={rest.emptyHint} action={action} />;
    }
    if (table.matches === 0)
      return (
        <NoMatch
          {...words}
          query={table.query}
          onClear={() => {
            search.current?.focus();
            table.filter("");
          }}
        />
      );
    return <TableView {...view} />;
  };

  return (
    <BlockFrame aria-labelledby={titleId} className={className}>
      <header className="border-b border-border px-4 py-3">
        <h3 id={titleId} className="text-base font-medium">
          {title}
        </h3>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </header>
      {loading || rows.length > 0 || table.pending ? <Toolbar table={table} {...words} state={state} search={search} /> : null}
      <div ref={region} tabIndex={-1} className="outline-none">
        {/* A failed load keeps the rows already on screen, under the line that says so. */}
        {failed ? <LoadError {...words} rowsShown={table.total > 0} onRetry={fromRegion(rest.onRetry)} /> : null}
        {body()}
      </div>
      {loading || table.matches > 0 ? <Pager table={table} labels={labels} loading={loading} /> : null}
      <p role="status" className="sr-only">
        {table.announce}
      </p>
    </BlockFrame>
  );
}
