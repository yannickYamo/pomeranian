import { useEffect, useRef, useState } from "react";

import { PLAN_STEPS, STEPS, TEST_STEP } from "./data";

/** Where the run is. */
export type RunPhase = "empty" | "working" | "review" | "writing" | "failed" | "done" | "rejected";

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

/**
 * Whenever the agent stops working, its steps fold into one line, so what it stopped for
 * (the change to approve, the failure, the result) leads. They are one press away.
 */
function useStepFold(phase: RunPhase, active: boolean) {
  const [folded, setFolded] = useState(true);
  // The steps fold by themselves when the run ends; only a fold the person pressed for animates.
  const [pressedFold, setPressedFold] = useState(false);
  const [lastPhase, setLastPhase] = useState(phase);
  // A fold the person did not press for leaves in the same frame as what replaces it: the steps'
  // region is drawn afresh, with no exit to wait on, or the result would appear below the steps
  // for a frame and then jump up (a layout shift).
  const [foldKey, setFoldKey] = useState(0);
  if (phase !== lastPhase) {
    setLastPhase(phase);
    // An exiting region keeps the props of its last render, so the press is forgotten on every
    // phase change, before any fold the person did not ask for.
    setPressedFold(false);
    if (!active) {
      setFolded(true);
      setFoldKey((key) => key + 1);
    }
  }

  return {
    folded,
    foldKey,
    pressedFold,
    toggleFold: () => {
      setPressedFold(true);
      setFolded(!folded);
    },
    /** A new run starts folded, with no press remembered. */
    resetFold: () => {
      setFolded(true);
      setPressedFold(false);
    },
  };
}

/**
 * The run's clock: each step finishes after its own duration, the agent stops for review
 * after planning and on a failed test, and its steps fold whenever it stops working.
 */
export function useAgentRun(initialPhase: RunPhase, failTests: boolean) {
  const [runKey, setRunKey] = useState(0);
  const [phase, setPhase] = useState<RunPhase>(initialPhase);
  const [done, setDone] = useState(DONE_AT[initialPhase]);
  const [failing, setFailing] = useState(failTests);
  const [openId, setOpenId] = useState<string | null>(null);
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
  const { resetFold, ...fold } = useStepFold(phase, active);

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
    resetFold();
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

  const moveTo = (next: RunPhase) => {
    setPhase(next);
    keepFocus();
  };

  return {
    body,
    runKey,
    phase,
    done,
    active,
    current,
    openId,
    toggleStep: (id: string) => setOpenId(openId === id ? null : id),
    ...fold,
    pullRequest,
    openPullRequest: () => {
      setPullRequest(true);
      keepFocus();
    },
    start,
    retry,
    approve: () => moveTo("writing"),
    reject: () => moveTo("rejected"),
  };
}
