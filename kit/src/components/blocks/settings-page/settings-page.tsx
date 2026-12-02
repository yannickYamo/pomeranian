// From better-design (MIT), adapted for the Pomeranian kit. Changes: neutral sample data;
// the kit's field, switch and select instead of the source's own; a section's content
// appears at once (a tab's content does not animate); the highlight glides on
// --spring-fast; the save bar rises on --spring-default from --enter-scale, with no
// backdrop blur, and its room is held so nothing below it moves; and the states the
// source lacked: an invalid address refused at its field with focus there, a failed save
// that keeps every change and offers a retry, saved said once where it happened, and long
// content.
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { BellIcon, CheckIcon, CreditCardIcon, Loader2Icon, ShieldIcon, UserIcon, UserRoundIcon } from "lucide-react";

import { NumberTicker } from "@/components/motion/number-ticker";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ENTER_SCALE, FADE, INSTANT, SPRING_DEFAULT, SPRING_FAST } from "@/lib/motion";

import { BlockFrame } from "../shared/block-frame";
import { ROLL_WHOLE } from "../shared/format";
import {
  countChanges,
  initials,
  looksLikeEmail,
  NOTIFICATION_ROWS,
  SAVED,
  SECTIONS,
  SECURITY_ROWS,
  TIME_ZONES,
  type SectionId,
  type SettingsForm,
  type ToggleRow,
} from "./data";

const ICONS = { profile: UserIcon, notifications: BellIcon, security: ShieldIcon, billing: CreditCardIcon };
type EmailField = "email" | "invoiceEmail";
const FIELD_SECTION: Record<EmailField, SectionId> = { email: "profile", invoiceEmail: "billing" };

function TextField({
  id,
  label,
  value,
  onChange,
  helper,
  error,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  helper?: string;
  error?: string;
  type?: "text" | "email";
  autoComplete?: string;
}) {
  const described = [helper ? `${id}-helper` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <Field data-invalid={error ? true : undefined} className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={described}
        onChange={(event) => onChange(event.target.value)}
        className="pointer-coarse:h-11"
      />
      {helper ? <FieldDescription id={`${id}-helper`}>{helper}</FieldDescription> : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  );
}

function ToggleSection({ rows, form, onChange }: { rows: ToggleRow[]; form: SettingsForm; onChange: (patch: Partial<SettingsForm>) => void }) {
  const baseId = useId();
  return (
    <ul className="flex flex-col gap-5">
      {rows.map((row) => {
        const id = `${baseId}-${row.key}`;
        return (
          <li key={row.key} className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 flex-col gap-0.5">
              <Label htmlFor={id}>{row.label}</Label>
              <span id={`${id}-helper`} className="text-sm text-muted-foreground">
                {row.helper}
              </span>
            </span>
            <Switch id={id} aria-describedby={`${id}-helper`} checked={form[row.key]} onCheckedChange={(value) => onChange({ [row.key]: value })} />
          </li>
        );
      })}
    </ul>
  );
}

export interface SettingsPageProps {
  /** The values as last saved. */
  initial?: SettingsForm;
  /** Set to make the next save fail, as a lost connection would. The retry after it succeeds. */
  failNextSave?: boolean;
  className?: string;
}

/**
 * Account settings in four sections. Editing any field brings up a save bar that counts the
 * pending changes; Save, or Control or Command with S inside the block, stores them.
 * Discard puts every field back.
 */
export function SettingsPage({ initial = SAVED, failNextSave = false, className }: SettingsPageProps) {
  const [active, setActive] = useState<SectionId>("profile");
  const [saved, setSaved] = useState<SettingsForm>(initial);
  const [form, setForm] = useState<SettingsForm>(initial);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<EmailField, string>>>({});
  const [announce, setAnnounce] = useState("");
  const failNext = useRef(failNextSave);
  const focusField = useRef<string | null>(null);
  const timer = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // Save and Discard go away once used; focus moves to what replaced them, never to the page.
  const bar = useRef<HTMLDivElement>(null);
  const barMessage = useRef<HTMLParagraphElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const focusInBar = () => Boolean(bar.current?.contains(document.activeElement));
  const titleId = useId();
  const baseId = useId();
  const reduceMotion = useReducedMotion();

  const changes = countChanges(form, saved);
  const section = SECTIONS.find((item) => item.id === active) ?? SECTIONS[0]!;
  const tabId = (id: SectionId) => `${baseId}-tab-${id}`;
  const panelId = `${baseId}-panel`;
  const fieldId = (key: string) => `${baseId}-${key}`;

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
    const found: Partial<Record<EmailField, string>> = {};
    for (const key of ["email", "invoiceEmail"] as const) {
      if (!looksLikeEmail(form[key])) found[key] = form[key].trim() ? "An email address needs an @ and a domain." : "Enter an email address.";
    }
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
      setSaved(next);
      setJustSaved(true);
      if (focusInBar()) requestAnimationFrame(() => barMessage.current?.focus());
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

  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      save();
    }
  };

  const onNavKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = SECTIONS.findIndex((item) => item.id === active);
    const count = SECTIONS.length;
    let next: number | null = null;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + count) % count;
    else if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % count;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    if (next === null) return;
    event.preventDefault();
    const target = SECTIONS[next]!;
    setActive(target.id);
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(target.id))}`)?.focus();
  };

  const showBar = changes > 0 || saving || justSaved;

  return (
    <BlockFrame aria-labelledby={titleId} className={className} onKeyDown={onKeyDown}>
      <header className="border-b border-border px-4 py-3">
        <h3 id={titleId} className="text-base font-medium">
          Account settings
        </h3>
        <p className="text-sm text-muted-foreground">Your account in this workspace</p>
      </header>

      <div className="grid grid-cols-1 @2xl:grid-cols-[12rem_1fr]">
        <div className="min-w-0 border-b border-border @2xl:border-r @2xl:border-b-0">
          <div ref={listRef} role="tablist" aria-label="Settings sections" onKeyDown={onNavKey} className="flex gap-1 overflow-x-auto p-2 @2xl:flex-col">
            {SECTIONS.map((item) => {
              const Icon = ICONS[item.id];
              const selected = item.id === active;
              return (
                <button
                  key={item.id}
                  id={tabId(item.id)}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(item.id)}
                  className={cn(
                    "relative isolate flex min-h-9 shrink-0 cursor-pointer touch-manipulation items-center gap-2 rounded-lg px-3 text-sm outline-none motion-safe:transition-colors pointer-coarse:min-h-11 @2xl:w-full",
                    "focus-visible:ring-3 focus-visible:ring-ring/50",
                    selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {selected ? (
                    <motion.span
                      layoutId={`${baseId}-glide`}
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-lg bg-muted"
                      transition={reduceMotion ? INSTANT : SPRING_FAST}
                    />
                  ) : null}
                  <Icon aria-hidden="true" className="size-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          {/* A tab's content appears: it is opened too often to be waited on. */}
          <div ref={panel} id={panelId} role="tabpanel" aria-labelledby={tabId(active)} tabIndex={-1} className="flex flex-col gap-6 p-4 outline-none @2xl:p-6">
            <div>
              <h4 className="text-lg font-medium">{section.title}</h4>
              <p className="text-sm text-muted-foreground">{section.helper}</p>
            </div>

            {active === "profile" ? (
              <div className="flex flex-col gap-6">
                <div className="flex flex-wrap items-center gap-4">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-medium",
                      form.photo ? "bg-primary text-primary-foreground" : "border border-dashed border-input text-muted-foreground",
                    )}
                  >
                    {form.photo ? initials(form.name) : <UserRoundIcon className="size-6" />}
                  </span>
                  <div className="flex min-w-0 flex-col gap-2">
                    <p className="text-sm text-muted-foreground">{form.photo ? "Square photos work best." : "No photo. Your team sees your initials."}</p>
                    <Button variant="outline" onClick={() => update({ photo: !form.photo })} className="self-start pointer-coarse:h-11">
                      {form.photo ? "Remove photo" : "Add a photo"}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-4 @lg:grid-cols-2">
                  <TextField id={fieldId("name")} label="Full name" value={form.name} autoComplete="name" onChange={(name) => update({ name })} />
                  <TextField id={fieldId("role")} label="Role" value={form.role} autoComplete="organization-title" onChange={(role) => update({ role })} />
                  <TextField
                    id={fieldId("email")}
                    label="Email"
                    type="email"
                    value={form.email}
                    autoComplete="email"
                    helper="Notifications and receipts go to this address."
                    error={errors.email}
                    onChange={(email) => update({ email })}
                  />
                  <Field className="min-w-0">
                    <Label id={`${baseId}-zone-label`}>Time zone</Label>
                    <Select items={TIME_ZONES} value={form.timeZone} onValueChange={(timeZone) => timeZone && update({ timeZone })}>
                      <SelectTrigger aria-labelledby={`${baseId}-zone-label`} aria-describedby={`${baseId}-zone-helper`} className="w-full pointer-coarse:h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_ZONES.map((zone) => (
                          <SelectItem key={zone.value} value={zone.value}>
                            {zone.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription id={`${baseId}-zone-helper`}>Due dates and reminders follow this zone.</FieldDescription>
                  </Field>
                </div>
              </div>
            ) : null}
            {active === "notifications" ? <ToggleSection rows={NOTIFICATION_ROWS} form={form} onChange={update} /> : null}
            {active === "security" ? <ToggleSection rows={SECURITY_ROWS} form={form} onChange={update} /> : null}
            {active === "billing" ? (
              <div className="grid gap-4 @lg:grid-cols-2">
                <TextField id={fieldId("invoiceName")} label="Name on invoices" value={form.invoiceName} onChange={(invoiceName) => update({ invoiceName })} />
                <TextField
                  id={fieldId("invoiceEmail")}
                  label="Send invoices to"
                  type="email"
                  value={form.invoiceEmail}
                  helper="The workspace plan renews on Dec 1."
                  error={errors.invoiceEmail}
                  onChange={(invoiceEmail) => update({ invoiceEmail })}
                />
              </div>
            ) : null}
          </div>

          {/* The bar's room is held at its tallest (touch targets; stacked on a phone), so nothing
              moves when it rises, leaves or changes its message. */}
          <div className="min-h-[4.5rem] px-4 pb-3 pointer-coarse:min-h-[4.75rem] max-sm:min-h-[6.75rem]">
            <AnimatePresence initial={false}>
              {showBar ? (
                <motion.div
                  key="save-bar"
                  ref={bar}
                  aria-busy={saving || undefined}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: "0.75rem", scale: ENTER_SCALE }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: "0.75rem", scale: ENTER_SCALE }}
                  transition={reduceMotion ? FADE : SPRING_DEFAULT}
                  className={cn(
                    "sticky bottom-3 z-10 mx-auto flex w-full max-w-lg items-center justify-between gap-3 rounded-lg max-sm:flex-col max-sm:items-stretch border bg-popover px-4 py-2 text-popover-foreground shadow-(--shadow-float)",
                    failed ? "border-destructive/50" : "border-border",
                  )}
                >
                  <p ref={barMessage} tabIndex={-1} role={failed ? "alert" : undefined} className={cn("rounded-sm text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50", failed && "text-destructive")}>
                    {saving ? (
                      "Saving your changes"
                    ) : failed ? (
                      "Not saved. Your changes are kept here."
                    ) : changes > 0 ? (
                      <>
                        <NumberTicker value={changes} format={ROLL_WHOLE} className="font-medium" /> unsaved {changes === 1 ? "change" : "changes"}
                      </>
                    ) : (
                      <span className="flex items-center gap-1.5 font-medium">
                        <CheckIcon aria-hidden="true" className="size-4 text-success" />
                        Changes saved
                      </span>
                    )}
                  </p>
                  {changes > 0 || saving ? (
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" onClick={discard} disabled={saving} className="pointer-coarse:h-11">
                        Discard
                      </Button>
                      <Button onClick={save} disabled={saving} focusableWhenDisabled aria-keyshortcuts="Control+S Meta+S" className="min-w-24 pointer-coarse:h-11">
                        {saving ? <Loader2Icon aria-hidden="true" className="motion-safe:animate-spin" /> : null}
                        {failed ? "Try again" : "Save"}
                      </Button>
                    </div>
                  ) : null}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <p role="status" className="sr-only">
            {announce}
          </p>
        </div>
      </div>
    </BlockFrame>
  );
}
