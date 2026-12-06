// The proven blocks on the kit page, each opened in every state it can be in.
import { useEffect, useMemo, useState } from "react";

import { AgentRun, type RunPhase } from "@/components/blocks/agent-run/agent-run";
import { LONG_TASK } from "@/components/blocks/agent-run/data";
import { INVOICE_COLUMNS, INVOICE_NOUN, INVOICES, LONG_INVOICES, type Sort } from "@/components/blocks/data-table/data";
import { DataTable } from "@/components/blocks/data-table/data-table";
import { MetricsDashboard, type DashboardState } from "@/components/blocks/metrics-dashboard/metrics-dashboard";
import { LONG_SAVED, SAVED, type SaveProblem, type SaveResult, type SaveSettings } from "@/components/blocks/settings-page/data";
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

type SettingsSample = "default" | "long" | "fails" | "signed-out" | "offline" | "conflict" | "draft" | "draft-theirs";

const SETTINGS_SAMPLES: { value: SettingsSample; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "long", label: "Long content" },
  { value: "fails", label: "Next save fails" },
  { value: "signed-out", label: "Signed out on save" },
  { value: "offline", label: "Offline on save" },
  { value: "conflict", label: "Edit conflict" },
  { value: "draft", label: "Draft kept" },
  { value: "draft-theirs", label: "Draft, changed meanwhile" },
];

/** The account after someone else saved a new name, for a draft opened again later. */
const SAVED_BY_THEM = { ...SAVED, name: "Workspace Admin" };
const SETTINGS_INITIAL: Partial<Record<SettingsSample, typeof SAVED>> = { long: LONG_SAVED, "draft-theirs": SAVED_BY_THEM };

/** What the first save of each sample comes back with; every save after it succeeds. */
const FIRST_SAVE: Partial<Record<SettingsSample, SaveProblem>> = {
  fails: { reason: "failed" },
  "signed-out": { reason: "signed-out" },
  offline: { reason: "offline" },
  conflict: { reason: "conflict", theirs: { name: "Workspace Admin" } },
};

/** A save for the sample: the outcome the sample forces once, then saved. */
function sampleSave(sample: SettingsSample, sent: (name: string) => void): SaveSettings {
  let problem = FIRST_SAVE[sample];
  return (form) => {
    sent(form.name);
    const result: SaveResult = problem ? { ok: false, ...problem } : { ok: true };
    problem = undefined;
    // A plain failure throws, as a request that never reached the server does.
    const settle = (resolve: (value: SaveResult) => void, reject: (reason: Error) => void) => (!result.ok && result.reason === "failed" ? reject(new Error("no answer")) : resolve(result));
    return new Promise((resolve, reject) => window.setTimeout(() => settle(resolve, reject), 900));
  };
}

export function SettingsPart() {
  const [sample, setSample] = useState<SettingsSample>("default");
  const [round, setRound] = useState(0);
  // A fresh save for each press of a sample, so its forced outcome comes once more.
  // What each save was sent, shown to the walk: how many went, and the name in the last one.
  const [sent, setSent] = useState<string[]>([]);
  const save = useMemo(() => sampleSave(sample, (name) => setSent((now) => [...now, name])), [sample, round]);
  return (
    <Part id="settings" title="Settings page">
      <SampleStates
        id="settings"
        states={SETTINGS_SAMPLES}
        value={sample}
        onChange={(next) => {
          setSample(next);
          setRound((value) => value + 1);
          setSent([]);
        }}
      />
      <div id="settings-block" data-saves={sent.length} data-sent-name={sent.at(-1) ?? ""}>
        <SettingsPage key={round} initial={SETTINGS_INITIAL[sample] ?? SAVED} save={save} draftKey={sample.startsWith("draft") ? "kit-settings-draft" : undefined} />
      </div>
    </Part>
  );
}

type TableSample = "loaded" | "loading" | "empty" | "error" | "stale" | "long" | "one";

const TABLE_SAMPLES: { value: TableSample; label: string }[] = [
  { value: "loaded", label: "Loaded" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
  { value: "stale", label: "Refresh failed" },
  { value: "long", label: "Long content" },
  { value: "one", label: "One row" },
];

// A first load that fails has no rows to keep; a refresh that fails keeps the ones on screen.
const TABLE_ROWS = { loaded: INVOICES, loading: INVOICES, error: [], stale: INVOICES, empty: [], long: LONG_INVOICES, one: INVOICES.slice(0, 1) };

export function DataTablePart() {
  const [sample, setSample] = useState<TableSample>("loaded");
  const [retrying, setRetrying] = useState(false);
  const [round, setRound] = useState(0);
  // The sort is held here, as a page would hold it in its URL.
  const [sort, setSort] = useState<Sort | null>(null);
  // The archives made final, shown to the walk.
  const [archived, setArchived] = useState<string[]>([]);

  // A retry loads for a moment, then lands on the rows.
  useEffect(() => {
    if (!retrying) return;
    const timer = window.setTimeout(() => {
      setRetrying(false);
      setSample("loaded");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [retrying]);

  const state = retrying || sample === "loading" ? "loading" : sample === "error" || sample === "stale" ? "error" : "ready";
  return (
    <Part id="data-table" title="Data table">
      <SampleStates
        id="table"
        states={TABLE_SAMPLES}
        value={sample}
        onChange={(next) => {
          setRetrying(false);
          setSample(next);
          setRound((value) => value + 1);
        }}
      />
      <div id="table-block" data-archived={archived.join(" ")}>
        <DataTable
          key={round}
          title="Invoices"
          description="Every invoice this workspace has sent"
          columns={INVOICE_COLUMNS}
          rows={TABLE_ROWS[sample]}
          noun={INVOICE_NOUN}
          state={state}
          sort={sort}
          onSortChange={setSort}
          onArchive={(ids) => setArchived((now) => [...now, ...ids])}
          onRetry={() => setRetrying(true)}
          emptyHint="An invoice shows up here as soon as it is sent."
          emptyAction={{ label: "Show the sample invoices", onPress: () => setSample("loaded") }}
        />
      </div>
    </Part>
  );
}
