import { motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useRef } from "react";
import { BellIcon, CreditCardIcon, ShieldIcon, UserIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { INSTANT, SPRING_FAST } from "@/lib/motion";

import { SECTIONS, type SectionId } from "./data";

const ICONS = { profile: UserIcon, notifications: BellIcon, security: ShieldIcon, billing: CreditCardIcon };

interface SectionTabsProps {
  active: SectionId;
  onSelect: (id: SectionId) => void;
  /** Prefix for the gliding highlight's layout id. */
  baseId: string;
  tabId: (id: SectionId) => string;
  panelId: string;
}

/** The section list: arrows, Home and End move between sections; the highlight glides. */
export function SectionTabs({ active, onSelect, baseId, tabId, panelId }: SectionTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const onNavKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = SECTIONS.findIndex((item) => item.id === active);
    const count = SECTIONS.length;
    let next: number | null = null;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + count) % count;
    else if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % count;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    if (next === null) return;
    event.preventDefault();
    const target = SECTIONS[next]!;
    onSelect(target.id);
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(target.id))}`)?.focus();
  };

  return (
    <div className="min-w-0 border-b border-border @2xl:border-r @2xl:border-b-0">
      <div ref={listRef} role="tablist" aria-label="Settings sections" onKeyDown={onNavKey} className="flex gap-1 overflow-x-auto p-2 @2xl:flex-col">
        {SECTIONS.map((item) => {
          const Icon = ICONS[item.id];
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              id={tabId(item.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(item.id)}
              className={cn(
                "relative isolate flex min-h-9 shrink-0 cursor-pointer touch-manipulation items-center gap-2 rounded-lg px-3 text-sm outline-none motion-safe:transition-colors pointer-coarse:min-h-11 @2xl:w-full",
                "focus-visible:ring-3 focus-visible:ring-ring/50",
                selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {selected ? (
                <motion.span
                  layoutId={`${baseId}-glide`}
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-lg bg-muted"
                  transition={reduceMotion ? INSTANT : SPRING_FAST}
                />
              ) : null}
              <Icon aria-hidden="true" className="size-4" />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
