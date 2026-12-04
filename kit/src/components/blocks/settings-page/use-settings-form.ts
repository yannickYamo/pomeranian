import { type RefObject, useEffect, useRef, useState } from "react";

import { countChanges, looksLikeEmail, type SectionId, type SettingsForm } from "./data";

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
  /** Makes the next save fail; the retry after it succeeds. */
  failNextSave: boolean;
  /** The id of a field's control, so a refused save can focus it. */
  fieldId: (key: string) => string;
  // Save and Discard go away once used; focus moves to what replaced them, never to the page.
  bar: RefObject<HTMLDivElement | null>;
  barMessage: RefObject<HTMLParagraphElement | null>;
  panel: RefObject<HTMLDivElement | null>;
}

/**
 * The settings form: the section shown, the values as edited and as last saved, and the save,
 * which refuses an invalid address at its field, can fail and keep every change, and says
 * once what happened.
 */
export function useSettingsForm({ initial, failNextSave, fieldId, bar, barMessage, panel }: SettingsFormOptions) {
  const [active, setActive] = useState<SectionId>("profile");
  const [saved, setSaved] = useState<SettingsForm>(initial);
  const [form, setForm] = useState<SettingsForm>(initial);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [announce, setAnnounce] = useState("");
  const failNext = useRef(failNextSave);
  const focusField = useRef<string | null>(null);
  const timer = useRef<number | null>(null);
  const focusInBar = () => Boolean(bar.current?.contains(document.activeElement));
  const changes = countChanges(form, saved);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  // After a refused save, focus lands on the first field at fault, once its section shows.
  useEffect(() => {
    if (!focusField.current) return;
    document.getElementById(focusField.current)?.focus();
    focusField.current = null;
  });

  const update = (patch: Partial<SettingsForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setJustSaved(false);
    setFailed(false);
    setAnnounce("");
    const cleared = Object.keys(patch).filter((key) => key in errors);
    if (cleared.length) setErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !cleared.includes(key))));
  };

  const save = () => {
    if (changes === 0 || saving) return;
    const found = findErrors(form);
    const first = (Object.keys(found) as EmailField[])[0];
    if (first) {
      setErrors(found);
      setActive(FIELD_SECTION[first]);
      focusField.current = fieldId(first);
      return;
    }
    setErrors({});
    setFailed(false);
    setSaving(true);
    const next = form;
    timer.current = window.setTimeout(() => {
      setSaving(false);
      if (failNext.current) {
        failNext.current = false;
        setFailed(true);
        return;
      }
      // Focus moves before Save and Discard leave, so it never rests on the page between.
      if (focusInBar()) barMessage.current?.focus();
      setSaved(next);
      setJustSaved(true);
      setAnnounce(`${countChanges(next, saved)} changes saved.`);
    }, 900);
  };

  const discard = () => {
    if (focusInBar()) panel.current?.focus();
    setForm(saved);
    setErrors({});
    setFailed(false);
    setAnnounce("Changes discarded.");
  };

  return { active, setActive, form, errors, changes, saving, failed, justSaved, announce, update, save, discard };
}
