// From better-design (MIT), adapted for the Pomeranian kit. Changes: neutral sample data;
// theme inks for every status; steps enter on --spring-default with a --dur-base fade; the
// elapsed time is the sum of the steps' own times (no 1 s ticking interval); the run sits in
// a fixed-height pane that follows the newest step, so folding the steps at the end no
// longer shifts the page (it measured 0.2 to 0.58 of layout shift); two states the
// source lacked, empty (no run yet) and failed (a step failed, the change kept, a retry);
// and the block can open in any state, so a page can show each one.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon, CircleCheckIcon, CircleXIcon, GitBranchIcon, GitPullRequestIcon, RotateCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BASE, INSTANT, SPRING_DEFAULT } from "@/lib/motion";

import { BlockFrame } from "../shared/block-frame";
import { formatSeconds } from "../shared/format";
import { Reveal } from "../shared/reveal";
import { count, DIFF, PLAN_STEPS, STEPS, TASK, TEST_FAILURE, TEST_STEP, type RunTask } from "./data";
import { DiffReview } from "./diff-review";
import { StepRow } from "./step-row";

/** Where the run is. */
export type RunPhase = "empty" | "working" | "review" | "writing" | "failed" | "done" | "rejected";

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

/** How many steps have finished when the block opens in a given phase. */
const DONE_AT: Record<RunPhase, number> = {
  empty: 0,
  working: 0,
  review: PLAN_STEPS,
  writing: PLAN_STEPS,
  failed: TEST_STEP + 1,
  done: STEPS.length,
  rejected: PLAN_STEPS,
};

const ADDED = DIFF.reduce((total, file) => total + count(file, "add"), 0);
const REMOVED = DIFF.reduce((total, file) => total + count(file, "del"), 0);

export interface AgentRunProps {
  /** The phase the block opens in. A page showing one live run leaves it at "working". */
  initialPhase?: RunPhase;
  task?: RunTask;
  /** Set to make the next test run fail, as the failed state does. */
  failTests?: boolean;
  className?: string;
}

/**
 * One card that follows a coding agent through a task. Steps stream in, the live verb
 * shimmers, and each finished step opens to its input and output. The agent stops on its
 * change for a person to approve, then writes, tests and folds its steps into one line
 * beside the result.
 */
export function AgentRun({ initialPhase = "working", task = TASK, failTests = initialPhase === "failed", className }: AgentRunProps) {
  const titleId = useId();
  const stepsId = useId();
  const reduceMotion = useReducedMotion();
  const [runKey, setRunKey] = useState(0);
  const [phase, setPhase] = useState<RunPhase>(initialPhase);
  const [done, setDone] = useState(DONE_AT[initialPhase]);
  const [failing, setFailing] = useState(failTests);
  const [openId, setOpenId] = useState<string | null>(null);
  const [folded, setFolded] = useState(true);
  // The steps fold by themselves when the run ends; only a fold the person pressed for animates.
  const [pressedFold, setPressedFold] = useState(false);
  const [pullRequest, setPullRequest] = useState(false);
  // The control a person pressed often goes away with the phase; focus stays in the run.
  const body = useRef<HTMLDivElement>(null);
  const keepFocus = () => body.current?.focus({ preventScroll: true });

  // The run lives in a pane of fixed height, so a run that grows or folds never moves the page
  // around it. The pane follows the newest step, as a log does.
  useEffect(() => {
    const pane = body.current;
    if (pane) pane.scrollTop = pane.scrollHeight;
  }, [phase, done]);

  const active = phase === "working" || phase === "writing";
  const current = active ? STEPS[done] : undefined;

  // Whenever the agent stops working, its steps fold into one line, so what it stopped for
  // (the change to approve, the failure, the result) leads. They are one press away.
  const [lastPhase, setLastPhase] = useState(phase);
  if (phase !== lastPhase) {
    setLastPhase(phase);
    // An exiting region keeps the props of its last render, so the press is forgotten on every
    // phase change, before any fold the person did not ask for.
    setPressedFold(false);
    if (!active) setFolded(true);
  }
  const elapsed = STEPS.slice(0, done).reduce((total, step) => total + step.duration, 0);

  useEffect(() => {
    if (!current) return;
    const id = window.setTimeout(() => {
      const next = done + 1;
      setDone(next);
      if (phase === "working" && next >= PLAN_STEPS) setPhase("review");
      else if (failing && next === TEST_STEP + 1) setPhase("failed");
      else if (next >= STEPS.length) setPhase("done");
    }, current.duration);
    return () => window.clearTimeout(id);
  }, [current, done, phase, failing]);

  const start = () => {
    setRunKey((key) => key + 1);
    setPhase("working");
    setDone(0);
    setOpenId(null);
    setFolded(true);
    setPressedFold(false);
    setPullRequest(false);
    keepFocus();
  };

  // The retry runs the tests again from the step that failed; the written files are kept.
  const retry = () => {
    setFailing(false);
    setDone(TEST_STEP);
    setOpenId(null);
    setPhase("writing");
    keepFocus();
  };

  const visible = STEPS.slice(0, current ? done + 1 : done);
  const showSteps = active || !folded;
  const ran = phase === "failed" ? `Ran ${done} steps in ${formatSeconds(elapsed)}, 1 failed` : `Ran ${done} steps in ${formatSeconds(elapsed)}`;
  const failedId = phase === "failed" ? STEPS[TEST_STEP]?.id : undefined;

  return (
    <BlockFrame aria-labelledby={titleId} aria-busy={active || undefined} className={className}>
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
          <Button variant="ghost" size="icon" aria-label="Restart the run" onClick={start} className="pointer-coarse:size-11">
            <RotateCwIcon aria-hidden="true" />
          </Button>
        ) : null}
      </header>

      {/* A scrolling pane the keyboard can reach and scroll. */}
      <div
        ref={body}
        tabIndex={0}
        role="region"
        aria-label="Run"
        className="flex h-120 flex-col gap-3 overflow-y-auto p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {phase === "empty" ? (
          <div className="flex flex-col items-start gap-3 px-1 py-2">
            <p className="text-sm font-medium">No run yet</p>
            <p className="text-sm text-muted-foreground">The agent plans the change, shows it to you before writing anything, then runs the tests.</p>
            <Button onClick={start} className="pointer-coarse:h-11">
              Start the run
            </Button>
          </div>
        ) : null}

        {!active && phase !== "empty" ? (
          <button
            type="button"
            aria-expanded={!folded}
            aria-controls={stepsId}
            onClick={() => {
              setPressedFold(true);
              setFolded(!folded);
            }}
            className="flex min-h-11 w-full shrink-0 cursor-pointer items-center gap-3 rounded-lg px-2 text-left outline-none motion-safe:transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {phase === "failed" ? (
              <CircleXIcon aria-hidden="true" className="size-4 shrink-0 text-destructive" />
            ) : (
              <CircleCheckIcon aria-hidden="true" className="size-4 shrink-0 text-success" />
            )}
            <span className="flex-1 text-sm">{ran}</span>
            <ChevronDownIcon aria-hidden="true" className={cn("size-4 text-muted-foreground motion-safe:transition-transform", !folded && "rotate-180")} />
          </button>
        ) : null}

        {phase !== "empty" ? (
          <Reveal open={showSteps} id={stepsId} animate={pressedFold}>
            <ol aria-label="Steps" className="flex flex-col">
              <AnimatePresence initial={false}>
                {visible.map((step, index) => (
                  <motion.li
                    key={`${runKey}-${step.id}`}
                    initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    transition={reduceMotion ? INSTANT : { height: SPRING_DEFAULT, opacity: BASE }}
                    className="overflow-hidden"
                  >
                    <StepRow
                      step={step}
                      live={active && index === done}
                      failure={step.id === failedId ? TEST_FAILURE : undefined}
                      open={openId === step.id}
                      onToggle={() => setOpenId(openId === step.id ? null : step.id)}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          </Reveal>
        ) : null}

        {phase === "review" ? (
          <DiffReview
            files={DIFF}
            onApprove={() => {
              setPhase("writing");
              keepFocus();
            }}
            onReject={() => {
              setPhase("rejected");
              keepFocus();
            }}
          />
        ) : null}

        {phase === "failed" ? (
          <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 px-4 py-3">
            <p className="text-sm">
              <span className="font-medium">2 tests failed.</span> The change is written and kept on the branch; nothing was opened for review.
            </p>
            <Button variant="outline" onClick={retry} className="pointer-coarse:h-11">
              <RotateCwIcon aria-hidden="true" />
              Run the tests again
            </Button>
          </div>
        ) : null}

        {phase === "rejected" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
            <p className="text-sm text-muted-foreground">Change rejected. Nothing was written.</p>
            <Button variant="outline" onClick={start} className="pointer-coarse:h-11">
              <RotateCwIcon aria-hidden="true" />
              Start again
            </Button>
          </div>
        ) : null}

        {phase === "done" ? (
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
                <Button onClick={() => {
                    setPullRequest(true);
                    keepFocus();
                  }} className="pointer-coarse:h-11">
                  <GitPullRequestIcon aria-hidden="true" />
                  Open pull request
                </Button>
              )}
            </div>
          </section>
        ) : null}
      </div>
    </BlockFrame>
  );
}
