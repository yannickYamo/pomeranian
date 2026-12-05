import type { SaveProblem, SettingsForm } from "./data";

type Key = keyof SettingsForm;

/**
 * One edited field as kept on the device: the person's value, and the saved value the edit
 * started from. `was` is left out while someone else's change to the field is unsettled, so
 * the question comes back with the draft.
 */
interface Kept {
  mine: unknown;
  was?: unknown;
}

/** A draft laid over the values as they are saved now. */
export interface Restored {
  form: SettingsForm;
  /** The conflict to settle first, when an edited field was saved by someone else since. */
  problem: SaveProblem | null;
}

/**
 * The unsaved edits kept on the device under `key`. Only the fields the person changed come
 * back; every other field shows what is saved now. An edited field that was saved by someone
 * else since comes back as a conflict, to be settled, never overwritten. Storage that is full
 * or switched off is not an error.
 */
export function readDraft(key: string | undefined, initial: SettingsForm): Restored {
  const none: Restored = { form: initial, problem: null };
  if (!key) return none;
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    if (!kept || typeof kept !== "object") return none;
    const form: Record<string, unknown> = { ...initial };
    const theirs: Record<string, unknown> = {};
    for (const [field, entry] of Object.entries(kept as Record<string, Kept | null>)) {
      if (!(field in initial) || !entry || typeof entry !== "object") continue;
      const now = initial[field as Key];
      if (typeof entry.mine !== typeof now || entry.mine === now) continue;
      form[field] = entry.mine;
      if (!("was" in entry) || entry.was !== now) theirs[field] = now;
    }
    const atOdds = Object.keys(theirs).length > 0;
    return { form: form as unknown as SettingsForm, problem: atOdds ? { reason: "conflict", theirs: theirs as Partial<SettingsForm> } : null };
  } catch {
    return none;
  }
}

/** Keeps the edited fields while there are any, and forgets them once saved or discarded. `atOdds` is the fields of an open conflict. */
export function keepDraft(key: string | undefined, form: SettingsForm, saved: SettingsForm, atOdds: Partial<SettingsForm> | null) {
  if (!key) return;
  try {
    const changed = (Object.keys(saved) as Key[]).filter((field) => form[field] !== saved[field]);
    if (changed.length === 0) return window.localStorage.removeItem(key);
    const entry = (field: Key): Kept => (atOdds && field in atOdds ? { mine: form[field] } : { mine: form[field], was: saved[field] });
    window.localStorage.setItem(key, JSON.stringify(Object.fromEntries(changed.map((field) => [field, entry(field)]))));
  } catch {
    // The draft is a convenience: without storage the edits still sit on screen.
  }
}
