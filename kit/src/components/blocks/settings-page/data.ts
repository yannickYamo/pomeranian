// Sample data for the settings page: one person's account in a team workspace.
// Rewritten from better-design's sample (MIT) to neutral content.

export type SectionId = "profile" | "notifications" | "security" | "billing";

export interface Section {
  id: SectionId;
  label: string;
  title: string;
  helper: string;
}

export const SECTIONS: Section[] = [
  { id: "profile", label: "Profile", title: "Your profile", helper: "Your team sees your name and photo on tasks and comments." },
  { id: "notifications", label: "Notifications", title: "Notifications", helper: "Choose which events reach your inbox. Changes to your own tasks always do." },
  { id: "security", label: "Security", title: "Security", helper: "Keep your account safe on a shared computer." },
  { id: "billing", label: "Billing", title: "Billing details", helper: "These details print on every invoice for this workspace." },
];

/** Every value the settings hold. A change counts against the saved copy. */
export interface SettingsForm {
  photo: boolean;
  name: string;
  role: string;
  email: string;
  timeZone: string;
  assigned: boolean;
  mentions: boolean;
  dailySummary: boolean;
  productNews: boolean;
  signInAlerts: boolean;
  lockAfterIdle: boolean;
  invoiceName: string;
  invoiceEmail: string;
}

export const SAVED: SettingsForm = {
  photo: true,
  name: "Workspace Owner",
  role: "Project lead",
  email: "owner@example.com",
  timeZone: "Europe/London",
  assigned: true,
  mentions: true,
  dailySummary: false,
  productNews: false,
  signInAlerts: true,
  lockAfterIdle: false,
  invoiceName: "Example Workspace Ltd",
  invoiceEmail: "billing@example.com",
};

/** The same account with every field at its worst length, for the long-content state. */
export const LONG_SAVED: SettingsForm = {
  ...SAVED,
  photo: false,
  name: "Workspace Owner For The Regional Operations And Planning Group",
  role: "Head of planning, delivery and everything in between for the second team",
  email: "maximiliana.alexandra.konstantinopoulou-vandersteen@a-long-example-domain.example.com",
};

/** Why a save did not go through. A conflict carries the other person's value for each field at odds. */
export type SaveProblem = { reason: "failed" | "signed-out" | "offline" } | { reason: "conflict"; theirs: Partial<SettingsForm> };
export type SaveResult = { ok: true } | ({ ok: false } & SaveProblem);
/** Stores the form. `base` is the copy the edits started from, so the store can tell an edit made meanwhile. */
export type SaveSettings = (form: SettingsForm, base: SettingsForm) => Promise<SaveResult>;

export const FIELD_LABELS: Record<keyof SettingsForm, string> = {
  photo: "Photo",
  name: "Full name",
  role: "Role",
  email: "Email",
  timeZone: "Time zone",
  assigned: "Assigned to you",
  mentions: "Comments and mentions",
  dailySummary: "Daily summary",
  productNews: "Product news",
  signInAlerts: "Sign-in alerts",
  lockAfterIdle: "Lock after 10 minutes",
  invoiceName: "Name on invoices",
  invoiceEmail: "Send invoices to",
};

export type ToggleKey = "assigned" | "mentions" | "dailySummary" | "productNews" | "signInAlerts" | "lockAfterIdle";

export interface ToggleRow {
  key: ToggleKey;
  label: string;
  helper: string;
}

export const NOTIFICATION_ROWS: ToggleRow[] = [
  { key: "assigned", label: "Assigned to you", helper: "An email each time a task is assigned to you." },
  { key: "mentions", label: "Comments and mentions", helper: "An email when someone mentions you or replies to you." },
  { key: "dailySummary", label: "Daily summary", helper: "Tomorrow's due tasks, sent at 6 pm." },
  { key: "productNews", label: "Product news", helper: "A short note when something new is added." },
];

export const SECURITY_ROWS: ToggleRow[] = [
  { key: "signInAlerts", label: "Sign-in alerts", helper: "An email when your account signs in from a new device." },
  { key: "lockAfterIdle", label: "Lock after 10 minutes", helper: "Ask for your password again after 10 idle minutes." },
];

export const TIME_ZONES = [
  { value: "Europe/London", label: "London (GMT)" },
  { value: "Europe/Lisbon", label: "Lisbon (WET)" },
  { value: "Europe/Berlin", label: "Berlin (CET)" },
  { value: "America/New_York", label: "New York (EST)" },
  { value: "Asia/Singapore", label: "Singapore (SGT)" },
];

/** A field's value in words, as its control shows it. */
export function shownValue(key: keyof SettingsForm, value: SettingsForm[keyof SettingsForm]) {
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (key === "timeZone") return TIME_ZONES.find((zone) => zone.value === value)?.label ?? value;
  return value || "Empty";
}

/** How many fields differ from the saved copy. */
export function countChanges(form: SettingsForm, saved: SettingsForm) {
  return (Object.keys(saved) as (keyof SettingsForm)[]).filter((key) => form[key] !== saved[key]).length;
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/** Loose on purpose: an address needs an @ and a domain. */
export const looksLikeEmail = (value: string) => /^[^@\s]+@[^@\s]+$/.test(value.trim());
