// The settings form's rules that need no React and no DOM, so each is tested on its own
// (kit/test/settings.test.ts).
import { looksLikeEmail, type SectionId, type SettingsForm } from "./data.ts";

export type EmailField = "email" | "invoiceEmail";
export type FieldErrors = Partial<Record<EmailField, string>>;

export const FIELD_SECTION: Record<EmailField, SectionId> = { email: "profile", invoiceEmail: "billing" };

/** The address fields at fault, each with what is wrong with it. */
export function findErrors(form: SettingsForm): FieldErrors {
  const found: FieldErrors = {};
  for (const key of ["email", "invoiceEmail"] as const) {
    if (!looksLikeEmail(form[key])) found[key] = form[key].trim() ? "An email address needs an @ and a domain." : "Enter an email address.";
  }
  return found;
}

/**
 * One field of a conflict settled. Theirs becomes the saved copy either way, so it is never
 * asked twice; the form takes theirs only when chosen. `rest` is what is still at odds.
 */
export function settle(theirs: Partial<SettingsForm>, form: SettingsForm, saved: SettingsForm, key: keyof SettingsForm, keep: "mine" | "theirs") {
  const base = { ...saved, [key]: theirs[key] } as SettingsForm;
  const next = keep === "theirs" ? ({ ...form, [key]: theirs[key] } as SettingsForm) : form;
  const rest: Partial<SettingsForm> = Object.fromEntries(Object.entries(theirs).filter(([other]) => other !== key));
  return { base, next, rest };
}

/** The errors left once the fields in `keys` were edited. */
export const without = (errors: FieldErrors, keys: string[]): FieldErrors => (keys.some((key) => key in errors) ? Object.fromEntries(Object.entries(errors).filter(([key]) => !keys.includes(key))) : errors);
