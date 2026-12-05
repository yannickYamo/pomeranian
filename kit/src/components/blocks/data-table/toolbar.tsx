import { type RefObject, useId, useRef } from "react";

import { UndoButton } from "@/components/motion/undo-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { DataTableLabels, Noun } from "./data";
import type { DataTableState } from "./use-data-table";

interface BarProps {
  table: DataTableState;
  noun: Noun;
  labels: DataTableLabels;
  /** `loading` says so in place of the count; `error` shows no count, since none is known. */
  state: "ready" | "loading" | "error";
}

/** How many rows there are, or how many of them the filter keeps. */
function countText({ table, noun, labels, state }: BarProps) {
  if (state === "loading") return labels.loading(noun.many);
  if (state === "error") return "";
  if (table.query.trim()) return labels.matches(table.whole(table.matches), table.named(table.total));
  return table.named(table.total);
}

/** The ticked rows and what to do with them. Archive is done at once and undone for a few seconds, never confirmed first. */
function BulkBar({ table, labels }: Pick<BarProps, "table" | "labels">) {
  const bar = useRef<HTMLDivElement>(null);
  const waiting = table.pending?.length ?? 0;
  const count = waiting || table.selected.size;
  return (
    // The bar's room is held, so the filter does not move when rows are ticked.
    <div ref={bar} className="flex min-h-9 items-center gap-3 pointer-coarse:min-h-11">
      {count > 0 ? (
        <>
          <p className="text-sm tabular-nums">{waiting ? labels.archived(table.whole(count)) : labels.selected(table.whole(count))}</p>
          <UndoButton
            pending={waiting > 0}
            onAction={table.archive}
            onUndo={table.undo}
            onCommit={() => table.commit(bar.current)}
            doneMessage={labels.archivedSaid(table.named(count))}
            undoneMessage={labels.restored}
          >
            {labels.archive}
          </UndoButton>
        </>
      ) : null}
    </div>
  );
}

/** The filter with its announced count, and the bulk bar. */
export function Toolbar({ search, ...props }: BarProps & { search: RefObject<HTMLInputElement | null> }) {
  const id = useId();
  const { table, noun, labels } = props;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-3">
      <div className="flex min-w-0 flex-1 items-center gap-3 @max-lg:basis-full">
        <Label htmlFor={id} className="sr-only">
          {labels.filter(noun.many)}
        </Label>
        <Input
          ref={search}
          id={id}
          type="search"
          value={table.query}
          placeholder={labels.filter(noun.many)}
          onChange={(event) => table.filter(event.target.value)}
          className="max-w-64 pointer-coarse:h-11"
        />
        <p role="status" className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {countText(props)}
        </p>
      </div>
      <BulkBar table={table} labels={labels} />
    </div>
  );
}

/**
 * The range shown and the way to the next. Changing the page leaves focus on the button
 * pressed, and the new range is said through the block's one status, not from here: a
 * range that changed with every key of the filter would talk over the count.
 */
export function Pager({ table, labels, loading }: Pick<BarProps, "table" | "labels"> & { loading: boolean }) {
  const rangeId = useId();
  const turn = { variant: "outline", focusableWhenDisabled: true, "aria-describedby": rangeId, className: "pointer-coarse:h-11" } as const;
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2">
      <p id={rangeId} className="text-sm text-muted-foreground tabular-nums">
        {loading ? "" : table.range}
      </p>
      {!loading && table.pages > 1 ? (
        <div className="flex gap-2">
          <Button {...turn} disabled={table.page === 0} onClick={() => table.goTo(table.page - 1)}>
            {labels.previous}
          </Button>
          <Button {...turn} disabled={table.page >= table.pages - 1} onClick={() => table.goTo(table.page + 1)}>
            {labels.next}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
