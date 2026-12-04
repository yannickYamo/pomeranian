import { useId, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

import type { LayerTone, StackLayer } from "./types";

/** The swatch beside a label on a phone, where the leader lines are gone: the plane's own edge. */
const SWATCH: Record<LayerTone, string> = {
  solid: "border border-foreground/40 bg-muted dark:bg-background",
  faint: "border border-dashed border-foreground/50 dark:border-primary/60",
  accent: "border-[1.5px] border-primary bg-primary/10",
};

export interface LabelEvents {
  /** The layer under the pointer, or null. */
  onHover: (index: number | null) => void;
  /** The layer whose label has focus, or null. */
  onFocus: (index: number | null) => void;
  onToggle: (index: number) => void;
}

/**
 * The labels, in real text and never tilted, from the top layer down. Wide, each sits left
 * of the stack at its layer's height with a dotted leader to the plane's corner; narrow,
 * they become a list under the stack. Hover, focus or a press lifts the layer.
 */
export function Labels({
  layers,
  corners,
  lead,
  active,
  pinned,
  events,
}: {
  layers: StackLayer[];
  corners: number[];
  lead: number;
  active: number | null;
  pinned: number | null;
  events: LabelEvents;
}) {
  const order = layers.map((layer, index) => ({ layer, index })).reverse();
  // Two stacks on one page may share layer ids; the prefix keeps each label's id unique.
  const prefix = useId().replace(/[^\w-]/g, "");
  return (
    <div
      role="group"
      aria-label="Lift a layer"
      className="mt-2 flex flex-col @min-[42rem]:pointer-events-none @min-[42rem]:absolute @min-[42rem]:inset-0 @min-[42rem]:mt-0"
    >
      {order.map(({ layer, index }) => {
        const on = active === index;
        return (
          <div
            key={layer.id}
            className={cn(
              "flex items-center @min-[42rem]:absolute @min-[42rem]:left-0 @min-[42rem]:top-(--ly) @min-[42rem]:w-(--lead)",
              // A long label grows into open room: the top one upward, the bottom one down.
              index === layers.length - 1 && index > 0
                ? "@min-[42rem]:-translate-y-[calc(100%-1.375rem)] @min-[42rem]:items-end"
                : index === 0
                  ? "@min-[42rem]:-translate-y-[1.375rem] @min-[42rem]:items-start"
                  : "@min-[42rem]:-translate-y-1/2",
            )}
            style={{ "--ly": `${corners[index]}px`, "--lead": `${lead}px` } as CSSProperties}
          >
            <button
              type="button"
              id={`${prefix}-layer-label-${layer.id}`}
              data-layer-label={layer.id}
              aria-pressed={pinned === index}
              onMouseEnter={() => events.onHover(index)}
              onMouseLeave={() => events.onHover(null)}
              onFocus={() => events.onFocus(index)}
              onBlur={() => events.onFocus(null)}
              onClick={() => events.onToggle(index)}
              className={cn(
                "pointer-events-auto flex min-h-11 min-w-0 items-center gap-3 rounded-md px-2 py-3 text-left text-sm transition-colors duration-(--dur-fast)",
                "@min-[42rem]:w-[10.5rem] @min-[42rem]:shrink-0 @min-[42rem]:justify-end @min-[42rem]:text-right",
                on ? "text-primary" : "text-foreground hover:text-primary",
              )}
            >
              <span aria-hidden="true" className={cn("size-3 shrink-0 rotate-45 rounded-[2px] @min-[42rem]:hidden", SWATCH[layer.tone ?? "solid"])} />
              <span className="flex min-w-0 flex-col [overflow-wrap:anywhere] @min-[42rem]:items-end">
                <span>{layer.label}</span>
                {layer.figure && <span className="text-xs text-muted-foreground tabular-nums">{layer.figure}</span>}
              </span>
            </button>
            <Leader on={on} />
          </div>
        );
      })}
    </div>
  );
}

/** The dotted leader from a label to its plane's corner, ending in a small ring on the corner. */
function Leader({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className="ml-2 hidden h-11 flex-1 items-center @min-[42rem]:flex">
      <span className="relative h-px w-full">
      <span
        className={cn(
          "absolute inset-x-0 top-0 border-t border-dotted transition-colors duration-(--dur-fast)",
          on ? "border-primary" : "border-foreground/50",
        )}
      />
      <span
        className={cn(
          "absolute -top-[3px] -right-[3.5px] size-[7px] rounded-full border bg-card transition-colors duration-(--dur-fast)",
          on ? "border-primary bg-primary" : "border-foreground/60",
        )}
      />
      </span>
    </span>
  );
}
