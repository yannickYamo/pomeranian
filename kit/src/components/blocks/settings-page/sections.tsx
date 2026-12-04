import { useId } from "react";
import { UserRoundIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { initials, NOTIFICATION_ROWS, SECURITY_ROWS, TIME_ZONES, type SectionId, type SettingsForm, type ToggleRow } from "./data";
import type { FieldErrors } from "./use-settings-form";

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

interface SectionProps {
  form: SettingsForm;
  errors: FieldErrors;
  update: (patch: Partial<SettingsForm>) => void;
  /** The id of a field's control, shared with the save so it can focus a field at fault. */
  fieldId: (key: string) => string;
}

function PhotoRow({ form, update }: Pick<SectionProps, "form" | "update">) {
  return (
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
  );
}

function TimeZoneField({ form, update, fieldId }: Pick<SectionProps, "form" | "update" | "fieldId">) {
  return (
    <Field className="min-w-0">
      <Label id={fieldId("zone-label")}>Time zone</Label>
      <Select items={TIME_ZONES} value={form.timeZone} onValueChange={(timeZone) => timeZone && update({ timeZone })}>
        <SelectTrigger aria-labelledby={fieldId("zone-label")} aria-describedby={fieldId("zone-helper")} className="w-full pointer-coarse:h-11">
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
      <FieldDescription id={fieldId("zone-helper")}>Due dates and reminders follow this zone.</FieldDescription>
    </Field>
  );
}

function ProfileSection({ form, errors, update, fieldId }: SectionProps) {
  return (
    <div className="flex flex-col gap-6">
      <PhotoRow form={form} update={update} />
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
        <TimeZoneField form={form} update={update} fieldId={fieldId} />
      </div>
    </div>
  );
}

function BillingSection({ form, errors, update, fieldId }: SectionProps) {
  return (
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
  );
}

/** The fields of the section shown. */
export function SectionContent({ active, ...props }: SectionProps & { active: SectionId }) {
  if (active === "profile") return <ProfileSection {...props} />;
  // Keyed, so each list is its own, as two separate sections are.
  if (active === "notifications") return <ToggleSection key="notifications" rows={NOTIFICATION_ROWS} form={props.form} onChange={props.update} />;
  if (active === "security") return <ToggleSection key="security" rows={SECURITY_ROWS} form={props.form} onChange={props.update} />;
  return <BillingSection {...props} />;
}
