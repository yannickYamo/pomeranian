// The micro-interactions on the kit page, each in every state it can be in.
import { useState } from "react";

import { HoldToConfirmButton } from "@/components/motion/hold-to-confirm";
import { NumberTicker } from "@/components/motion/number-ticker";
import { SegmentedControl } from "@/components/motion/segmented-control";
import { StatusBadge, type BadgeStatus } from "@/components/motion/status-badge";
import { SubmitButton } from "@/components/motion/submit-button";
import { UndoButton } from "@/components/motion/undo-button";
import { Button } from "@/components/ui/button";

import { Part } from "../part";

/** Resolves after `ms`, or later while the page holds it (`data-hold-pending` on the root), so a test can measure the pending state. */
const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    const done = () => (document.documentElement.dataset.holdPending === undefined ? resolve() : window.setTimeout(done, 50));
    window.setTimeout(done, ms);
  });

export function NumberTickerPart() {
  const [open, setOpen] = useState(42);
  return (
    <Part id="ticker" title="Number ticker">
      <div className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">Open tasks</span>
        <span className="text-3xl font-medium tracking-tight [overflow-wrap:anywhere]">
          <NumberTicker id="ticker-value" value={open} />
        </span>
        <p className="min-h-5 text-sm text-muted-foreground">{open === 0 ? "Nothing open. New tasks show up in this count." : ""}</p>
        {/* The rolling digits are for the eye: the new count is said once, here. */}
        <p role="status" className="sr-only">
          {new Intl.NumberFormat().format(open)} {new Intl.PluralRules().select(open) === "one" ? "open task" : "open tasks"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button id="ticker-add" variant="outline" onClick={() => setOpen((value) => value + 128)}>
          Add 128
        </Button>
        <Button id="ticker-large" variant="outline" onClick={() => setOpen(9_876_543_210)}>
          A very large count
        </Button>
        <Button id="ticker-zero" variant="outline" onClick={() => setOpen(0)}>
          None open
        </Button>
      </div>
    </Part>
  );
}

export function SubmitPart() {
  return (
    <Part id="submit" title="Submit button">
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton id="submit-ok" onSubmit={() => wait(900)} successLabel="Published">
          Publish
        </SubmitButton>
        <SubmitButton
          id="submit-fail"
          onSubmit={() => wait(900).then(() => Promise.reject(new Error("offline")))}
          failureMessage="The sync did not finish. Nothing was lost. Try again."
        >
          Sync now
        </SubmitButton>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton onSubmit={() => undefined} disabled aria-describedby="submit-disabled-why">
          Publish
        </SubmitButton>
        <p id="submit-disabled-why" className="text-sm text-muted-foreground">
          Unavailable: this project is archived.
        </p>
      </div>
    </Part>
  );
}

export function UndoPart() {
  const [note, setNote] = useState("");
  return (
    <Part id="undo" title="Undo button">
      <div className="flex flex-wrap items-center gap-3">
        <UndoButton
          id="undo-archive"
          duration={4000}
          onAction={() => setNote("Task archived. Undo is open for a few seconds.")}
          onUndo={() => setNote("Archive undone. The task is back in the list.")}
          onCommit={() => setNote("Task archived.")}
        >
          Archive task
        </UndoButton>
        <p className="min-h-5 text-sm text-muted-foreground">{note}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <UndoButton onAction={() => undefined} onUndo={() => undefined} disabled aria-describedby="undo-disabled-why">
          Archive task
        </UndoButton>
        <p id="undo-disabled-why" className="text-sm text-muted-foreground">
          Unavailable: no task is selected.
        </p>
      </div>
    </Part>
  );
}

export function HoldPart() {
  const [note, setNote] = useState("");
  return (
    <Part id="hold" title="Hold to confirm">
      <p className="text-sm text-muted-foreground">Only for what cannot be undone. Anything reversible runs at once and offers Undo.</p>
      <div className="flex flex-wrap items-center gap-3">
        <HoldToConfirmButton id="hold-delete" onConfirm={() => setNote("Project deleted.")} confirmedContent="Deleted">
          Hold to delete the project
        </HoldToConfirmButton>
        <p role="status" className="min-h-5 text-sm text-muted-foreground">
          {note}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <HoldToConfirmButton onConfirm={() => undefined} disabled aria-describedby="hold-disabled-why">
          Hold to delete the project
        </HoldToConfirmButton>
        <p id="hold-disabled-why" className="text-sm text-muted-foreground">
          Unavailable: only the project's owner can delete it.
        </p>
      </div>
    </Part>
  );
}

export function StatusBadgePart() {
  const [sync, setSync] = useState<BadgeStatus>("idle");
  const label = { idle: "Not synced", pending: "Syncing", success: "Synced", failure: "Sync failed" }[sync];
  const run = (fail: boolean) => {
    setSync("pending");
    window.setTimeout(() => setSync(fail ? "failure" : "success"), 900);
  };
  return (
    <Part id="badge" title="Status badge">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge id="badge-live" status={sync}>
          {label}
        </StatusBadge>
        <Button id="badge-run" variant="outline" onClick={() => run(false)} disabled={sync === "pending"} focusableWhenDisabled>
          Sync
        </Button>
        <Button id="badge-fail" variant="outline" onClick={() => run(true)} disabled={sync === "pending"} focusableWhenDisabled>
          Sync, and fail
        </Button>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <StatusBadge status="idle" announce={false}>
          Draft
        </StatusBadge>
        <StatusBadge status="success" announce={false}>
          Exported
        </StatusBadge>
        <StatusBadge status="failure" announce={false}>
          Export failed
        </StatusBadge>
        <StatusBadge status="success" announce={false} title="Exported 1,204 tasks from every project in the workspace to the shared archive folder">
          Exported 1,204 tasks from every project in the workspace to the shared archive folder
        </StatusBadge>
      </div>
    </Part>
  );
}

type View = "board" | "list" | "calendar" | "timeline";

export function SegmentedPart() {
  const [view, setView] = useState<View>("board");
  return (
    <Part id="segmented" title="Segmented control">
      <div className="flex flex-col gap-2">
        <SegmentedControl<View>
          id="segmented-view"
          aria-label="View"
          aria-describedby="segmented-why"
          value={view}
          onValueChange={setView}
          options={[
            { value: "board", label: "Board" },
            { value: "list", label: "List" },
            { value: "calendar", label: "Calendar" },
            { value: "timeline", label: "Timeline", disabled: true },
          ]}
        />
        <p id="segmented-why" className="text-sm text-muted-foreground">
          Timeline is unavailable until two tasks have dates.
        </p>
      </div>
      <p role="status" className="text-sm">
        Showing the {view} view.
      </p>
    </Part>
  );
}
