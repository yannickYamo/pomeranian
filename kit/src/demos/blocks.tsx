// The proven blocks on the kit page, each opened in every state it can be in.
import { useEffect, useState } from "react";

import { AgentRun, type RunPhase } from "@/components/blocks/agent-run/agent-run";
import { LONG_TASK } from "@/components/blocks/agent-run/data";
import { MetricsDashboard, type DashboardState } from "@/components/blocks/metrics-dashboard/metrics-dashboard";
import { LONG_SAVED, SAVED } from "@/components/blocks/settings-page/data";
import { SettingsPage } from "@/components/blocks/settings-page/settings-page";

import { Part, SampleStates } from "../part";

type AgentSample = "empty" | "working" | "review" | "failed" | "rejected" | "done" | "long";

const AGENT_SAMPLES: { value: AgentSample; label: string }[] = [
  { value: "empty", label: "Empty" },
  { value: "working", label: "Running" },
  { value: "review", label: "Review" },
  { value: "failed", label: "Failed" },
  { value: "rejected", label: "Rejected" },
  { value: "done", label: "Done" },
  { value: "long", label: "Long content" },
];

export function AgentRunPart() {
  const [sample, setSample] = useState<AgentSample>("review");
  const [round, setRound] = useState(0);
  const phase: RunPhase = sample === "long" ? "review" : sample;
  return (
    <Part id="agent-run" title="Agent run">
      <SampleStates
        id="agent"
        states={AGENT_SAMPLES}
        value={sample}
        onChange={(next) => {
          setSample(next);
          setRound((value) => value + 1);
        }}
      />
      <div id="agent-block">
        <AgentRun key={round} initialPhase={phase} task={sample === "long" ? LONG_TASK : undefined} />
      </div>
    </Part>
  );
}

const METRIC_SAMPLES: { value: DashboardState; label: string }[] = [
  { value: "loaded", label: "Loaded" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
  { value: "long", label: "Long content" },
];

export function MetricsPart() {
  const [state, setState] = useState<DashboardState>("loaded");
  const [next, setNext] = useState<DashboardState | null>(null);

  // A retry loads for a moment, then lands on the figures.
  useEffect(() => {
    if (state !== "loading" || !next) return;
    const timer = window.setTimeout(() => {
      setState(next);
      setNext(null);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [state, next]);

  return (
    <Part id="metrics" title="Metrics dashboard">
      <SampleStates
        id="metrics"
        states={METRIC_SAMPLES}
        value={state}
        onChange={(value) => {
          setNext(null);
          setState(value);
        }}
      />
      <div id="metrics-block" tabIndex={-1} className="outline-none">
        <MetricsDashboard
          state={state}
          onRetry={() => {
            setNext("loaded");
            setState("loading");
            // The retry button goes away with the error: focus stays in the block, not on the page.
            document.getElementById("metrics-block")?.focus();
          }}
        />
      </div>
    </Part>
  );
}

type SettingsSample = "default" | "long" | "fails";

const SETTINGS_SAMPLES: { value: SettingsSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "long", label: "Long content" },
  { value: "fails", label: "Next save fails" },
];

export function SettingsPart() {
  const [sample, setSample] = useState<SettingsSample>("default");
  const [round, setRound] = useState(0);
  return (
    <Part id="settings" title="Settings page">
      <SampleStates
        id="settings"
        states={SETTINGS_SAMPLES}
        value={sample}
        onChange={(next) => {
          setSample(next);
          setRound((value) => value + 1);
        }}
      />
      <SettingsPage key={round} initial={sample === "long" ? LONG_SAVED : SAVED} failNextSave={sample === "fails"} />
    </Part>
  );
}
