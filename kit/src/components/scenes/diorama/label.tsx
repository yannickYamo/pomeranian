// A station's floating label: real text on a raised pill. Anchored, its bottom centre sits on
// the point it names; the live scene puts it there through drei's Html, the still image
// through the same projection. Unanchored, it sits in a row like any inline element.
import { cn } from "@/lib/utils";

export function StationPill({ label, tone, anchored = true }: { label: string; tone: string; anchored?: boolean }) {
  return (
    <span
      className={cn(
        "diorama-label inline-flex w-max max-w-[11rem] items-center gap-1.5 rounded-full border border-border bg-card py-1 pr-2.5 pl-2 text-sm leading-tight font-medium text-card-foreground shadow-[var(--shadow-float)] select-none",
        "[text-wrap:balance] max-sm:max-w-[7.5rem] max-sm:gap-1 max-sm:py-0.5 max-sm:pr-2 max-sm:pl-1.5",
        anchored && "-translate-x-1/2 -translate-y-full",
      )}
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: tone }} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </span>
  );
}
