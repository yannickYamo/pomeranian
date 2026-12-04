import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { METRICS } from "./metrics";

/** A placeholder one line of `className` text tall: the space sets the line box, the bar sits on it. */
function SkeletonLine({ className, width }: { className: string; width: string }) {
  return (
    <span className={cn("flex items-center", className)}>
      {" "}
      <Skeleton className={cn("h-[0.7em]", width)} />
    </span>
  );
}

/**
 * Final size: the tiles, the chart and the lists hold their place while figures load. Each
 * placeholder takes the line height of the text it stands for (the space carries it), so
 * nothing moves when the figures land.
 */
export function LoadingFigures() {
  return (
    <div aria-label="Loading figures">
      <div className="grid grid-cols-2 gap-px border-b border-border bg-border">
        {METRICS.map((item) => (
          <div key={item.id} className="flex flex-col gap-1 bg-card px-4 py-4">
            <SkeletonLine className="text-sm" width="w-24" />
            <SkeletonLine className="text-2xl" width="w-16" />
            <SkeletonLine className="text-xs" width="w-10" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 p-4">
        {/* The title and the switch wrap onto two lines in a narrow block, as the loaded row does. */}
        <div className="flex min-h-14 items-center @lg:min-h-6">
          <SkeletonLine className="text-sm" width="w-40" />
        </div>
        <div className="flex flex-col gap-3">
          <div className="min-h-10 @lg:min-h-5">
            <SkeletonLine className="text-sm" width="w-56 max-w-full" />
          </div>
          <Skeleton className="h-62 w-full" />
        </div>
      </div>
      <div className="grid gap-x-8 gap-y-6 border-t border-border p-4 @2xl:grid-cols-2">
        {[0, 1].map((list) => (
          <div key={list} className="flex flex-col">
            <SkeletonLine className="pb-2 text-sm" width="w-32" />
            <div className="flex flex-col gap-1">
              {[0, 1, 2, 3, 4].map((row) => (
                <Skeleton key={row} className="h-9 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FiguresError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div role="alert" className="flex min-h-80 flex-col items-start justify-center gap-3 p-4">
      <p className="text-sm font-medium">The figures could not be loaded.</p>
      <p className="text-sm text-muted-foreground">Nothing changed in the workspace. Check the connection and try again.</p>
      <Button variant="outline" onClick={onRetry} className="pointer-coarse:h-11">
        Try again
      </Button>
    </div>
  );
}

export function NoFigures({ range, onWiden }: { range: string; onWiden: () => void }) {
  return (
    <div className="flex min-h-80 flex-col items-start justify-center gap-3 p-4">
      <p className="text-sm font-medium">No tasks were completed in the last {range} days</p>
      <p className="text-sm text-muted-foreground">Figures show up here once tasks in this workspace are done.</p>
      <Button variant="outline" onClick={onWiden} className="pointer-coarse:h-11">
        Show the last 90 days
      </Button>
    </div>
  );
}
