// From better-design (MIT), adapted for the Pomeranian kit. Changes: neutral sample data;
// the kit's field, switch and select instead of the source's own; a section's content
// appears at once (a tab's content does not animate); the highlight glides on
// --spring-fast; the save bar rises on --spring-default from --enter-scale, with no
// backdrop blur, and its room is held so nothing below it moves; and the states the
// source lacked: an invalid address refused at its field with focus there, a failed save
// that keeps every change and offers a retry, saved said once where it happened, and long
// content.
import { type KeyboardEvent, useId, useRef } from "react";

import { BlockFrame } from "../shared/block-frame";
import { SAVED, SECTIONS, type SectionId, type SettingsForm } from "./data";
import { SaveBar } from "./save-bar";
import { SectionContent } from "./sections";
import { SectionTabs } from "./section-tabs";
import { useSettingsForm } from "./use-settings-form";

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
  // Save and Discard go away once used; focus moves to what replaced them, never to the page.
  const bar = useRef<HTMLDivElement>(null);
  const barMessage = useRef<HTMLParagraphElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const baseId = useId();
  const fieldId = (key: string) => `${baseId}-${key}`;
  const tabId = (id: SectionId) => `${baseId}-tab-${id}`;
  const panelId = `${baseId}-panel`;
  const settings = useSettingsForm({ initial, failNextSave, fieldId, bar, barMessage, panel });
  const { active, save } = settings;
  const section = SECTIONS.find((item) => item.id === active) ?? SECTIONS[0]!;

  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      save();
    }
  };

  return (
    <BlockFrame aria-labelledby={titleId} className={className} onKeyDown={onKeyDown}>
      <header className="border-b border-border px-4 py-3">
        <h3 id={titleId} className="text-base font-medium">
          Account settings
        </h3>
        <p className="text-sm text-muted-foreground">Your account in this workspace</p>
      </header>

      <div className="grid grid-cols-1 @2xl:grid-cols-[12rem_1fr]">
        <SectionTabs active={active} onSelect={settings.setActive} baseId={baseId} tabId={tabId} panelId={panelId} />

        <div className="flex min-w-0 flex-col">
          {/* A tab's content appears: it is opened too often to be waited on. */}
          <div ref={panel} id={panelId} role="tabpanel" aria-labelledby={tabId(active)} tabIndex={-1} className="flex flex-col gap-6 p-4 outline-none @2xl:p-6">
            <div>
              <h4 className="text-lg font-medium">{section.title}</h4>
              <p className="text-sm text-muted-foreground">{section.helper}</p>
            </div>
            <SectionContent active={active} form={settings.form} errors={settings.errors} update={settings.update} fieldId={fieldId} />
          </div>

          <SaveBar
            barRef={bar}
            messageRef={barMessage}
            changes={settings.changes}
            saving={settings.saving}
            failed={settings.failed}
            justSaved={settings.justSaved}
            onSave={save}
            onDiscard={settings.discard}
          />
          <p role="status" className="sr-only">
            {settings.announce}
          </p>
        </div>
      </div>
    </BlockFrame>
  );
}
