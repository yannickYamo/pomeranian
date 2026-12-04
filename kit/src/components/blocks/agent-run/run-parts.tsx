import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckIcon, ChevronDownIcon, CircleCheckIcon, CircleXIcon, GitBranchIcon, GitPullRequestIcon, RotateCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BASE, INSTANT, SPRING_DEFAULT } from "@/lib/motion";

import { formatSeconds } from "../shared/format";
import { count, DIFF, TEST_FAILURE, type RunStep, type RunTask } from "./data";
import { StepRow } from "./step-row";
import type { RunPhase } from "./use-agent-run";

const WORD = {
  empty: "Not started",
  working: "Working",
  review: "Waiting for you",
  writing: "Writing",
  failed: "Tests failed",
  done: "Done",
  rejected: "Stopped",
} satisfies Record<RunPhase, string>;

const DOT = {
  empty: "bg-muted-foreground",
  working: "bg-primary motion-safe:animate-pulse",
  review: "bg-warning",
  writing: "bg-primary motion-safe:animate-pulse",
  failed: "bg-destructive",
  done: "bg-success",
  rejected: "bg-muted-foreground",
} satisfies Record<RunPhase, string>;

const ADDED = DIFF.reduce((total, file) => total + count(file, "add"), 0);
const REMOVED = DIFF.reduce((total, file) => total + count(file, "del"), 0);

/** The task, its repository, the state word and the time so far, with a restart. */
export function RunHeader({ titleId, task, phase, elapsed, onRestart }: { titleId: string; task: RunTask; phase: RunPhase; elapsed: number; onRestart: () => void }) {
  return (
    <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 id={titleId} className="text-base font-medium text-balance [overflow-wrap:anywhere]">
          {task.title}
        </h3>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1">
            <GitBranchIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="font-mono [overflow-wrap:anywhere]">{task.repo}</span>
          </span>
          {/* As wide as its longest word, so the line never re-wraps as the state changes. */}
          <span role="status" className="inline-flex min-w-28 items-center gap-1.5 text-foreground">
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", DOT[phase])} />
            {WORD[phase]}
          </span>
          {phase !== "empty" ? <span className="tabular-nums">{formatSeconds(elapsed)}</span> : null}
        </p>
      </div>
      {phase !== "empty" ? (
        <Button variant="ghost" size="icon" aria-label="Restart the run" onClick={onRestart} className="pointer-coarse:size-11">
          <RotateCwIcon aria-hidden="true" />
        </Button>
      ) : null}
    </header>
  );
}

export function EmptyRun({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 px-1 py-2">
      <p className="text-sm font-medium">No run yet</p>
      <p className="text-sm text-muted-foreground">The agent plans the change, shows it to you before writing anything, then runs the tests.</p>
      <Button onClick={onStart} className="pointer-coarse:h-11">
        Start the run
      </Button>
    </div>
  );
}

/** The one line the steps fold into once the agent stops; it opens them again. */
export function FoldToggle({ failed, folded, stepsId, label, onToggle }: { failed: boolean; folded: boolean; stepsId: string; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={!folded}
      aria-controls={stepsId}
      onClick={onToggle}
      className="flex min-h-11 w-full shrink-0 cursor-pointer items-center gap-3 rounded-lg px-2 text-left outline-none motion-safe:transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {failed ? (
        <CircleXIcon aria-hidden="true" className="size-4 shrink-0 text-destructive" />
      ) : (
        <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0 text-success" />
      )}
      <span className="flex-1 text-sm">{label}</span>
      <ChevronDownIcon aria-hidden="true" className={cn("size-4 text-muted-foreground motion-safe:transition-transform", !folded && "rotate-180")} />
    </button>
  );
}

interface StepListProps {
  steps: RunStep[];
  runKey: number;
  /** The index of the step running now, if one is. */
  liveIndex: number | null;
  failedId?: string;
  openId: string | null;
  onToggle: (id: string) => void;
}

export function StepList({ steps, runKey, liveIndex, failedId, openId, onToggle }: StepListProps) {
  const reduceMotion = useReducedMotion();
  return (
    <ol aria-label="Steps" className="flex flex-col">
      <AnimatePresence initial={false}>
        {steps.map((step, index) => (
          <motion.li
            key={`${runKey}-${step.id}`}
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            transition={reduceMotion ? INSTANT : { height: SPRING_DEFAULT, opacity: BASE }}
            className="overflow-hidden"
          >
            <StepRow
              step={step}
              live={index === liveIndex}
              failure={step.id === failedId ? TEST_FAILURE : undefined}
              open={openId === step.id}
              onToggle={() => onToggle(step.id)}
            />
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}

export function FailedNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 px-4 py-3">
      <p className="text-sm">
        <span className="font-medium">2 tests failed.</span> The change is written and kept on the branch; nothing was opened for review.
      </p>
      <Button variant="outline" onClick={onRetry} className="pointer-coarse:h-11">
        <RotateCwIcon aria-hidden="true" />
        Run the tests again
      </Button>
    </div>
  );
}

export function RejectedNotice({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
      <p className="text-sm text-muted-foreground">Change rejected. Nothing was written.</p>
      <Button variant="outline" onClick={onStart} className="pointer-coarse:h-11">
        <RotateCwIcon aria-hidden="true" />
        Start again
      </Button>
    </div>
  );
}

/** What the run produced, and the next step: opening a pull request. */
export function RunResult({ pullRequest, onOpenPullRequest }: { pullRequest: boolean; onOpenPullRequest: () => void }) {
  return (
    <section aria-label="Result" className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <dl className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Files changed</dt>
          <dd className="text-lg font-medium tabular-nums">{DIFF.length}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Lines</dt>
          <dd className="text-lg font-medium tabular-nums">
            +{ADDED} -{REMOVED}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Checks</dt>
          <dd className="flex items-baseline gap-1 text-lg font-medium whitespace-nowrap tabular-nums">
            <CheckIcon aria-hidden="true" className="size-4 shrink-0 self-center text-success" />
            18 <span className="text-sm font-normal text-muted-foreground">of 18</span>
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">
          {pullRequest ? "Pull request 12 is open for review." : "Ready on the branch due-dates."}
        </p>
        {pullRequest ? (
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <CheckIcon aria-hidden="true" className="size-4 text-success" />
            Pull request opened
          </p>
        ) : (
          <Button onClick={onOpenPullRequest} className="pointer-coarse:h-11">
            <GitPullRequestIcon aria-hidden="true" />
            Open pull request
          </Button>
        )}
      </div>
    </section>
  );
}
