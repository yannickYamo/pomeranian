// A station's floating label: real text on a raised pill, with the product's figure on a
// second line when there is one. Anchored, its bottom centre sits on the point it names; the
// live scene puts it there through drei's Html, the still image through the same projection.
// Unanchored, it sits in a row like any inline element.
import { cn } from "@/lib/utils";

type PillProps = { label: string; figure?: string; tone: string; anchored?: boolean };

export function StationPill({ label, figure, tone, anchored = true }: PillProps) {
  return (
    <span
      className={cn(
        "diorama-label inline-flex w-max max-w-[11rem] items-center gap-1.5 border border-border bg-card py-1 pr-2.5 pl-2 text-sm leading-tight font-medium text-card-foreground shadow-[var(--shadow-float)] select-none",
        "[text-wrap:balance] max-sm:max-w-[7.5rem] max-sm:gap-1 max-sm:py-0.5 max-sm:pr-2 max-sm:pl-1.5",
        figure ? "rounded-xl max-sm:rounded-lg" : "rounded-full",
        anchored && "-translate-x-1/2 -translate-y-full",
      )}
    >
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", figure && "self-start mt-1")} style={{ background: tone }} />
      <span className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
        <span>{label}</span>
        {figure && <span className="text-xs font-normal text-muted-foreground tabular-nums">{figure}</span>}
      </span>
    </span>
  );
}
