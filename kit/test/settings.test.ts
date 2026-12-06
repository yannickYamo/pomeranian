// The settings form's rules: what counts as a change, a bad address, and a conflict settled.
import assert from "node:assert/strict";
import { test } from "node:test";

import { countChanges, initials, looksLikeEmail, SAVED, shownValue } from "../src/components/blocks/settings-page/data.ts";
import { findErrors, settle, without } from "../src/components/blocks/settings-page/logic.ts";

test("changes are counted per field, and a value put back is no change", () => {
  assert.equal(countChanges(SAVED, SAVED), 0);
  assert.equal(countChanges({ ...SAVED, name: "Lead", mentions: !SAVED.mentions }, SAVED), 2);
  assert.equal(countChanges({ ...SAVED, name: SAVED.name }, SAVED), 0);
});

test("an address needs an @ and a domain, and spaces around it are forgiven", () => {
  for (const ok of ["a@b", " owner@example.com ", "a.b+c@d-e.example"]) assert.equal(looksLikeEmail(ok), true, ok);
  for (const bad of ["", "abc", "a@", "@b", "a b@c", "a@b@c"]) assert.equal(looksLikeEmail(bad), false, bad);
});

test("each address at fault is named with its own words", () => {
  assert.deepEqual(findErrors(SAVED), {});
  assert.deepEqual(findErrors({ ...SAVED, email: "abc", invoiceEmail: " " }), {
    email: "An email address needs an @ and a domain.",
    invoiceEmail: "Enter an email address.",
  });
});

test("editing a field clears its error and leaves the others", () => {
  const errors = { email: "bad", invoiceEmail: "bad" };
  assert.deepEqual(without(errors, ["email"]), { invoiceEmail: "bad" });
  assert.equal(without(errors, ["name"]), errors);
});

test("Keep mine: theirs becomes the saved copy and the form keeps the person's value", () => {
  const form = { ...SAVED, name: "Lead" };
  const { base, next, rest } = settle({ name: "Admin" }, form, SAVED, "name", "mine");
  assert.equal(base.name, "Admin");
  assert.equal(next.name, "Lead");
  assert.deepEqual(rest, {});
  assert.equal(countChanges(next, base), 1);
});

test("Use theirs: the form takes their value and nothing is left to save", () => {
  const { base, next } = settle({ name: "Admin" }, { ...SAVED, name: "Lead" }, SAVED, "name", "theirs");
  assert.equal(next.name, "Admin");
  assert.equal(countChanges(next, base), 0);
});

test("with two fields at odds, settling one leaves the other to be asked", () => {
  const { rest } = settle({ name: "Admin", role: "Finance" }, { ...SAVED, name: "Lead", role: "Planner" }, SAVED, "name", "mine");
  assert.deepEqual(rest, { role: "Finance" });
});

test("a value is shown as its control shows it", () => {
  assert.equal(shownValue("mentions", true), "On");
  assert.equal(shownValue("timeZone", "Europe/Lisbon"), "Lisbon (WET)");
  assert.equal(shownValue("name", ""), "Empty");
});

test("initials come from the first two words, and a blank name is a question mark", () => {
  assert.equal(initials("workspace owner for the group"), "WO");
  assert.equal(initials("  "), "?");
});
