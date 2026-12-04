import { type RefObject, useId } from "react";

import { Button } from "@/components/ui/button";

import { FIELD_LABELS, shownValue, type SettingsForm } from "./data";

interface ConflictNoticeProps {
  noticeRef: RefObject<HTMLDivElement | null>;
  /** The other person's value for each field at odds. */
  theirs: Partial<SettingsForm>;
  form: SettingsForm;
  onResolve: (key: keyof SettingsForm, keep: "mine" | "theirs") => void;
}

/**
 * Someone else saved the same field meanwhile: their value beside yours, and the choice.
 * Nothing is overwritten until one is picked. It takes the fields' place until then.
 */
export function ConflictNotice({ noticeRef, theirs, form, onResolve }: ConflictNoticeProps) {
  const baseId = useId();
  const keys = Object.keys(theirs) as (keyof SettingsForm)[];
  return (
    <div
      ref={noticeRef}
      role="alert"
      tabIndex={-1}
      className="flex flex-col gap-3 self-start rounded-lg border border-destructive/50 p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <p className="text-sm font-medium">
        Someone else changed {keys.length === 1 ? "a field" : `${keys.length} fields`} while you were editing. Nothing was overwritten: choose which value to keep.
      </p>
      <ul className="flex flex-col gap-3">
        {keys.map((key) => (
          <li key={key} className="flex flex-wrap items-end justify-between gap-3">
            <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm">
              <dt id={`${baseId}-${key}`} className="col-span-2 font-medium">
                {FIELD_LABELS[key]}
              </dt>
              <dt className="text-muted-foreground">Yours</dt>
              <dd className="[overflow-wrap:anywhere]">{shownValue(key, form[key])}</dd>
              <dt className="text-muted-foreground">Theirs</dt>
              <dd className="[overflow-wrap:anywhere]">{shownValue(key, theirs[key]!)}</dd>
            </dl>
            <div className="flex gap-2">
              <Button variant="outline" aria-describedby={`${baseId}-${key}`} onClick={() => onResolve(key, "mine")} className="pointer-coarse:h-11">
                Keep mine
              </Button>
              <Button variant="outline" aria-describedby={`${baseId}-${key}`} onClick={() => onResolve(key, "theirs")} className="pointer-coarse:h-11">
                Use theirs
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
