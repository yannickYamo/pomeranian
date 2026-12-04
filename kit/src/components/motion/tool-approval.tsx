// From better-design (MIT), adapted for the Pomeranian kit: no blur, the resize on
// --spring-default, the face swap on --dur-press, the kit's radius, and 44 px targets on
// touch. The Allow keeps its few seconds of undo: undo over a confirm.
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithoutRef, type ReactNode, type RefObject, useEffect, useId, useRef, useState } from "react";
import { CircleCheckIcon, CircleMinusIcon, SparkleIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { FADE, INSTANT, SPRING_DEFAULT, SWAP } from "@/lib/motion";

/** What the person decided. `pending` means the card still asks. */
export type ToolDecision = "pending" | "allowed" | "denied";

/** Props for an approval card. Pass `decision` to control it, or `defaultDecision` to let it hold its own state. */
export type ToolApprovalProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> & {
  /** The one action, as a plain sentence: "Move 3 tasks to the archive". */
  action: string;
  /** What will happen, in enough detail to decide: what, where, how many. */
  details?: ReactNode;
  decision?: ToolDecision;
  defaultDecision?: ToolDecision;
  onDecisionChange?: (decision: ToolDecision) => void;
  /** Runs when the undo time is over. Start the real action here, not on the click, or Undo undoes nothing. */
  onAllow?: () => void;
  onDeny?: () => void;
  /** Seconds the person can take an Allow back. */
  undoSeconds?: number;
};

const BUTTON = cn(
  "relative inline-flex h-9 cursor-pointer touch-manipulation items-center justify-center rounded-lg px-4 text-sm font-medium outline-none",
  // The pseudo-element grows the hit area to 44px tall.
  "before:absolute before:inset-x-0 before:-inset-y-1",
  "motion-safe:transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
);

/** The height of a node's content, followed as it changes; null until first measured. */
function useContentHeight(inner: RefObject<HTMLDivElement | null>) {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const node = inner.current;
    if (!node || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [inner]);
  return height;
}

/**
 * An Allow's undo window. `open(true)` starts it; when the time is over `onAllow` runs. An
 * Allow still inside its window is carried out even if the card leaves first.
 */
function useAllowWindow(allowed: boolean, undoSeconds: number, onAllow: (() => void) | undefined, beforeAllow: () => void) {
  // Undo exists only for an Allow made here, in this visit, and only until the time runs out.
  const [undoable, setUndoable] = useState(false);
  const allowPending = useRef(false);
  const onAllowRef = useRef(onAllow);
  const beforeAllowRef = useRef(beforeAllow);
  useEffect(() => {
    onAllowRef.current = onAllow;
    beforeAllowRef.current = beforeAllow;
  });

  useEffect(
    () => () => {
      if (allowPending.current) onAllowRef.current?.();
    },
    [],
  );

  useEffect(() => {
    if (!undoable || !allowed) return;
    const timer = window.setTimeout(() => {
      beforeAllowRef.current();
      setUndoable(false);
      allowPending.current = false;
      onAllowRef.current?.();
    }, undoSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [allowed, undoable, undoSeconds]);

  const open = (yes: boolean) => {
    setUndoable(yes);
    allowPending.current = yes;
  };
  return { undoable, open };
}

function AskFace({ titleId, action, details, allowButton, onDecide }: { titleId: string; action: string; details: ReactNode; allowButton: RefObject<HTMLButtonElement | null>; onDecide: (next: ToolDecision) => void }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduceMotion ? FADE : SWAP} className="flex flex-col gap-3 p-4">
      <p id={titleId} className="leading-5 font-medium [overflow-wrap:anywhere]">
        {action}
      </p>
      {details && <div className="rounded-lg bg-muted px-3 py-2 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">{details}</div>}
      <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-3">
        {/* The spark and these words mark the request as the assistant's, not the person's own. */}
        <p className="mr-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <SparkleIcon aria-hidden="true" className="size-3.5" />
          Asked by the assistant
        </p>
        {/* The two choices wrap as a pair, so a narrow card never strands Allow on a line of its own. */}
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => onDecide("denied")} className={cn(BUTTON, "border border-border bg-background hover:bg-muted")}>
            Deny
          </button>
          <button ref={allowButton} type="button" onClick={() => onDecide("allowed")} className={cn(BUTTON, "bg-primary text-primary-foreground hover:bg-primary/85")}>
            Allow
          </button>
        </div>
      </div>
    </motion.div>
  );
}

interface DecidedFaceProps {
  titleId: string;
  action: string;
  allowed: boolean;
  showUndo: boolean;
  undoSeconds: number;
  summary: RefObject<HTMLDivElement | null>;
  undoButton: RefObject<HTMLButtonElement | null>;
  onUndo: () => void;
}

function DecidedFace({ titleId, action, allowed, showUndo, undoSeconds, summary, undoButton, onUndo }: DecidedFaceProps) {
  const reduceMotion = useReducedMotion();
  const Glyph = allowed ? CircleCheckIcon : CircleMinusIcon;
  return (
    <motion.div key="decided" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduceMotion ? FADE : SWAP} className="flex min-h-12 items-center gap-2.5 px-4 py-1">
      <Glyph aria-hidden="true" className={cn("size-4 shrink-0", allowed ? "text-success" : "text-muted-foreground")} />
      {/* A div, not a paragraph: a host style that sets how paragraphs wrap would undo the one-line cut. */}
      <div ref={summary} tabIndex={-1} title={action} className="-mx-1 min-w-0 flex-1 truncate rounded-sm px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span className="font-medium">{allowed ? "Allowed" : "Denied"}</span>
        <span id={titleId} className="text-muted-foreground">
          {`: ${action}`}
        </span>
      </div>
      {showUndo && (
        <button ref={undoButton} type="button" onClick={onUndo} className={cn(BUTTON, "shrink-0 border border-border bg-background px-3 hover:bg-muted")}>
          Undo
          {!reduceMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              // Linear, because the line stands for the time left.
              transition={{ duration: undoSeconds, ease: "linear" }}
              className="absolute inset-x-3 bottom-1 h-0.5 origin-left rounded-full bg-foreground/40"
            />
          )}
        </button>
      )}
    </motion.div>
  );
}

/**
 * Asks the person to allow one action an agent wants to take. After the choice the card
 * shrinks to one line that states what was decided. An Allow can be taken back for a few
 * seconds, and the action starts only after that.
 */
export function ToolApproval({
  action,
  details,
  decision,
  defaultDecision = "pending",
  onDecisionChange,
  onAllow,
  onDeny,
  undoSeconds = 5,
  className,
  ...divProps
}: ToolApprovalProps) {
  const [ownDecision, setOwnDecision] = useState(defaultDecision);
  const current = decision ?? ownDecision;
  const inner = useRef<HTMLDivElement>(null);
  const allowButton = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  // Focus moves only after a choice made here, never when the card first appears.
  const focusNext = useRef<"allow" | "undo" | "summary" | null>(null);
  // Set once per choice, so a screen reader hears each decision once.
  const [announcement, setAnnouncement] = useState("");
  const titleId = useId();
  const reduceMotion = useReducedMotion();
  const height = useContentHeight(inner);
  const undo = useAllowWindow(current === "allowed", undoSeconds, onAllow, () => {
    // Undo is about to leave the page; a keyboard user on it would lose their place.
    if (document.activeElement === undoButton.current) focusNext.current = "summary";
  });

  // The buttons just used are gone after each choice, so focus goes to what replaced them.
  useEffect(() => {
    const target = { allow: allowButton, undo: undoButton, summary }[focusNext.current ?? "summary"];
    if (focusNext.current !== null) target.current?.focus();
    focusNext.current = null;
  }, [current, undo.undoable]);

  const decide = (next: ToolDecision) => {
    const withUndo = next === "allowed" && undoSeconds > 0;
    focusNext.current = next === "pending" ? "allow" : withUndo ? "undo" : "summary";
    undo.open(withUndo);
    const undoNote = withUndo ? ` Undo is available for ${undoSeconds} seconds.` : "";
    setAnnouncement(next === "pending" ? "" : `${next === "allowed" ? "Allowed" : "Denied"}: ${action}.${undoNote}`);
    if (decision === undefined) setOwnDecision(next);
    onDecisionChange?.(next);
    if (next === "denied") onDeny?.();
    if (next === "allowed" && undoSeconds <= 0) onAllow?.();
  };

  return (
    <div
      {...divProps}
      role="group"
      aria-labelledby={titleId}
      data-decision={current}
      className={cn("w-full rounded-xl border border-border bg-card text-sm text-card-foreground", className)}
    >
      <motion.div
        initial={false}
        animate={{ height: height ?? "auto" }}
        transition={reduceMotion || height === null ? INSTANT : SPRING_DEFAULT}
        className="overflow-hidden rounded-xl"
      >
        <div ref={inner}>
          {current === "pending" ? (
            <AskFace titleId={titleId} action={action} details={details} allowButton={allowButton} onDecide={decide} />
          ) : (
            <DecidedFace
              titleId={titleId}
              action={action}
              allowed={current === "allowed"}
              showUndo={current === "allowed" && undo.undoable}
              undoSeconds={undoSeconds}
              summary={summary}
              undoButton={undoButton}
              onUndo={() => decide("pending")}
            />
          )}
        </div>
      </motion.div>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
