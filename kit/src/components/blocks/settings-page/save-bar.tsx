import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { RefObject } from "react";
import { CheckIcon, Loader2Icon } from "lucide-react";

import { NumberTicker } from "@/components/motion/number-ticker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ENTER_SCALE, FADE, SPRING_DEFAULT } from "@/lib/motion";

import { pluralOf, ROLL_WHOLE } from "../shared/format";
import type { SaveProblem } from "./data";

interface SaveBarProps {
  barRef: RefObject<HTMLDivElement | null>;
  messageRef: RefObject<HTMLParagraphElement | null>;
  changes: number;
  /** A save or a sign-in under way. */
  busy: "saving" | "signing-in" | null;
  /** Why the last save did not go through. */
  problem: SaveProblem | null;
  justSaved: boolean;
  onSave: () => void;
  onSignIn: () => void;
  onDiscard: () => void;
}

/** What stopped the save, what was kept, and what happens next. */
const PROBLEMS: Record<SaveProblem["reason"], string> = {
  failed: "Not saved. Your changes are kept here.",
  "signed-out": "You were signed out. Your changes are kept here.",
  offline: "You're offline. Your changes are kept here and will save when you're back.",
  conflict: "Not saved yet. Choose which value to keep.",
};

function BarMessage({ busy, problem, changes }: Pick<SaveBarProps, "busy" | "problem" | "changes">) {
  if (busy) return busy === "saving" ? "Saving your changes" : "Signing you in again";
  if (problem) return PROBLEMS[problem.reason];
  if (changes > 0)
    return (
      <>
        <NumberTicker value={changes} format={ROLL_WHOLE} className="font-medium" /> unsaved {pluralOf(changes, "change", "changes")}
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
export function SaveBar({ barRef, messageRef, changes, busy, problem, justSaved, onSave, onSignIn, onDiscard }: SaveBarProps) {
  const reduceMotion = useReducedMotion();
  const saving = busy !== null;
  const failed = problem !== null && !saving;
  // A conflict is said once, by its notice, which also takes focus: the bar only points to it.
  const alert = failed && problem.reason !== "conflict";
  const signedOut = problem?.reason === "signed-out";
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
            <p ref={messageRef} tabIndex={-1} role={alert ? "alert" : undefined} className={cn("rounded-sm text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50", failed && "text-destructive")}>
              <BarMessage busy={busy} problem={problem} changes={changes} />
            </p>
            {changes > 0 || saving ? (
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={onDiscard} disabled={saving} className="pointer-coarse:h-11">
                  Discard
                </Button>
                {/* A conflict is settled in its notice, so the bar offers no save until it is. */}
                {problem?.reason === "conflict" && !saving ? null : (
                  <Button onClick={signedOut ? onSignIn : onSave} disabled={saving} focusableWhenDisabled aria-keyshortcuts="Control+S Meta+S" className="min-w-24 pointer-coarse:h-11">
                    {saving ? <Loader2Icon aria-hidden="true" className="motion-safe:animate-spin" /> : null}
                    {signedOut ? "Sign in again" : problem ? "Try again" : "Save"}
                  </Button>
                )}
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
