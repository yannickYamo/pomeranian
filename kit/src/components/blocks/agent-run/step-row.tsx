// From better-design (MIT), adapted: lucide icons, a plain 44 px row instead of a button
// with a taller span inside it, the verb crossfade on --dur-press, theme inks only.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { CheckIcon, ChevronDownIcon, FileTextIcon, PencilIcon, SearchIcon, ListChecksIcon, SquareTerminalIcon, XIcon, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { FADE, SWAP } from "@/lib/motion";

import { Reveal } from "../shared/reveal";
import { ShimmerText } from "../shared/shimmer-text";
import type { RunStep, StepKind } from "./data";

const KIND_ICON = {
  plan: ListChecksIcon,
  read: FileTextIcon,
  search: SearchIcon,
  edit: PencilIcon,
  run: SquareTerminalIcon,
} satisfies Record<StepKind, LucideIcon>;

function IoBlock({ label, text }: { label: string; text: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <pre className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</pre>
    </div>
  );
}

export interface StepRowProps {
  step: RunStep;
  /** True while the agent works on this step. */
  live: boolean;
  /** Set when the step ended in a failure; it replaces the step's output. */
  failure?: string;
  open: boolean;
  onToggle: () => void;
}

/**
 * One step: its icon, its verb and target, how long it took and a check. The live verb
 * shimmers and crossfades to the past tense when the step ends. A finished step opens in
 * place to show what went in and what came out.
 */
export function StepRow({ step, live, failure, open, onToggle }: StepRowProps) {
  const reduceMotion = useReducedMotion();
  const panelId = useId();
  const Icon = KIND_ICON[step.kind];
  const verb = live ? step.live : step.past;

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={live ? undefined : open}
        aria-controls={live ? undefined : panelId}
        aria-disabled={live || undefined}
        onClick={live ? undefined : onToggle}
        className="flex min-h-11 w-full cursor-pointer touch-manipulation items-center gap-3 rounded-lg px-2 text-left outline-none motion-safe:transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-default aria-disabled:hover:bg-transparent"
      >
        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex min-w-0 flex-1 items-baseline gap-1.5 text-sm">
          <span className="relative inline-grid shrink-0">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={verb}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduceMotion ? FADE : SWAP}
                className="col-start-1 row-start-1 font-medium"
              >
                <ShimmerText text={verb} active={live} />
              </motion.span>
            </AnimatePresence>
          </span>
          <code title={step.target} className="truncate font-mono text-xs text-muted-foreground">{step.target}</code>
        </span>
        {live ? (
          <span className="shrink-0 text-xs text-muted-foreground">Working</span>
        ) : (
          <>
            <span className="shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums">{(step.duration / 1000).toFixed(1)} s</span>
            {failure ? (
              <XIcon aria-label="Failed" className="size-4 shrink-0 text-destructive" />
            ) : (
              <CheckIcon aria-label="Done" className="size-4 shrink-0 text-success" />
            )}
            <ChevronDownIcon aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", open && "rotate-180")} />
          </>
        )}
      </button>
      <Reveal open={open && !live} animate={!live} id={panelId} className="grid gap-2 pt-1 pr-2 pb-3 pl-9">
        <IoBlock label="Input" text={step.input} />
        <IoBlock label="Output" text={failure ?? step.output} />
      </Reveal>
    </div>
  );
}
