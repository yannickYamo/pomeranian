// From better-design (MIT), adapted: no shadow, since a card that does not float takes none.
import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/utils";

/** The surface every block sits on: one bordered card that names itself through `aria-label` or `aria-labelledby`. */
export function BlockFrame({ className, ...props }: ComponentPropsWithoutRef<"section">) {
  return <section {...props} className={cn("@container w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground", className)} />;
}
