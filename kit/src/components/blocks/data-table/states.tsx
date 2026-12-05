import { Button } from "@/components/ui/button";

import type { DataTableLabels, Noun } from "./data";

const BODY = "flex min-h-80 flex-col items-start justify-center gap-3 p-4";

interface StateProps {
  noun: Noun;
  labels: DataTableLabels;
}

/**
 * The load failed: what happened, what was kept, and the way on. With rows already on
 * screen it is a line above them, and they stay; with none it takes the table's place.
 */
export function LoadError({ noun, labels, rowsShown, onRetry }: StateProps & { rowsShown: boolean; onRetry: () => void }) {
  return (
    <div role="alert" className={rowsShown ? "flex flex-wrap items-center justify-between gap-3 border-b border-destructive/50 px-4 py-3" : BODY}>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-medium">{labels.loadError(noun.many)}</p>
        <p className="text-sm text-muted-foreground">{labels.loadErrorKept(rowsShown)}</p>
      </div>
      <Button variant="outline" onClick={onRetry} className="pointer-coarse:h-11">
        {labels.tryAgain}
      </Button>
    </div>
  );
}

/** No rows at all: what belongs here, and one action. */
export function NoRows({ noun, labels, hint, action }: StateProps & { hint?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <div className={BODY}>
      <p className="text-sm font-medium">{labels.noRows(noun.many)}</p>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      {action ? (
        <Button variant="outline" onClick={action.onPress} className="pointer-coarse:h-11">
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

/** The filter keeps nothing: say so with the words typed, and offer the way back. */
export function NoMatch({ noun, labels, query, onClear }: StateProps & { query: string; onClear: () => void }) {
  return (
    <div className={BODY}>
      <p className="text-sm font-medium [overflow-wrap:anywhere]">{labels.noMatch(noun.one, query.trim())}</p>
      {labels.noMatchHint ? <p className="text-sm text-muted-foreground">{labels.noMatchHint}</p> : null}
      <Button variant="outline" onClick={onClear} className="pointer-coarse:h-11">
        {labels.clearFilter}
      </Button>
    </div>
  );
}
