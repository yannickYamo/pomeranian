import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { RefObject } from "react";
import { CheckIcon, Loader2Icon } from "lucide-react";

import { NumberTicker } from "@/components/motion/number-ticker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ENTER_SCALE, FADE, SPRING_DEFAULT } from "@/lib/motion";

import { ROLL_WHOLE } from "../shared/format";

interface SaveBarProps {
  barRef: RefObject<HTMLDivElement | null>;
  messageRef: RefObject<HTMLParagraphElement | null>;
  changes: number;
  saving: boolean;
  failed: boolean;
  justSaved: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

function BarMessage({ saving, failed, changes }: Pick<SaveBarProps, "saving" | "failed" | "changes">) {
  if (saving) return "Saving your changes";
  if (failed) return "Not saved. Your changes are kept here.";
  if (changes > 0)
    return (
      <>
        <NumberTicker value={changes} format={ROLL_WHOLE} className="font-medium" /> unsaved {changes === 1 ? "change" : "changes"}
      </>
    );
  return (
    <span className="flex items-center gap-1.5 font-medium">
      <CheckIcon aria-hidden="true" className="size-4 text-success" />
      Changes saved
    </span>
  );
}

/** Counts the pending changes and offers Save and Discard; says saved once, where it happened. */
export function SaveBar({ barRef, messageRef, changes, saving, failed, justSaved, onSave, onDiscard }: SaveBarProps) {
  const reduceMotion = useReducedMotion();
  const showBar = changes > 0 || saving || justSaved;
  const away = reduceMotion ? { opacity: 0 } : { opacity: 0, y: "0.75rem", scale: ENTER_SCALE };
  return (
    // The bar's room is held at its tallest (touch targets; stacked on a phone), so nothing
    // moves when it rises, leaves or changes its message.
    <div className="min-h-[4.5rem] px-4 pb-3 pointer-coarse:min-h-[4.75rem] max-sm:min-h-[6.75rem]">
      <AnimatePresence initial={false}>
        {showBar ? (
          <motion.div
            key="save-bar"
            ref={barRef}
            aria-busy={saving || undefined}
            initial={away}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={away}
            transition={reduceMotion ? FADE : SPRING_DEFAULT}
            className={cn(
              "sticky bottom-3 z-10 mx-auto flex w-full max-w-lg items-center justify-between gap-3 rounded-lg max-sm:flex-col max-sm:items-stretch border bg-popover px-4 py-2 text-popover-foreground shadow-(--shadow-float)",
              failed ? "border-destructive/50" : "border-border",
            )}
          >
            <p ref={messageRef} tabIndex={-1} role={failed ? "alert" : undefined} className={cn("rounded-sm text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50", failed && "text-destructive")}>
              <BarMessage saving={saving} failed={failed} changes={changes} />
            </p>
            {changes > 0 || saving ? (
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={onDiscard} disabled={saving} className="pointer-coarse:h-11">
                  Discard
                </Button>
                <Button onClick={onSave} disabled={saving} focusableWhenDisabled aria-keyshortcuts="Control+S Meta+S" className="min-w-24 pointer-coarse:h-11">
                  {saving ? <Loader2Icon aria-hidden="true" className="motion-safe:animate-spin" /> : null}
                  {failed ? "Try again" : "Save"}
                </Button>
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
