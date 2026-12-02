// From better-design (MIT), adapted for the Pomeranian kit: no blur, the resize on
// --spring-default, the face swap on --dur-press, the kit's radius, and 44 px targets on
// touch. The Allow keeps its few seconds of undo: undo over a confirm.
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useId, useRef, useState } from "react";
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
  // Undo exists only for an Allow made here, in this visit, and only until the time runs out.
  const [undoable, setUndoable] = useState(false);
  const [height, setHeight] = useState<number | null>(null);
  const inner = useRef<HTMLDivElement>(null);
  const allowButton = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  // Focus moves only after a choice made here, never when the card first appears.
  const focusNext = useRef<"allow" | "undo" | "summary" | null>(null);
  const onAllowRef = useRef(onAllow);
  // An Allow still inside its undo window; it is carried out even if the card leaves first.
  const allowPending = useRef(false);
  // Set once per choice, so a screen reader hears each decision once.
  const [announcement, setAnnouncement] = useState("");
  const titleId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    onAllowRef.current = onAllow;
  }, [onAllow]);

  useEffect(
    () => () => {
      if (allowPending.current) onAllowRef.current?.();
    },
    [],
  );

  useEffect(() => {
    const node = inner.current;
    if (!node || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!undoable || current !== "allowed") return;
    const timer = window.setTimeout(() => {
      // Undo is about to leave the page; a keyboard user on it would lose their place.
      if (document.activeElement === undoButton.current) focusNext.current = "summary";
      setUndoable(false);
      allowPending.current = false;
      onAllowRef.current?.();
    }, undoSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [current, undoable, undoSeconds]);

  // The buttons just used are gone after each choice, so focus goes to what replaced them.
  useEffect(() => {
    const target = { allow: allowButton, undo: undoButton, summary }[focusNext.current ?? "summary"];
    if (focusNext.current !== null) target.current?.focus();
    focusNext.current = null;
  }, [current, undoable]);

  const decide = (next: ToolDecision) => {
    focusNext.current = next === "pending" ? "allow" : next === "allowed" && undoSeconds > 0 ? "undo" : "summary";
    setUndoable(next === "allowed" && undoSeconds > 0);
    allowPending.current = next === "allowed" && undoSeconds > 0;
    const undoNote = next === "allowed" && undoSeconds > 0 ? ` Undo is available for ${undoSeconds} seconds.` : "";
    setAnnouncement(next === "pending" ? "" : `${next === "allowed" ? "Allowed" : "Denied"}: ${action}.${undoNote}`);
    if (decision === undefined) setOwnDecision(next);
    onDecisionChange?.(next);
    if (next === "denied") onDeny?.();
    if (next === "allowed" && undoSeconds <= 0) onAllow?.();
  };

  const pending = current === "pending";
  const showUndo = current === "allowed" && undoable;
  const appear = { initial: { opacity: 0 }, animate: { opacity: 1 } };
  const swap = reduceMotion ? FADE : SWAP;
  const Glyph = current === "allowed" ? CircleCheckIcon : CircleMinusIcon;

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
          {pending ? (
            <motion.div key="ask" {...appear} transition={swap} className="flex flex-col gap-3 p-4">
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
                  <button type="button" onClick={() => decide("denied")} className={cn(BUTTON, "border border-border bg-background hover:bg-muted")}>
                    Deny
                  </button>
                  <button ref={allowButton} type="button" onClick={() => decide("allowed")} className={cn(BUTTON, "bg-primary text-primary-foreground hover:bg-primary/85")}>
                    Allow
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="decided" {...appear} transition={swap} className="flex min-h-12 items-center gap-2.5 px-4 py-1">
              <Glyph aria-hidden="true" className={cn("size-4 shrink-0", current === "allowed" ? "text-success" : "text-muted-foreground")} />
              {/* A div, not a paragraph: a host style that sets how paragraphs wrap would undo the one-line cut. */}
              <div ref={summary} tabIndex={-1} title={action} className="-mx-1 min-w-0 flex-1 truncate rounded-sm px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="font-medium">{current === "allowed" ? "Allowed" : "Denied"}</span>
                <span id={titleId} className="text-muted-foreground">
                  {`: ${action}`}
                </span>
              </div>
              {showUndo && (
                <button
                  ref={undoButton}
                  type="button"
                  onClick={() => decide("pending")}
                  className={cn(BUTTON, "shrink-0 border border-border bg-background px-3 hover:bg-muted")}
                >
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
          )}
        </div>
      </motion.div>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
