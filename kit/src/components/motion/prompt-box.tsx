// From better-design (MIT), adapted for the Pomeranian kit: no blur, the stop and send
// glyphs enter from --enter-scale (not 0.6) on --dur-press, the kit's radius, and two
// states the source lacked: `disabled` with its reason beside it, and `error` at the
// field with the draft kept.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithoutRef, type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";
import { ArrowUpIcon, SquareIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { BASE, ENTER_SCALE, FADE, SWAP } from "@/lib/motion";

/** Props for a prompt box. Pass `value` to control the draft, or `defaultValue` to let it hold its own. */
export type PromptBoxProps = Omit<ComponentPropsWithoutRef<"form">, "children" | "defaultValue" | "onSubmit"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Receives the trimmed draft. The draft clears after it. During a run, the message steers that run. */
  onSend?: (message: string) => void;
  /** Cancel the request here. Keep the text that already arrived. */
  onStop?: () => void;
  /** True while an answer is being written. The field stays live for the whole run. */
  streaming?: boolean;
  /** The line above the field during a run. Name the real step, never an invented one. */
  status?: ReactNode;
  /** Shown beside the status once the person types during a run, so they know where the message goes. */
  steerHint?: ReactNode;
  /** Why nothing can be sent right now. Set, the box is disabled and says this beside it. */
  disabledReason?: ReactNode;
  /** What went wrong with the last send. The draft stays in the field. */
  error?: ReactNode;
  /** Names the field for screen readers. */
  label?: string;
  placeholder?: string;
  /** The field's id, so a page can focus it. */
  fieldId?: string;
};

const ROUND_BUTTON = cn(
  // The button is 32px; the pseudo-element grows the hit area to 44px.
  "relative grid size-8 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-lg outline-none",
  "before:absolute before:-inset-1.5",
  "motion-safe:transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
);

const FIELD =
  "col-start-1 row-start-1 size-full resize-none overflow-y-auto bg-transparent py-3 text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed";

type DraftOptions = Pick<PromptBoxProps, "value" | "defaultValue" | "onValueChange" | "onSend" | "onStop"> & { disabled: boolean };

/** The draft, and sending or stopping with focus kept in the field. */
function usePromptDraft({ value, defaultValue = "", onValueChange, onSend, onStop, disabled }: DraftOptions) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const draft = value ?? ownValue;
  const hasText = draft.trim().length > 0;
  const field = useRef<HTMLTextAreaElement>(null);

  const change = (next: string) => {
    if (value === undefined) setOwnValue(next);
    onValueChange?.(next);
  };

  // Stop leaves Send disabled under the pointer, so focus goes to the field, where the next message belongs.
  const stop = () => {
    onStop?.();
    field.current?.focus();
  };

  const send = () => {
    if (!hasText || disabled) return;
    onSend?.(draft.trim());
    change("");
    // The button under the pointer is about to mean Stop, so focus goes back to the field.
    field.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter confirms a composed character in many languages; that Enter is not a send.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };

  return { draft, hasText, field, change, stop, send, handleKeyDown };
}

/** The line above the field during a run: the step, and where a typed message goes. */
function RunStatus({ streaming, status, steerHint, hasText }: { streaming: boolean; status: ReactNode; steerHint: ReactNode; hasText: boolean }) {
  const reduceMotion = useReducedMotion();
  return (
    <div role="status" className="text-xs text-muted-foreground">
      <AnimatePresence initial={false}>
        {streaming && (
          <motion.div
            key="status"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, height: "auto" }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={reduceMotion ? FADE : BASE}
            className="overflow-hidden"
          >
            <p className="flex flex-wrap items-center gap-x-2 px-3 pb-2">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-muted-foreground motion-safe:animate-pulse" />
              <span>{status}</span>
              {hasText && <span className="ml-auto text-right">{steerHint}</span>}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Stop beside Send once the person types during a run; otherwise one button that is Send or Stop. */
function PromptActions({ streaming, hasText, disabled, onStop }: { streaming: boolean; hasText: boolean; disabled: boolean; onStop: () => void }) {
  const reduceMotion = useReducedMotion();
  const stops = streaming && !hasText;
  const hidden = reduceMotion ? { opacity: 0 } : { opacity: 0, scale: ENTER_SCALE };
  return (
    <>
      {streaming && hasText && (
        <motion.button
          type="button"
          aria-label="Stop the answer"
          onClick={onStop}
          initial={hidden}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduceMotion ? FADE : SWAP}
          className={cn(ROUND_BUTTON, "border border-border bg-background text-foreground hover:bg-muted")}
        >
          <SquareIcon aria-hidden="true" className="size-3.5 fill-current" />
        </motion.button>
      )}
      <button
        type={stops ? "button" : "submit"}
        aria-label={stops ? "Stop the answer" : "Send message"}
        disabled={disabled || (!stops && !hasText)}
        onClick={stops ? onStop : undefined}
        className={cn(ROUND_BUTTON, "bg-primary text-primary-foreground hover:bg-primary/85", "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground")}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={stops ? "stop" : "send"} initial={hidden} animate={{ opacity: 1, scale: 1 }} exit={hidden} transition={reduceMotion ? FADE : SWAP} className="flex">
            {stops ? <SquareIcon aria-hidden="true" className="size-3.5 fill-current" /> : <ArrowUpIcon aria-hidden="true" className="size-4" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </>
  );
}

/**
 * The message field of a chat. It grows with the draft up to a limit; Enter sends and
 * Shift+Enter adds a line. While an answer is written, a status line shows above the field
 * and Send becomes Stop. Typing during the run brings Send back beside Stop.
 */
export function PromptBox({
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  onStop,
  streaming = false,
  status = "Writing the answer",
  steerHint = "Your message goes to this answer",
  disabledReason,
  error,
  label = "Message",
  placeholder = "Ask a question",
  fieldId,
  className,
  ...formProps
}: PromptBoxProps) {
  const disabled = Boolean(disabledReason);
  const { draft, hasText, field, change, stop, send, handleKeyDown } = usePromptDraft({ value, defaultValue, onValueChange, onSend, onStop, disabled });
  const noteId = useId();
  const note = error ?? disabledReason;

  return (
    <form
      {...formProps}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className={cn("flex w-full flex-col", className)}
    >
      <RunStatus streaming={streaming} status={status} steerHint={steerHint} hasText={hasText} />
      <div
        data-invalid={error ? true : undefined}
        className={cn(
          "flex items-end gap-2 rounded-xl border border-input bg-card p-2 pl-4",
          // Only the field lights the whole box. Each button shows its own ring.
          "has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring/50",
          "data-invalid:border-destructive",
          disabled && "opacity-60",
        )}
      >
        {/* The hidden copy of the draft sizes the cell, so the field grows with no measuring. */}
        <div className="-my-2 grid min-w-0 flex-1 text-base leading-6">
          <div aria-hidden="true" className="invisible col-start-1 row-start-1 max-h-46 overflow-hidden py-3 wrap-break-word whitespace-pre-wrap">
            {`${draft}​`}
          </div>
          <textarea
            ref={field}
            id={fieldId}
            rows={1}
            aria-label={label}
            aria-invalid={error ? true : undefined}
            aria-describedby={note ? noteId : undefined}
            placeholder={placeholder}
            value={draft}
            disabled={disabled}
            onChange={(event) => change(event.target.value)}
            onKeyDown={handleKeyDown}
            className={FIELD}
          />
        </div>
        <PromptActions streaming={streaming} hasText={hasText} disabled={disabled} onStop={stop} />
      </div>
      {note ? (
        <p id={noteId} role={error ? "alert" : undefined} className={cn("px-3 pt-2 text-sm", error ? "text-destructive" : "text-muted-foreground")}>
          {note}
        </p>
      ) : null}
    </form>
  );
}
