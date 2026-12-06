// The settings draft: only what the person edited comes back, and a field someone else
// saved meanwhile is asked about, never put back.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { SAVED, type SettingsForm } from "../src/components/blocks/settings-page/data.ts";
import { DRAFT_DAYS, keepDraft, readDraft } from "../src/components/blocks/settings-page/draft.ts";

const KEY = "draft";
let store = new Map<string, string>();
let broken = false;
beforeEach(() => {
  store = new Map();
  broken = false;
  const localStorage = {
    getItem: (key: string) => (broken ? fail() : (store.get(key) ?? null)),
    setItem: (key: string, value: string) => (broken ? fail() : void store.set(key, value)),
    removeItem: (key: string) => void store.delete(key),
  };
  Object.assign(globalThis, { window: { localStorage } });
});
const fail = (): never => {
  throw new Error("storage is off");
};
const edited = (patch: Partial<SettingsForm>): SettingsForm => ({ ...SAVED, ...patch });

test("with no key nothing is kept and the saved values are the form", () => {
  keepDraft(undefined, edited({ name: "Lead" }), SAVED, null);
  assert.equal(store.size, 0);
  assert.deepEqual(readDraft(undefined, SAVED), { form: SAVED, problem: null });
});

test("only the edited fields are kept, each with the value it started from", () => {
  keepDraft(KEY, edited({ name: "Lead", dailySummary: true }), SAVED, null);
  assert.deepEqual(JSON.parse(store.get(KEY)!).fields, { name: { mine: "Lead", was: SAVED.name }, dailySummary: { mine: true, was: false } });
});

test("a draft comes back over the saved values", () => {
  keepDraft(KEY, edited({ name: "Lead" }), SAVED, null);
  assert.deepEqual(readDraft(KEY, SAVED), { form: edited({ name: "Lead" }), problem: null });
});

test("a field the person never edited shows what someone else saved since", () => {
  keepDraft(KEY, edited({ name: "Lead" }), SAVED, null);
  const now = edited({ timeZone: "Europe/Lisbon" });
  assert.deepEqual(readDraft(KEY, now), { form: { ...now, name: "Lead" }, problem: null });
});

test("a field both edited comes back as a conflict, with theirs", () => {
  keepDraft(KEY, edited({ name: "Lead", role: "Planner" }), SAVED, null);
  const now = edited({ name: "Admin" });
  const restored = readDraft(KEY, now);
  assert.deepEqual(restored.form, { ...now, name: "Lead", role: "Planner" });
  assert.deepEqual(restored.problem, { reason: "conflict", theirs: { name: "Admin" } });
});

test("an open conflict is kept without its starting value, so it is asked again", () => {
  const now = edited({ name: "Admin" });
  keepDraft(KEY, { ...now, name: "Lead" }, now, { name: "Admin" });
  assert.deepEqual(JSON.parse(store.get(KEY)!).fields, { name: { mine: "Lead" } });
  assert.deepEqual(readDraft(KEY, now).problem, { reason: "conflict", theirs: { name: "Admin" } });
});

test("someone else saving the same value the person typed is no conflict and no change", () => {
  keepDraft(KEY, edited({ name: "Lead" }), SAVED, null);
  assert.deepEqual(readDraft(KEY, edited({ name: "Lead" })), { form: edited({ name: "Lead" }), problem: null });
});

test("saved or discarded, the draft is forgotten", () => {
  keepDraft(KEY, edited({ name: "Lead" }), SAVED, null);
  keepDraft(KEY, SAVED, SAVED, null);
  assert.equal(store.has(KEY), false);
});

test("a kept value of another kind, an unknown field and an old whole-form draft are ignored", () => {
  store.set(KEY, JSON.stringify({ at: Date.now(), fields: { name: { mine: 7, was: "x" }, gone: { mine: "x", was: "y" }, role: "Planner", email: null } }));
  assert.deepEqual(readDraft(KEY, SAVED), { form: SAVED, problem: null });
  store.set(KEY, JSON.stringify({ name: { mine: "Lead", was: SAVED.name } }));
  assert.deepEqual(readDraft(KEY, SAVED), { form: SAVED, problem: null });
});

test("a draft that is not JSON, or storage that is off, is not an error", () => {
  store.set(KEY, "{ not json");
  assert.deepEqual(readDraft(KEY, SAVED), { form: SAVED, problem: null });
  broken = true;
  assert.deepEqual(readDraft(KEY, SAVED), { form: SAVED, problem: null });
  assert.doesNotThrow(() => keepDraft(KEY, edited({ name: "Lead" }), SAVED, null));
});

test("a draft is restored within its days and forgotten after them", () => {
  const day = 86_400_000;
  const then = Date.UTC(2026, 0, 1);
  keepDraft(KEY, edited({ name: "Lead" }), SAVED, null, then);
  assert.equal(readDraft(KEY, SAVED, then + (DRAFT_DAYS - 1) * day).form.name, "Lead");
  assert.deepEqual(readDraft(KEY, SAVED, then + (DRAFT_DAYS + 1) * day), { form: SAVED, problem: null });
  assert.equal(store.has(KEY), false);
});

test("a draft dated in the future is not trusted", () => {
  keepDraft(KEY, edited({ name: "Lead" }), SAVED, null, Date.UTC(2030, 0, 1));
  assert.deepEqual(readDraft(KEY, SAVED, Date.UTC(2026, 0, 1)), { form: SAVED, problem: null });
});
