// From better-design (MIT), adapted for the Pomeranian kit. Changes: neutral sample data;
// theme inks for every status; steps enter on --spring-default with a --dur-base fade; the
// elapsed time is the sum of the steps' own times (no 1 s ticking interval); the run sits in
// a fixed-height pane that follows the newest step, so folding the steps at the end no
// longer shifts the page (it measured 0.2 to 0.58 of layout shift); two states the
// source lacked, empty (no run yet) and failed (a step failed, the change kept, a retry);
// and the block can open in any state, so a page can show each one.
import { useId } from "react";

import { BlockFrame } from "../shared/block-frame";
import { formatSeconds } from "../shared/format";
import { Reveal } from "../shared/reveal";
import { DIFF, STEPS, TASK, TEST_STEP, type RunTask } from "./data";
import { DiffReview } from "./diff-review";
import { EmptyRun, FailedNotice, FoldToggle, RejectedNotice, RunHeader, RunResult, StepList } from "./run-parts";
import { type RunPhase, useAgentRun } from "./use-agent-run";

export type { RunPhase };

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
  const run = useAgentRun(initialPhase, failTests);
  const { phase, done, active } = run;

  const elapsed = STEPS.slice(0, done).reduce((total, step) => total + step.duration, 0);
  const visible = STEPS.slice(0, run.current ? done + 1 : done);
  const showSteps = active || !run.folded;
  const ran = phase === "failed" ? `Ran ${done} steps in ${formatSeconds(elapsed)}, 1 failed` : `Ran ${done} steps in ${formatSeconds(elapsed)}`;
  const failedId = phase === "failed" ? STEPS[TEST_STEP]?.id : undefined;

  return (
    <BlockFrame aria-labelledby={titleId} className={className}>
      <RunHeader titleId={titleId} task={task} phase={phase} elapsed={elapsed} onRestart={run.start} />

      {/* A scrolling pane the keyboard can reach and scroll. */}
      <div
        ref={run.body}
        tabIndex={0}
        role="region"
        aria-label="Run"
        className="flex h-120 flex-col gap-3 overflow-y-auto p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {phase === "empty" ? <EmptyRun onStart={run.start} /> : null}
        {!active && phase !== "empty" ? <FoldToggle failed={phase === "failed"} folded={run.folded} stepsId={stepsId} label={ran} onToggle={run.toggleFold} /> : null}
        {phase !== "empty" ? (
          <Reveal key={run.foldKey} open={showSteps} id={stepsId} animate={run.pressedFold}>
            <StepList steps={visible} runKey={run.runKey} liveIndex={active ? done : null} failedId={failedId} openId={run.openId} onToggle={run.toggleStep} />
          </Reveal>
        ) : null}
        {phase === "review" ? <DiffReview files={DIFF} onApprove={run.approve} onReject={run.reject} /> : null}
        {phase === "failed" ? <FailedNotice onRetry={run.retry} /> : null}
        {phase === "rejected" ? <RejectedNotice onStart={run.start} /> : null}
        {phase === "done" ? <RunResult pullRequest={run.pullRequest} onOpenPullRequest={run.openPullRequest} /> : null}
      </div>
    </BlockFrame>
  );
}
