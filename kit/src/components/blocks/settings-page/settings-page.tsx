// From better-design (MIT), adapted for the Pomeranian kit. Changes: neutral sample data;
// the kit's field, switch and select instead of the source's own; a section's content
// appears at once (a tab's content does not animate); the highlight glides on
// --spring-fast; the save bar rises on --spring-default from --enter-scale, with no
// backdrop blur, and its room is held so nothing below it moves; and the states the
// source lacked: an invalid address refused at its field with focus there, a failed save
// that keeps every change and offers a retry, saved said once where it happened, and long
// content. Ours: what a save does when it cannot save. Signed out, the edits stay and the
// save resumes after signing in; offline, it goes again when the connection is back; on
// someone else's edit to the same field, both values are shown and one is chosen.
import { type KeyboardEvent, useId, useRef } from "react";

import { cn } from "@/lib/utils";

import { BlockFrame } from "../shared/block-frame";
import { ConflictNotice } from "./conflict-notice";
import { SAVED, SECTIONS, type SaveResult, type SaveSettings, type SectionId, type SettingsForm } from "./data";
import { PROBLEMS, SaveBar } from "./save-bar";
import { SectionContent } from "./sections";
import { SectionTabs } from "./section-tabs";
import { useSettingsForm } from "./use-settings-form";

export interface SettingsPageProps {
  /** The values as last saved. */
  initial?: SettingsForm;
  /**
   * Stores the form and says how it went: saved, failed, signed out, offline, or at odds
   * with someone else's edit (with their values). Left out, every save succeeds after a moment.
   */
  save?: SaveSettings;
  /** Signs the person in again after a save found the session gone; the save then resumes. */
  signIn?: () => Promise<void>;
  /**
   * Keeps the edited fields on the device under this name, so a reload or a closed tab does not lose them; a draft is
   * forgotten after a week. Put the signed-in person's id in the name, or two accounts on one browser share a draft.
   * Left out, nothing is stored.
   */
  draftKey?: string;
  className?: string;
}

const later = <T,>(value: T, ms: number) => new Promise<T>((resolve) => window.setTimeout(() => resolve(value), ms));
const saveAfterAMoment: SaveSettings = () => later<SaveResult>({ ok: true }, 900);
const signInAfterAMoment = () => later(undefined, 600);

/**
 * Account settings in four sections. Editing any field brings up a save bar that counts the
 * pending changes; Save, or Control or Command with S inside the block, stores them.
 * Discard puts every field back. A save that cannot go through keeps every change on
 * screen and offers the way on.
 */
export function SettingsPage({ initial = SAVED, save: send = saveAfterAMoment, signIn = signInAfterAMoment, draftKey, className }: SettingsPageProps) {
  // Save and Discard go away once used; focus moves to what replaced them, never to the page.
  const bar = useRef<HTMLDivElement>(null);
  const barMessage = useRef<HTMLParagraphElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const baseId = useId();
  const fieldId = (key: string) => `${baseId}-${key}`;
  const tabId = (id: SectionId) => `${baseId}-tab-${id}`;
  const panelId = `${baseId}-panel`;
  const settings = useSettingsForm({ initial, send, signIn, draftKey, fieldId, bar, barMessage, panel, notice });
  const { active, save, problem } = settings;
  const conflict = problem?.reason === "conflict" ? problem.theirs : null;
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
          <div ref={panel} id={panelId} role="tabpanel" aria-labelledby={tabId(active)} tabIndex={-1} className="p-4 outline-none @2xl:p-6">
            {/* A conflict takes the fields' place until it is settled: they keep their room, so nothing below moves. */}
            <div className="grid *:col-start-1 *:row-start-1">
              <div inert={conflict !== null} className={cn("flex flex-col gap-6", conflict && "invisible")}>
                <div>
                  <h4 className="text-lg font-medium">{section.title}</h4>
                  <p className="text-sm text-muted-foreground">{section.helper}</p>
                </div>
                <SectionContent active={active} form={settings.form} errors={settings.errors} update={settings.update} fieldId={fieldId} />
              </div>
              {conflict ? <ConflictNotice noticeRef={notice} theirs={conflict} form={settings.form} onResolve={settings.resolve} /> : null}
            </div>
          </div>

          <SaveBar
            barRef={bar}
            messageRef={barMessage}
            changes={settings.changes}
            busy={settings.busy}
            problem={problem}
            justSaved={settings.justSaved}
            onSave={save}
            onSignIn={settings.signInAgain}
            onDiscard={settings.discard}
          />
          <p role="status" className="sr-only">
            {settings.announce}
          </p>
          {/* Always on the page, so its words are spoken when they change. A conflict is said by its own notice. */}
          <p role="alert" className="sr-only">
            {problem && !settings.busy && problem.reason !== "conflict" ? PROBLEMS[problem.reason] : ""}
          </p>
        </div>
      </div>
    </BlockFrame>
  );
}
