import { type RefObject, useEffect, useRef, useState } from "react";

import { pluralOf } from "../shared/format";
import { keepDraft, readDraft } from "./draft";
import { countChanges, looksLikeEmail, type SaveProblem, type SaveResult, type SaveSettings, type SectionId, type SettingsForm } from "./data";

export type EmailField = "email" | "invoiceEmail";
export type FieldErrors = Partial<Record<EmailField, string>>;

const FIELD_SECTION: Record<EmailField, SectionId> = { email: "profile", invoiceEmail: "billing" };

/** The address fields at fault, each with what is wrong with it. */
function findErrors(form: SettingsForm): FieldErrors {
  const found: FieldErrors = {};
  for (const key of ["email", "invoiceEmail"] as const) {
    if (!looksLikeEmail(form[key])) found[key] = form[key].trim() ? "An email address needs an @ and a domain." : "Enter an email address.";
  }
  return found;
}

interface SettingsFormOptions {
  initial: SettingsForm;
  /** Stores the form and says how it went. */
  send: SaveSettings;
  /** Signs the person in again after the session ran out. */
  signIn: () => Promise<void>;
  /** Keeps unsaved edits on the device under this name, so a reload or a closed tab does not lose them; only the edited fields are kept. */
  draftKey?: string;
  /** The id of a field's control, so a refused save can focus it. */
  fieldId: (key: string) => string;
  // Save and Discard go away once used; focus moves to what replaced them, never to the page.
  bar: RefObject<HTMLDivElement | null>;
  barMessage: RefObject<HTMLParagraphElement | null>;
  panel: RefObject<HTMLDivElement | null>;
  notice: RefObject<HTMLDivElement | null>;
}

/** Whether the hook's component is still on the page, for work that ends later. */
function useAlive() {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}

/** The value of the latest render, for work that ends after it. */
function useLatest<T>(value: T) {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  return latest;
}

/**
 * Where focus lands once the next render shows it: after a refused save, the first field at
 * fault in its section; after a conflict, the notice that sets the two values side by side.
 */
function useLandFocus(notice: RefObject<HTMLDivElement | null>) {
  const field = useRef<string | null>(null);
  const onNotice = useRef(false);
  useEffect(() => {
    if (field.current) document.getElementById(field.current)?.focus();
    field.current = null;
    if (onNotice.current) notice.current?.focus();
    onNotice.current = false;
  });
  return { field, onNotice };
}

/**
 * Runs `retry` when the connection comes back, while `waiting` for it. The browser does not
 * always say so (a server out of reach while the network is up), so coming back to the tab
 * tries too.
 */
function useBackOnline(waiting: boolean, retry: () => void) {
  const latest = useLatest(retry);
  useEffect(() => {
    if (!waiting) return;
    const again = () => latest.current();
    const shown = () => document.visibilityState === "visible" && again();
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", shown);
    return () => {
      window.removeEventListener("online", again);
      document.removeEventListener("visibilitychange", shown);
    };
  }, [waiting]);
}

/**
 * One field of a conflict settled. Theirs becomes the saved copy either way, so it is never
 * asked twice; the form takes theirs only when chosen. `rest` is what is still at odds.
 */
function settle(theirs: Partial<SettingsForm>, form: SettingsForm, saved: SettingsForm, key: keyof SettingsForm, keep: "mine" | "theirs") {
  const base = { ...saved, [key]: theirs[key] } as SettingsForm;
  const next = keep === "theirs" ? ({ ...form, [key]: theirs[key] } as SettingsForm) : form;
  const rest: Partial<SettingsForm> = Object.fromEntries(Object.entries(theirs).filter(([other]) => other !== key));
  return { base, next, rest };
}

interface ConflictOptions {
  problem: SaveProblem | null;
  form: SettingsForm;
  saved: SettingsForm;
  notice: RefObject<HTMLDivElement | null>;
  panel: RefObject<HTMLDivElement | null>;
  setSaved: (form: SettingsForm) => void;
  setForm: (form: SettingsForm) => void;
  setProblem: (problem: SaveProblem | null) => void;
  setErrors: (errors: FieldErrors) => void;
  setAnnounce: (said: string) => void;
  run: (next: SettingsForm, base: SettingsForm) => void;
  focusInBar: () => boolean;
}

/** Settling a conflict a field at a time, and Discard, which never puts back a value someone else has replaced. */
function useConflict({ problem, form, saved, notice, panel, run, focusInBar, ...set }: ConflictOptions) {
  const theirs = problem?.reason === "conflict" ? problem.theirs : null;
  // A conflict's field settled; when the last one is, the save goes on by itself.
  const resolve = (key: keyof SettingsForm, keep: "mine" | "theirs") => {
    if (!theirs) return;
    const { base, next, rest } = settle(theirs, form, saved, key, keep);
    const more = Object.keys(rest).length > 0;
    (more ? notice : panel).current?.focus();
    set.setSaved(base);
    set.setForm(next);
    if (more) return set.setProblem({ reason: "conflict", theirs: rest });
    if (countChanges(next, base) > 0) return run(next, base);
    set.setProblem(null);
    set.setAnnounce("Their value is kept. Nothing is left to save.");
  };
  const discard = () => {
    if (focusInBar()) panel.current?.focus();
    // In a conflict the saved copy is stale: theirs is what the store holds now.
    const base = theirs ? { ...saved, ...theirs } : saved;
    set.setSaved(base);
    set.setForm(base);
    set.setErrors({});
    set.setProblem(null);
    set.setAnnounce("Changes discarded.");
  };
  return { resolve, discard };
}

/** The errors left once the fields in `keys` were edited. */
const without = (errors: FieldErrors, keys: string[]): FieldErrors => (keys.some((key) => key in errors) ? Object.fromEntries(Object.entries(errors).filter(([key]) => !keys.includes(key))) : errors);
const savedSaid = (count: number) => `${count} ${pluralOf(count, "change", "changes")} saved.`;
const FAILED: SaveResult = { ok: false, reason: "failed" };

/**
 * The settings form: the section shown, the values as edited and as last saved, and the save.
 * Every way to save, the button and the shortcut alike, takes one path: signed out, it offers
 * the sign-in. Every save, a resumed one too, refuses an invalid address at its field, and only one is
 * ever on its way. When it cannot go through (a failure, a session that ran out, no
 * connection, someone else's edit to the same field) every change stays on screen and the
 * way on is offered; nothing is overwritten silently.
 */
export function useSettingsForm({ initial, send, signIn, draftKey, fieldId, bar, barMessage, panel, notice }: SettingsFormOptions) {
  const [active, setActive] = useState<SectionId>("profile");
  const [saved, setSaved] = useState<SettingsForm>(initial);
  const [restored] = useState(() => readDraft(draftKey, initial));
  const [form, setForm] = useState<SettingsForm>(restored.form);
  const [busy, setBusy] = useState<"saving" | "signing-in" | null>(null);
  const [problem, setProblem] = useState<SaveProblem | null>(restored.problem);
  const [justSaved, setJustSaved] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [announce, setAnnounce] = useState("");
  const alive = useAlive();
  const land = useLandFocus(notice);
  const latest = useLatest({ form, saved });
  const sending = useRef(false);
  const focusInBar = () => Boolean(bar.current?.contains(document.activeElement));
  const changes = countChanges(form, saved);
  useEffect(() => keepDraft(draftKey, form, saved, problem?.reason === "conflict" ? problem.theirs : null), [draftKey, form, saved, problem]);
  // An address at fault stops the save at its field, with focus there.
  const refused = (next: SettingsForm) => {
    const found = findErrors(next);
    const first = (Object.keys(found) as EmailField[])[0];
    if (!first) return false;
    setErrors(found);
    setProblem(null);
    setActive(FIELD_SECTION[first]);
    land.field.current = fieldId(first);
    return true;
  };

  const run = (next: SettingsForm, base: SettingsForm, recovered = "") => {
    if (sending.current) return;
    const count = countChanges(next, base);
    // Nothing left to send (the edit was put back by hand): the problem is over.
    if (count === 0) return setProblem(null);
    if (refused(next)) return;
    sending.current = true;
    setErrors({});
    setProblem(null);
    setBusy("saving");
    setAnnounce("Saving your changes.");
    const sent = send(next, base).catch(() => FAILED);
    void sent.then((result) => {
      sending.current = false;
      if (!alive.current) return;
      setBusy(null);
      if (!result.ok) {
        setAnnounce(""); // the page's alert says the reason; "Saving" is not left standing
        setProblem(result);
        land.onNotice.current = result.reason === "conflict";
        return;
      }
      // Focus moves before Save and Discard leave, so it never rests on the page between.
      if (focusInBar()) barMessage.current?.focus();
      setSaved(next);
      setJustSaved(true);
      setAnnounce(`${recovered}${savedSaid(count)}`);
    });
  };

  // Back online: the save goes again by itself, with what is on screen now.
  useBackOnline(problem?.reason === "offline", () => run(latest.current.form, latest.current.saved, "Back online. "));

  const update = (patch: Partial<SettingsForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setJustSaved(false);
    // A plain failure is forgotten on the next edit; a lost session, connection or a conflict is not.
    setProblem((current) => (current?.reason === "failed" ? null : current));
    setAnnounce("");
    setErrors((current) => without(current, Object.keys(patch)));
  };

  const save = () => {
    if (changes > 0 && !busy && problem?.reason !== "conflict") return problem?.reason === "signed-out" ? signInAgain() : run(form, saved);
  };

  // Signed in again, the save resumes with nothing retyped. A sign-in that fails leaves the edits and the offer.
  const signInAgain = () => {
    if (busy) return;
    setBusy("signing-in");
    setAnnounce("Signing you in again.");
    const done = signIn().then(() => true).catch(() => false);
    void done.then((signedIn) => {
      if (!alive.current) return;
      setBusy(null);
      if (signedIn) run(latest.current.form, latest.current.saved, "Signed in again. ");
      else setAnnounce("You are still signed out. Your changes are kept here.");
    });
  };

  const settled = useConflict({ problem, form, saved, notice, panel, setSaved, setForm, setProblem, setErrors, setAnnounce, run, focusInBar });
  return { active, setActive, form, errors, changes, busy, problem, justSaved, announce, update, save, signInAgain, ...settled };
}
