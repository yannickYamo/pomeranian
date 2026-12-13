// Walks every floor part of the kit through its states, for skills/pomeranian/scripts/measure.mjs.
// Every overlay is opened, measured, closed, and focus must be back on what opened it.

const focusedId = (page) =>
  page.evaluate(() => document.activeElement?.id ?? "");

async function focusIsBack(api, opener, part) {
  const now = await focusedId(api.page);
  api.assert(
    `${part}: focus returns to the opener`,
    now === opener,
    `focus is on "${now || "body"}", not #${opener}`,
  );
}

export default async function steps(api) {
  await fields(api);
  await overlays(api);
  await lists(api);
  await microInteractions(api);
  await assistant(api);
  await blocks(api);
  await scenes(api);
  await diorama(api);
  await shapes(api);
}

// ---- Floor parts ----
async function fields(api) {
  const { page, check, assert, firstErrorFocused } = api;

  // Button: pending, then done. Pending keeps focus on the button.
  await page.click("#save");
  await check("button: pending", { loading: true });
  assert(
    "button: pending keeps focus",
    (await focusedId(page)) === "save",
    "focus left the pending button",
  );
  await page.locator("#save:not([aria-busy])").waitFor();
  await check("button: saved");

  // Text field: empty, then malformed, then accepted. The error moves focus to the field.
  await page.click("#email-submit");
  await check("text field: error");
  await firstErrorFocused();
  const tied = await page.evaluate(() => {
    const field = document.getElementById("email");
    const error = document.getElementById("email-error");
    return (
      field?.getAttribute("aria-invalid") === "true" &&
      Boolean(error?.textContent?.trim()) &&
      (field.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .includes("email-error")
    );
  });
  assert(
    "text field: the error is tied to the field",
    tied,
    "aria-invalid or aria-describedby missing",
  );
  assert(
    "text field: the error moves focus to the field",
    (await focusedId(page)) === "email",
  );
  await page.fill("#email", "name.example");
  await page.click("#email-submit");
  await check("text field: error, no @");
  assert(
    "text field: focus back on the field after a second error",
    (await focusedId(page)) === "email",
  );
  await page.fill("#email", "someone@example.com");
  await page.click("#email-submit");
  await check("text field: accepted");

  // Select: open, choose, closed with focus back on the trigger.
  await page.click("#repeat");
  await page.getByRole("listbox").waitFor();
  await check("select: open");
  await page.getByRole("option", { name: "Every week" }).click();
  await page.getByRole("listbox").waitFor({ state: "hidden" });
  await check("select: chosen");
  assert(
    "select: shows the choice",
    (await page.locator("#repeat").textContent()).includes("Every week"),
  );
  await focusIsBack(api, "repeat", "select");

  // Checkbox and switch: both on.
  const box = page.getByRole("checkbox", { name: "Send me a weekly summary" });
  const toggle = page.getByRole("switch", { name: "Compact view" });
  await box.click();
  await toggle.click();
  await check("checkbox and switch: on");
  const on =
    (await box.getAttribute("aria-checked")) === "true" &&
    (await toggle.getAttribute("aria-checked")) === "true";
  assert("checkbox and switch: both read as checked", on);

  // Tabs: the second tab.
  await page.getByRole("tab", { name: "Activity" }).click();
  await check("tabs: second tab");
  assert(
    "tabs: the second tab is selected",
    (await page
      .getByRole("tab", { name: "Activity" })
      .getAttribute("aria-selected")) === "true",
  );
}

async function overlays(api) {
  const { page, check } = api;

  // Dialog: open, closed by Escape, then by its Cancel button.
  await page.click("#open-dialog");
  await page.getByRole("dialog").waitFor();
  await check("dialog: open");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await focusIsBack(api, "open-dialog", "dialog (Escape)");
  await page.click("#open-dialog");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel" })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await focusIsBack(api, "open-dialog", "dialog (Cancel)");

  // Drawer: open, closed by Escape, then by its Close button.
  await page.click("#open-drawer");
  await page.getByRole("dialog").waitFor();
  await check("drawer: open");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await focusIsBack(api, "open-drawer", "drawer (Escape)");
  await page.click("#open-drawer");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await focusIsBack(api, "open-drawer", "drawer (Close)");

  // Dropdown menu: open, closed by Escape.
  await page.click("#open-menu");
  await page.getByRole("menu").waitFor();
  await check("menu: open");
  await page.keyboard.press("Escape");
  await page.getByRole("menu").waitFor({ state: "hidden" });
  await focusIsBack(api, "open-menu", "menu");

  // Tooltip: shown on hover, and on keyboard focus.
  const tip = page.locator("[data-slot=tooltip-content]");
  await page.hover("#copy-link");
  await tip.waitFor();
  await check("tooltip: shown");
  await page.mouse.move(0, 0);
  await tip.waitFor({ state: "hidden" });
  await page.focus("#show-toast");
  await page.keyboard.press("Shift+Tab");
  await tip.waitFor();
  await check("tooltip: shown on focus");
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });

  // Toast: shown, its action pressed, then gone.
  await page.click("#show-toast");
  const toasts = page.locator("[data-sonner-toast]");
  await toasts.first().waitFor();
  await check("toast: shown");
  await toasts.getByRole("button", { name: "Undo" }).click();
  await page.mouse.move(0, 0);
  await toasts.filter({ hasText: "Change undone" }).waitFor();
  await check("toast: after its action");
  await toasts.first().waitFor({ state: "detached", timeout: 15000 });
}

async function lists(api) {
  const { page, check, assert } = api;

  // Accordion: the first item open.
  await page.getByRole("button", { name: "What is kept?" }).click();
  await check("accordion: open");
  assert(
    "accordion: the item reads as expanded",
    (await page
      .getByRole("button", { name: "What is kept?" })
      .getAttribute("aria-expanded")) === "true",
  );

  // List: loading, empty, error, retry, loaded, very long content.
  await page.click("#list-loading");
  await check("list: loading", { loading: true });
  await page.click("#list-empty");
  await check("list: empty");
  await page.click("#list-error");
  await check("list: error");
  await page.click("#list-retry");
  await check("list: retrying", { loading: true });
  // The list's own table: the data table further down is on the page the whole time.
  await page.locator("th", { hasText: /^Updated$/ }).waitFor();
  await check("list: loaded after retry");
  await page.click("#list-long");
  await check("list: long content");
}

// A face swap or a roll takes up to 400 ms; a state is measured once it has landed.
const landed = (page) => page.waitForTimeout(450);

// ---- Micro-interactions ----
async function microInteractions(api) {
  await presses(api);
  await holdToConfirm(api);
  await choices(api);
}

async function presses(api) {
  const { page, check, assert } = api;
  const attr = (selector, name) => page.locator(selector).getAttribute(name);

  // Number ticker: a change, a very large count, none.
  await page.click("#ticker-add");
  await landed(page);
  await check("number ticker: changed");
  assert(
    "number ticker: reads the new figure",
    (await page.locator("#ticker-value .sr-only").textContent()) === "170",
  );
  await page.click("#ticker-large");
  await landed(page);
  await check("number ticker: long content");
  await page.click("#ticker-zero");
  await landed(page);
  await check("number ticker: none");

  // Submit button: pending keeps focus and its width, then success; a failure names the retry.
  const width = (await page.locator("#submit-ok").boundingBox()).width;
  // The demo stays pending until the walk lets go, so the state is measured whole.
  await page.evaluate(
    () => (document.documentElement.dataset.holdPending = ""),
  );
  await page.click("#submit-ok");
  assert(
    "submit: pending keeps focus",
    (await focusedId(page)) === "submit-ok",
  );
  assert(
    "submit: pending keeps the width",
    Math.abs((await page.locator("#submit-ok").boundingBox()).width - width) <
      1,
  );
  assert(
    "submit: still pending when measured",
    (await page.locator("#submit-ok").getAttribute("data-status")) ===
      "pending",
  );
  await check("submit: pending", { loading: true });
  assert(
    "submit: pending through the measure",
    (await page.locator("#submit-ok").getAttribute("data-status")) ===
      "pending",
  );
  await page.evaluate(
    () => delete document.documentElement.dataset.holdPending,
  );
  await page.locator('#submit-ok[data-status="success"]').waitFor();
  await landed(page);
  await check("submit: success");
  await page.locator('#submit-ok[data-status="idle"]').waitFor();
  await page.click("#submit-fail");
  await page.locator('#submit-fail[data-status="failure"]').waitFor();
  await landed(page);
  await check("submit: failure");
  assert(
    "submit: a failure names the retry",
    (await page.locator("#submit-fail").innerText()).includes("Try again"),
  );

  // Undo button: the action runs at once and offers Undo; Undo reverses it; left alone, it commits.
  await page.click("#undo-archive");
  assert(
    "undo: the action ran at once",
    (await attr("#undo-archive", "data-pending")) === "true",
  );
  await landed(page);
  await check("undo: open");
  await page.click("#undo-archive");
  assert(
    "undo: Undo reverses it",
    (await attr("#undo-archive", "data-pending")) === "false",
  );
  await landed(page);
  await check("undo: undone");
  await page.click("#undo-archive");
  await page.mouse.move(0, 0);
  await page.focus("#ticker-add");
  await page
    .locator('#undo-archive[data-pending="false"]')
    .waitFor({ timeout: 10000 });
  await landed(page);
  await check("undo: committed");
}

async function holdToConfirm(api) {
  const { page, check, assert } = api;

  // Hold to confirm: a short press does nothing; a full hold confirms; the keyboard holds too.
  const hold = page.locator("#hold-delete");
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(250);
  assert(
    "hold: the press is answered at once",
    (await hold.getAttribute("data-status")) === "holding",
  );
  await page.mouse.up();
  assert(
    "hold: an early release does nothing",
    (await hold.getAttribute("data-status")) === "idle",
  );
  await page.mouse.down();
  const confirmed = page.locator('#hold-delete[data-status="confirmed"]');
  const held = await confirmed.waitFor({ timeout: 5000 }).then(
    () => true,
    () => false,
  );
  await page.mouse.up();
  assert("hold: a full hold confirms", held);
  await check("hold: confirmed");
  assert(
    "hold: still confirmed when measured",
    (await hold.getAttribute("data-status")) === "confirmed",
  );
  await page
    .locator('#hold-delete[data-status="idle"]')
    .waitFor({ timeout: 5000 });
  await page.focus("#hold-delete");
  await page.keyboard.down("Space");
  const keyed = await confirmed.waitFor({ timeout: 5000 }).then(
    () => true,
    () => false,
  );
  await page.keyboard.up("Space");
  assert("hold: the keyboard can hold", keyed);
  await page
    .locator('#hold-delete[data-status="idle"]')
    .waitFor({ timeout: 5000 });
}

async function choices(api) {
  const { page, check, assert } = api;
  const focusedText = () =>
    page.evaluate(() => document.activeElement?.textContent ?? "");

  // Status badge: syncing, synced, failed.
  await page.click("#badge-run");
  await landed(page);
  await check("status badge: pending", { loading: true });
  await page.locator('#badge-live[data-status="success"]').waitFor();
  await landed(page);
  await check("status badge: success");
  await page.click("#badge-fail");
  await page.locator('#badge-live[data-status="failure"]').waitFor();
  await landed(page);
  await check("status badge: failure");

  // Segmented control: chosen by pointer, then by arrows, which skip the unavailable option.
  await page.getByRole("radio", { name: "List", exact: true }).click();
  await landed(page);
  await check("segmented: chosen");
  await page.getByRole("radio", { name: "List", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  assert(
    "segmented: arrows skip the unavailable option",
    (await page
      .getByRole("radio", { name: "Board", exact: true })
      .getAttribute("aria-checked")) === "true",
  );
  assert(
    "segmented: focus follows the choice",
    (await focusedText()) === "Board",
  );
  await landed(page);
  await check("segmented: chosen by keyboard");
}

// ---- Assistant and agent ----
async function assistant(api) {
  const { page, check, assert } = api;
  const focusedText = () =>
    page.evaluate(() => document.activeElement?.textContent ?? "");
  const log = page.getByRole("log", { name: "Conversation" });

  // Empty, a draft, sent: thinking, then streaming; a follow-up typed mid-answer; stopped.
  await check("assistant: empty");
  await page.fill("#ai-field", "What is due this week?");
  await check("assistant: a draft");
  await page.focus("#ai-field");
  await page.keyboard.press("Enter");
  await log.getByText("Reading 4 projects").waitFor();
  await check("assistant: thinking", { loading: true });
  await page.locator("[data-streaming]").waitFor();
  await check("assistant: streaming", { loading: true });
  await page.fill("#ai-field", "Only the overdue ones");
  await page.getByRole("button", { name: "Stop the answer" }).waitFor();
  await check("assistant: a follow-up while it answers", { loading: true });
  await page.getByRole("button", { name: "Stop the answer" }).click();
  await page.getByText("Stopped. What arrived is kept.").waitFor();
  assert(
    "assistant: Stop puts focus in the field",
    (await focusedId(page)) === "ai-field",
  );
  assert(
    "assistant: the draft survives a stop",
    (await page.inputValue("#ai-field")) === "Only the overdue ones",
  );
  await check("assistant: stopped");

  for (const [id, name] of [
    ["answered", "answered"],
    ["error", "error"],
    ["disabled", "disabled"],
    ["long", "long content"],
  ]) {
    await page.click(`#ai-${id}`);
    if (id === "error")
      assert(
        "assistant: the error keeps the message",
        (await page.inputValue("#ai-field")).length > 0,
      );
    await check(`assistant: ${name}`);
  }

  // Tool approval: allow with undo, undo, allow again and let it run, then deny.
  const card = () => page.locator("#approval-card [role=group]").first();
  await check("approval: asking");
  await card().getByRole("button", { name: "Allow" }).click();
  assert("approval: focus lands on Undo", (await focusedText()) === "Undo");
  await landed(page);
  await check("approval: allowed, undo open");
  await card().getByRole("button", { name: "Undo" }).click();
  assert(
    "approval: Undo asks again, focus on Allow",
    (await focusedText()) === "Allow",
  );
  await landed(page);
  await check("approval: asking again");
  await card().getByRole("button", { name: "Allow" }).click();
  await card()
    .getByRole("button", { name: "Undo" })
    .waitFor({ state: "detached", timeout: 8000 });
  await landed(page);
  await check("approval: allowed");
  await page.click("#approval-reset");
  await card().getByRole("button", { name: "Deny" }).click();
  await landed(page);
  await check("approval: denied");
}

// ---- Blocks ----
const within = (page, id) =>
  page.evaluate(
    (id) =>
      Boolean(document.getElementById(id)?.contains(document.activeElement)),
    id,
  );

async function blocks(api) {
  await agentRun(api);
  await metricsBlock(api);
  await settingsBlock(api);
  await tableBlock(api);
}

async function agentRun(api) {
  const { page, check, assert } = api;

  // Agent run: review, approve, writing, done, the pull request, the steps opened.
  const run = page.locator("#agent-block");
  await check("agent run: waiting for review");
  await run.getByRole("button", { name: "Approve and write" }).click();
  assert(
    "agent run: focus stays in the run after approval",
    await within(page, "agent-block"),
  );
  await check("agent run: writing", { loading: true });
  await run.getByRole("button", { name: "Open pull request" }).waitFor();
  await check("agent run: done");
  await run.getByRole("button", { name: "Open pull request" }).click();
  assert(
    "agent run: focus stays in the run after opening",
    await within(page, "agent-block"),
  );
  await check("agent run: pull request opened");
  await run.getByRole("button", { name: /^Ran 8 steps/ }).click();
  await run.getByRole("button", { name: /^Planned/ }).click();
  await landed(page);
  await check("agent run: a step opened");

  // Empty, then started; failed, then retried; rejected; long content.
  await page.click("#agent-empty");
  await check("agent run: empty");
  await run.getByRole("button", { name: "Start the run" }).click();
  await check("agent run: running", { loading: true });
  await run.getByRole("button", { name: "Approve and write" }).waitFor();
  await page.click("#agent-failed");
  await check("agent run: failed");
  await run.getByRole("button", { name: /^Ran 7 steps/ }).click();
  await run.getByRole("button", { name: /^Ran the task tests/ }).click();
  await landed(page);
  await check("agent run: the failed step opened");
  await run.getByRole("button", { name: "Run the tests again" }).click();
  assert(
    "agent run: focus stays in the run after a retry",
    await within(page, "agent-block"),
  );
  await run.getByRole("button", { name: "Open pull request" }).waitFor();
  await check("agent run: done after a retry");
  await page.click("#agent-rejected");
  await check("agent run: rejected");
  await page.click("#agent-long");
  await check("agent run: long content");
}

async function metricsBlock(api) {
  const { page, check, assert } = api;

  // Metrics: a range, another figure, no comparison, a point inspected; then every state.
  const metrics = page.locator("#metrics-block");
  await metrics.getByRole("radio", { name: "7 days" }).click();
  await landed(page);
  await check("metrics: 7 days");
  await metrics.locator("label", { hasText: "Overdue tasks" }).click();
  assert(
    "metrics: the figure reads as chosen",
    await metrics.getByRole("radio", { name: /Overdue tasks/ }).isChecked(),
  );
  await check("metrics: another figure");
  await metrics.getByRole("switch").click();
  await check("metrics: no comparison");
  await metrics.getByRole("application").focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await landed(page);
  await check("metrics: a point inspected");
  await page.click("#metrics-loading");
  await check("metrics: loading", { loading: true });
  await page.click("#metrics-empty");
  await check("metrics: empty");
  await metrics.getByRole("button", { name: "Show the last 90 days" }).click();
  await metrics.locator("fieldset").waitFor();
  await page.click("#metrics-error");
  await check("metrics: error");
  await metrics.getByRole("button", { name: "Try again" }).click();
  assert(
    "metrics: focus stays in the block after a retry",
    await within(page, "metrics-block"),
  );
  await check("metrics: retrying", { loading: true });
  await metrics.locator("fieldset").waitFor();
  await check("metrics: loaded after retry");
  await page.click("#metrics-long");
  await check("metrics: long content");
}

async function settingsBlock(api) {
  const { page, check, assert } = api;

  // Settings: edited, saving, saved; another section; discarded; a bad address refused at its field.
  const settings = page.locator("section[aria-labelledby=settings-title]");
  const inSettings = () =>
    settings.evaluate((el) => el.contains(document.activeElement));
  const save = () =>
    settings.getByRole("button", { name: /^(Save|Try again)$/ });
  await settings.getByLabel("Full name").fill("Workspace Lead");
  await check("settings: edited");
  await save().click();
  await check("settings: saving", { loading: true });
  await settings.getByText("Changes saved", { exact: true }).waitFor();
  assert("settings: focus stays in the block after saving", await inSettings());
  await check("settings: saved");
  await settings.getByRole("tab", { name: "Notifications" }).click();
  await settings.getByRole("switch", { name: "Daily summary" }).click();
  await check("settings: another section, edited");
  await settings.getByRole("button", { name: "Discard" }).click();
  assert(
    "settings: focus stays in the block after discarding",
    await inSettings(),
  );
  // The state is the bar gone, not the bar fading: wait for it to leave on a slow machine.
  await settings
    .getByRole("button", { name: "Discard" })
    .waitFor({ state: "detached" });
  await check("settings: discarded");
  await settings.getByRole("tab", { name: "Billing" }).click();
  await settings.getByLabel("Send invoices to").fill("billing");
  await save().click();
  const field = settings.getByLabel("Send invoices to");
  assert(
    "settings: the error moves focus to the field",
    await field.evaluate((el) => el === document.activeElement),
  );
  assert(
    "settings: the field reads as invalid",
    (await field.getAttribute("aria-invalid")) === "true",
  );
  await check("settings: a bad address");

  // A save that fails keeps every change and offers a retry, which saves.
  await page.click("#settings-fails");
  await settings.getByLabel("Full name").fill("Workspace Lead");
  // The alert is on the page before it has anything to say: a role added with its words is often not spoken.
  const alert = settings.locator("p[role=alert]");
  assert(
    "settings: the alert is on the page, empty, before a save fails",
    (await alert.count()) === 1 && (await alert.innerText()) === "",
  );
  await save().click();
  await alert.filter({ hasText: "Not saved" }).waitFor();
  assert(
    "settings: a failed save is said by the alert, and Saving is not left standing",
    (await settings.getByRole("status").last().innerText()) === "",
    await settings.getByRole("status").last().innerText(),
  );
  assert(
    "settings: a failed save keeps the change",
    (await settings.getByLabel("Full name").inputValue()) === "Workspace Lead",
  );
  await check("settings: save failed");
  await save().click();
  await settings.getByText("Changes saved", { exact: true }).waitFor();
  await check("settings: saved after a retry");
  await settingsRecovery(api, settings);
  await page.click("#settings-long");
  await check("settings: long content");
}

// What a save does when it cannot save: signed out, offline, someone else's edit.
async function settingsRecovery({ page, check, assert }, settings) {
  const name = settings.getByLabel("Full name");
  const said = () => settings.getByRole("status").last().innerText();
  const inSettings = () =>
    settings.evaluate((el) => el.contains(document.activeElement));
  const saveAs = async (sample) => {
    await page.click(`#settings-${sample}`);
    await name.fill("Workspace Lead");
    await settings.getByRole("button", { name: "Save", exact: true }).click();
    await settings
      .getByRole("alert")
      .filter({ hasText: /kept here|Someone else/ })
      .waitFor();
    return (await name.inputValue()) === "Workspace Lead";
  };
  const saved = () =>
    settings.getByText("Changes saved", { exact: true }).waitFor();
  // What the demo's save was sent: how many times, and the name in the last one.
  const sent = async () => {
    const block = page.locator("#settings-block");
    return {
      saves: Number(await block.getAttribute("data-saves")),
      name: await block.getAttribute("data-sent-name"),
    };
  };

  assert("settings: signed out, the change is kept", await saveAs("signed-out"));
  await check("settings: signed out");
  await settings.getByRole("button", { name: "Sign in again" }).click();
  await saved();
  assert(
    "settings: after signing in the save resumes with nothing retyped",
    (await said()).startsWith("Signed in again.") && (await inSettings()),
    await said(),
  );
  assert(
    "settings: the resumed save sends the value that was typed",
    (await name.inputValue()) === "Workspace Lead" &&
      (await sent()).name === "Workspace Lead" &&
      (await sent()).saves === 2,
    JSON.stringify(await sent()),
  );
  await check("settings: saved after signing in");
  await settingsShortcut({ assert }, { name, saveAs, saved, said, sent });

  assert("settings: offline, the change is kept", await saveAs("offline"));
  await check("settings: offline");
  // The connection can be reported back more than once: the save still goes once.
  await page.evaluate(() => {
    window.dispatchEvent(new Event("online"));
    window.dispatchEvent(new Event("online"));
  });
  await saved();
  assert(
    "settings: back online, the save goes again by itself",
    (await said()).startsWith("Back online. 1 change saved."),
    await said(),
  );
  assert(
    "settings: back online, the save is sent once",
    (await sent()).saves === 2,
    JSON.stringify(await sent()),
  );
  await check("settings: saved once back online");

  // A resumed save is checked like any other: an address broken meanwhile is refused at its field.
  await saveAs("offline");
  const email = settings.getByLabel("Email", { exact: true });
  await email.fill("abc");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await settings.getByText("An email address needs").waitFor();
  assert(
    "settings: back online, a bad address is refused and not sent",
    (await email.getAttribute("aria-invalid")) === "true" &&
      (await email.evaluate((el) => el === document.activeElement)) &&
      (await sent()).saves === 1,
    JSON.stringify(await sent()),
  );
  await check("settings: back online with a bad address");
  await settingsConflict({ page, check, assert }, settings, saveAs, saved);
  await settingsDraft({ page, check, assert }, settings);
}

// The shortcut takes the same path as the button: signed out, it signs in, never sends blind.
async function settingsShortcut({ assert }, { name, saveAs, saved, said, sent }) {
  await saveAs("signed-out");
  await name.press("Control+s");
  await saved();
  assert(
    "settings: signed out, the shortcut signs in again before it saves",
    (await said()).startsWith("Signed in again.") && (await sent()).saves === 2,
    `${await said()} | ${JSON.stringify(await sent())}`,
  );
}

// Unsaved edits kept on the device: they come back when the block is opened again, and go once discarded.
async function settingsDraft({ page, check, assert }, settings) {
  const name = settings.getByLabel("Full name");
  await page.click("#settings-draft");
  const first = await name.inputValue();
  await name.fill("Workspace Lead");
  await page.click("#settings-draft");
  assert(
    "settings: a draft comes back when the block is opened again",
    (await name.inputValue()) === "Workspace Lead" &&
      (await settings.getByText("unsaved change").count()) === 1,
    await name.inputValue(),
  );
  await check("settings: draft restored");
  await settings.getByRole("button", { name: "Discard" }).click();
  await page.click("#settings-draft");
  assert(
    "settings: a discarded draft is forgotten",
    (await name.inputValue()) === first,
    await name.inputValue(),
  );
  await settingsDraftMeanwhile({ page, check, assert }, settings);
}

// A draft opened after someone else saved: a field the person never touched shows what is
// saved now, and a field both changed is asked about, not overwritten.
async function settingsDraftMeanwhile({ page, check, assert }, settings) {
  const name = settings.getByLabel("Full name");
  const role = settings.getByLabel("Role");
  const notice = settings.getByRole("alert").filter({ hasText: "Someone else" });
  await page.click("#settings-draft");
  await role.fill("Delivery lead");
  await page.click("#settings-draft-theirs");
  assert(
    "settings: a draft brings back only the field that was edited, over what is saved now",
    (await role.inputValue()) === "Delivery lead" &&
      (await name.inputValue()) === "Workspace Admin" &&
      /unsaved change$/.test((await settings.getByText("unsaved change").innerText()).trim()) &&
      (await notice.count()) === 0,
    `${await role.inputValue()} | ${await name.inputValue()}`,
  );
  await check("settings: draft restored over someone else's save");
  await settings.getByRole("button", { name: "Discard" }).click();

  await page.click("#settings-draft");
  await name.fill("Workspace Lead");
  await page.click("#settings-draft-theirs");
  await notice.waitFor();
  const shown = await notice.innerText();
  assert(
    "settings: a drafted field someone else saved since is asked about",
    shown.includes("Workspace Lead") && shown.includes("Workspace Admin"),
    shown,
  );
  // Opened once more before it is settled, the question is still there.
  await page.click("#settings-draft-theirs");
  assert(
    "settings: an unsettled draft conflict comes back with the draft",
    (await notice.count()) === 1,
  );
  await check("settings: draft at odds with someone else's save");
  await notice.getByRole("button", { name: "Use theirs" }).click();
  await notice.waitFor({ state: "detached" });
  await page.click("#settings-draft-theirs");
  assert(
    "settings: a settled draft conflict is forgotten",
    (await name.inputValue()) === "Workspace Admin" && (await notice.count()) === 0,
    await name.inputValue(),
  );
}

async function settingsConflict({ check, assert }, settings, saveAs, saved) {
  const name = settings.getByLabel("Full name");
  const notice = settings.getByRole("alert").filter({ hasText: "Someone else" });
  const inSettings = () =>
    settings.evaluate((el) => el.contains(document.activeElement));

  assert("settings: a conflict overwrites nothing", await saveAs("conflict"));
  await notice.waitFor();
  const shown = await notice.innerText();
  assert(
    "settings: a conflict shows their value beside yours",
    shown.includes("Workspace Lead") && shown.includes("Workspace Admin"),
    shown,
  );
  assert(
    "settings: a conflict moves focus to its notice",
    await notice.evaluate((el) => el === document.activeElement),
  );
  await check("settings: edit conflict");
  await notice.getByRole("button", { name: "Keep mine" }).click();
  assert("settings: focus stays in the block after Keep mine", await inSettings());
  await saved();
  assert(
    "settings: Keep mine saves your value",
    (await name.inputValue()) === "Workspace Lead",
  );
  await check("settings: conflict settled, mine kept");

  await saveAs("conflict");
  await notice.getByRole("button", { name: "Use theirs" }).click();
  await notice.waitFor({ state: "detached" });
  const left = await settings.getByRole("status").last().innerText();
  assert(
    "settings: Use theirs takes their value and leaves nothing to save",
    (await name.inputValue()) === "Workspace Admin" &&
      (await inSettings()) &&
      left === "Their value is kept. Nothing is left to save." &&
      (await settings.getByRole("button", { name: "Save", exact: true }).count()) === 0,
    `${await name.inputValue()} | ${left}`,
  );
  await check("settings: conflict settled, theirs used");

  // Discard in a conflict never puts back the value someone else has replaced.
  await saveAs("conflict");
  await settings.getByRole("button", { name: "Discard" }).click();
  await notice.waitFor({ state: "detached" });
  assert(
    "settings: Discard in a conflict shows their value, not the stale one",
    (await name.inputValue()) === "Workspace Admin" && (await inSettings()),
    await name.inputValue(),
  );
  await check("settings: conflict discarded");
}

// The data table: sorted, filtered, ticked, archived and undone, paged; then every state.
async function tableBlock(api) {
  const { page, check, assert } = api;
  const table = page.locator("#table-block");
  const count = () => table.getByRole("status").first().innerText();
  const head = (name) => table.getByRole("columnheader", { name });
  const amounts = async () =>
    (await table.locator("tbody tr td:last-child").allInnerTexts()).map((text) =>
      Number(text.replace(/[^0-9.]/g, "")),
    );
  const said = () => table.getByRole("status").last().innerText();
  await table.scrollIntoViewIfNeeded();
  await check("table: default");

  const unsorted = await amounts();
  await head("Amount").getByRole("button").click();
  const rising = await amounts();
  assert(
    "table: a press on a header sorts by it",
    rising.join() !== unsorted.join() &&
      rising.every((value, i) => i === 0 || value >= rising[i - 1]),
    rising.join(" "),
  );
  assert(
    "table: the sorted column says so",
    (await head("Amount").getAttribute("aria-sort")) === "ascending",
  );
  assert(
    "table: the sort is announced",
    (await said()) === "Sorted by Amount, ascending.",
    await said(),
  );
  await check("table: sorted");
  await head("Amount").getByRole("button").click();
  const falling = await amounts();
  assert(
    "table: a second press reverses the order",
    (await head("Amount").getAttribute("aria-sort")) === "descending" &&
      falling.length === 10 &&
      falling.every((value, i) => i === 0 || value <= falling[i - 1]),
    falling.join(" "),
  );
  await tableSelection(api, table, head);

  await tableFilter(api, table, count);
  await tableArchive(api, table, count);

  const next = table.getByRole("button", { name: "Next" });
  await next.click();
  assert(
    "table: focus stays in the block after paging",
    await within(page, "table-block"),
  );
  assert(
    "table: the range shown is announced",
    (await said()) === "11–20 of 46",
    await said(),
  );
  await check("table: the second page");
  // To the last page, where Next has nothing left to do: focus must not fall to the page.
  for (let i = 0; i < 3; i++) await next.click();
  assert(
    "table: on the last page Next is off and focus stays in the block",
    (await next.getAttribute("aria-disabled")) === "true" &&
      (await said()) === "41–46 of 46" &&
      (await within(page, "table-block")),
    `${await next.getAttribute("aria-disabled")} | ${await said()}`,
  );
  await check("table: the last page");
  // A new order starts at its first row.
  await head("Customer").getByRole("button").click();
  assert(
    "table: sorting goes back to the first page",
    (await table.getByRole("button", { name: "Previous" }).getAttribute("aria-disabled")) === "true",
  );
  await tableStates(api, table);
}

// Ticking: select all ticks the page, and a sort starts the selection afresh, so a bulk
// action never touches a row that has moved off screen.
async function tableSelection({ assert }, table, head) {
  const rows = table.getByRole("checkbox", { name: /^Select INV/ });
  const all = table.getByRole("checkbox", { name: /^Select all/ });
  const ticked = () => table.locator("tbody [role=checkbox][aria-checked=true]").count();
  assert(
    "table: select all is named for the rows it ticks",
    (await all.getAttribute("aria-label")) === "Select all 10 invoices on this page",
    await all.getAttribute("aria-label"),
  );
  await all.click();
  assert(
    "table: select all ticks every row on the page",
    (await ticked()) === 10 &&
      (await table.getByText("10 selected", { exact: true }).count()) === 1,
    String(await ticked()),
  );
  await all.click();
  await rows.nth(0).click();
  await rows.nth(1).click();
  await head("Invoice").getByRole("button").click();
  assert(
    "table: a sort starts the selection afresh",
    (await ticked()) === 0 &&
      (await all.getAttribute("aria-checked")) === "false" &&
      (await table.getByText(/ selected$/).count()) === 0,
    String(await ticked()),
  );
}

async function tableFilter({ check, assert }, table, count) {
  // Typed, as a person does, so the rows leaving count as the answer to a key.
  const search = table.getByRole("searchbox");
  await search.pressSequentially("bakery");
  assert(
    "table: the count of matches is announced",
    (await count()) === "6 of 48 invoices",
    await count(),
  );
  await check("table: filtered");
  await search.fill("");
  await search.pressSequentially("zzz");
  await check("table: nothing matches the filter");
  await table.getByRole("button", { name: "Clear filter" }).click();
  assert(
    "table: clearing the filter puts focus in it and brings the rows back",
    (await search.evaluate((el) => el === document.activeElement)) &&
      (await count()) === "48 invoices",
    await count(),
  );
}

async function tableArchive({ page, check, assert }, table, count) {
  const rows = table.getByRole("checkbox", { name: /^Select INV/ });
  const all = table.getByRole("checkbox", { name: /^Select all/ });
  const first = await rows.nth(0).getAttribute("aria-label");
  const second = await rows.nth(1).getAttribute("aria-label");
  await rows.nth(0).click();
  await rows.nth(1).click();
  assert(
    "table: some rows ticked shows on select all as mixed",
    (await all.getAttribute("aria-checked")) === "mixed",
  );
  await check("table: rows selected");
  await table.getByRole("button", { name: "Archive" }).click();
  assert(
    "table: focus stays in the block after archiving",
    await within(page, "table-block"),
  );
  assert(
    "table: archived rows leave at once",
    (await count()) === "46 invoices",
    await count(),
  );
  await landed(page);
  await check("table: archived, undo open");
  await table.getByRole("button", { name: "Undo" }).click();
  assert(
    "table: undo restores the rows, ticked as they were",
    (await count()) === "48 invoices" &&
      (await rows.nth(0).getAttribute("aria-label")) === first &&
      (await rows.nth(1).getAttribute("aria-label")) === second &&
      (await rows.nth(0).getAttribute("aria-checked")) === "true" &&
      (await rows.nth(1).getAttribute("aria-checked")) === "true",
    await count(),
  );
  await landed(page);
  await check("table: restored");
  await table.getByRole("button", { name: "Archive" }).click();
  await table
    .getByRole("button", { name: "Undo" })
    .waitFor({ state: "detached", timeout: 8000 });
  assert(
    "table: focus stays in the block once the archive is final",
    await within(page, "table-block"),
  );
  await check("table: archived for good");
}

async function tableStates({ page, check, assert }, table) {
  await page.click("#table-loading");
  await check("table: loading", { loading: true });
  await page.click("#table-empty");
  await check("table: empty");
  await table.getByRole("button", { name: "Show the sample invoices" }).click();
  assert(
    "table: focus stays in the block after the empty action",
    await within(page, "table-block"),
  );
  const rows = table.getByRole("checkbox", { name: /^Select INV/ });
  const retry = async () => {
    await table.getByRole("button", { name: "Try again" }).click();
    const inside = await within(page, "table-block");
    await rows.first().waitFor();
    return inside;
  };
  await page.click("#table-error");
  assert(
    "table: a failed first load shows no count and no rows",
    (await rows.count()) === 0 && (await table.getByRole("searchbox").count()) === 0,
  );
  await check("table: error");
  await table.getByRole("button", { name: "Try again" }).click();
  assert(
    "table: focus stays in the block after a retry",
    await within(page, "table-block"),
  );
  await check("table: retrying", { loading: true });
  await rows.first().waitFor();
  await check("table: loaded after retry");
  await page.click("#table-stale");
  assert(
    "table: a failed refresh keeps the rows on screen and claims no count",
    (await rows.count()) === 10 &&
      (await table.getByRole("alert").count()) === 1 &&
      (await table.getByRole("status").first().innerText()) === "",
    String(await rows.count()),
  );
  await check("table: refresh failed, rows kept");
  assert("table: focus stays in the block after retrying a refresh", await retry());

  // An archive the person saw happen is made final even if the table leaves inside the undo window.
  const leaving = (await rows.nth(0).getAttribute("aria-label")).replace("Select ", "");
  await rows.nth(0).click();
  await table.getByRole("button", { name: "Archive" }).click();
  await page.click("#table-long");
  const archived = (await table.getAttribute("data-archived")) ?? "";
  assert(
    "table: an archive is made final when the table leaves before the undo runs out",
    archived.split(" ").includes(leaving),
    `${leaving} not in "${archived}"`,
  );
  await check("table: long content");
  // A cut cell opens in place by a press, so its whole text is reached by key and touch.
  const cut = table.locator("tbody button[aria-expanded=false]");
  if (await cut.count()) {
    await cut.first().click();
    assert(
      "table: a cut cell opens in place",
      (await table.locator("tbody button[aria-expanded=true]").count()) === 1 &&
        (await within(page, "table-block")),
    );
    await check("table: long content, a cell opened");
  }
  await page.click("#table-one");
  await check("table: one row");
}

// ---- Scenes ----
// A product on a stage: every way to change the item, the change said, and the dark ground.
async function productStage({ page, check, assert }) {
  const block = page.locator("#product-stage-block");
  const stage = block.locator("[data-product-stage]");
  const said = () => block.getByRole("status").innerText();
  const ground = () => stage.locator("> div").first().evaluate((el) => getComputedStyle(el).backgroundColor);
  await block.scrollIntoViewIfNeeded();
  await check("stage: default");
  const first = await ground();
  await block.getByRole("button", { name: "Next" }).click();
  await block.getByRole("heading", { name: "Mango smoothie" }).waitFor();
  await page.waitForTimeout(500);
  assert(
    "stage: Next shows the next item, says so, and the ground changes with it",
    (await said()) === "Mango smoothie, 2 of 3" && (await ground()) !== first,
    `${await said()} | ${await ground()}`,
  );
  await check("stage: second item");
  await block.getByRole("button", { name: "Mango smoothie" }).focus();
  await page.keyboard.press("ArrowRight");
  await block.getByRole("heading", { name: "Greens smoothie" }).waitFor();
  await page.waitForTimeout(500);
  assert(
    "stage: the arrow keys change the item from the picker",
    (await said()) === "Greens smoothie, 3 of 3",
    await said(),
  );
  await check("stage: dark ground");
  await block.getByRole("button", { name: "Add to bag" }).click();
  assert(
    "stage: the action acts on the item on the stage",
    (await page.locator("#product-stage-block + [role=status]").innerText()) === "Greens smoothie added to your bag.",
  );
  await page.click("#stage-still");
  await block.getByRole("button", { name: "Next" }).click();
  await block.getByRole("heading", { name: "Mango smoothie" }).waitFor();
  assert(
    "stage: still, the item changes and nothing travels",
    (await stage.getAttribute("data-product-stage")) === "still",
  );
  await check("stage: reduced motion");
  await page.click("#stage-long");
  await check("stage: long content");
  await page.click("#stage-one");
  assert(
    "stage: one item has no picker",
    (await block.getByRole("button", { name: "Next" }).count()) === 0,
  );
  await check("stage: one item");
}

// A film scrubbed by the scroll: the poster first, the frame and the chapter follow the
// scroll, the stage stays put for one screen, and every chapter's words are in the page.
async function scrollFilm({ page, check, assert }) {
  const film = page.locator("#scroll-film-block [data-scroll-film]");
  const to = (part) =>
    film.evaluate((el, at) => {
      const track = el.firstElementChild;
      const span = track.offsetHeight - track.firstElementChild.offsetHeight;
      scrollTo(0, track.getBoundingClientRect().top + scrollY + span * at);
    }, part);
  const shown = () => film.locator("[data-film-chapter=shown] h3").allInnerTexts();
  const reached = (part) =>
    page.waitForFunction(
      (at) => Math.abs(Number(document.querySelector("#scroll-film-block [data-film-progress]")?.dataset.filmProgress) - at) < 0.03,
      part,
    );
  await to(0);
  await film.locator("canvas:not(.invisible)").waitFor();
  assert(
    "film: every chapter's words are in the page from the start",
    (await film.locator("h3").count()) === 3 && (await film.locator("img").getAttribute("alt")).length > 20,
  );
  await check("film: the start");
  await to(0.5);
  await reached(0.5);
  await page.waitForTimeout(400);
  assert(
    "film: midway, the second chapter is shown and the stage has stayed put",
    (await shown()).join() === "First light" &&
      Math.abs(await film.evaluate((el) => el.firstElementChild.firstElementChild.getBoundingClientRect().top)) < 2,
    (await shown()).join(),
  );
  await check("film: midway");
  await to(1);
  await reached(1.0);
  await page.waitForTimeout(400);
  assert("film: the end shows the last chapter", (await shown()).join() === "Open for the day", (await shown()).join());
  assert(
    "film: the stage is held for one screen of scrolling, no more",
    await film.evaluate((el) => el.firstElementChild.offsetHeight <= el.firstElementChild.firstElementChild.offsetHeight * 2 + 1),
  );
  await check("film: the end");
  await page.click("#film-still");
  const still = page.locator("#scroll-film-block [data-scroll-film=still]");
  await still.waitFor();
  assert(
    "film: still, it is the poster with every chapter set out",
    (await still.locator("canvas").count()) === 0 && (await still.locator("[data-film-chapter=shown]").count()) === 3,
  );
  await check("film: reduced motion");
  await page.click("#film-long");
  await check("film: long content");
}

// The atmospheres: each is drawn and moving, pauses on its control, and rests as one frame
// under reduced motion with no control to pause.
async function atmosphere({ page, check, assert }) {
  const block = page.locator("#atmosphere-block");
  const scene = block.locator("[data-atmosphere]");
  const frames = async () => Number((await block.locator("canvas").getAttribute("data-frames")) ?? 0);
  const moving = async () => {
    const before = await frames();
    await page.waitForFunction((was) => Number(document.querySelector("#atmosphere-block canvas")?.dataset.frames ?? 0) > was + 2, before, { timeout: 15_000 }).catch(() => {});
    return (await frames()) > before + 2;
  };
  await block.scrollIntoViewIfNeeded();
  for (const kind of ["nebula", "galaxy", "eclipse", "horizon", "aurora", "rift"]) {
    await page.locator(`#atmosphere-${kind}`).click();
    await block.locator(`[data-atmosphere=${kind}][data-state=live]`).waitFor({ timeout: 15_000 }).catch(() => {});
    assert(`atmosphere: the ${kind} is drawn and moving`, (await scene.getAttribute("data-state")) === "live" && (await moving()), await scene.getAttribute("data-state"));
    await check(`atmosphere: ${kind}`);
  }
  // A lost context leaves the ground; when the browser gives it back, the sky comes back.
  // The extension is kept from before the loss: a lost context hands out none.
  const context = (call) =>
    block.locator("canvas").evaluate((el, name) => {
      el.lose ??= el.getContext("webgl2")?.getExtension("WEBGL_lose_context");
      el.lose?.[name]();
    }, call);
  await context("loseContext");
  await block.locator("[data-state=plain]").waitFor({ timeout: 5_000 }).catch(() => {});
  const plain = (await scene.getAttribute("data-state")) === "plain";
  await context("restoreContext");
  await block.locator("[data-state=live]").waitFor({ timeout: 15_000 }).catch(() => {});
  assert("atmosphere: a lost context shows the ground, and the sky returns with it", plain && (await moving()), await scene.getAttribute("data-state"));
  const pause = block.getByRole("button", { name: "Pause the background" });
  await pause.click();
  await block.locator("[data-state=paused]").waitFor();
  assert("atmosphere: Pause stops the drawing and the control says so", !(await moving()) && (await block.getByRole("button", { name: "Play the background" }).getAttribute("aria-pressed")) === "true");
  await check("atmosphere: paused");
  await page.locator("#atmosphere-own").click();
  await block.locator("[data-state=live]").waitFor({ timeout: 15_000 }).catch(() => {});
  assert("atmosphere: a project's colours set the ground", (await scene.evaluate((el) => getComputedStyle(el).backgroundColor)) === "rgb(12, 10, 9)");
  await check("atmosphere: own colours");
  await page.locator("#atmosphere-still").click();
  await block.locator("[data-state=still]").waitFor();
  assert("atmosphere: reduced motion is one frame with no pause control", !(await moving()) && (await block.getByRole("button").count()) === 1, `${await block.getByRole("button").count()} buttons`);
  await check("atmosphere: reduced motion");
}

async function stageScenes(api) {
  await atmosphere(api);
  await productStage(api);
  await scrollFilm(api);
}

async function scenes(api) {
  await stageScenes(api);
  const { page, check, assert } = api;
  const scene = page.locator("#iso-scene");
  const current = () => scene.locator("li[aria-current=step]").innerText();
  const flowing = async () =>
    (await scene.getAttribute("data-flowing")) === "true";

  // Default: named for what it shows, the first stage active, its route flowing.
  await scene.scrollIntoViewIfNeeded();
  await landed(page);
  await check("iso scene: default");
  // The steps are read once, from the list of names; the figure's name is one line without them.
  const named = (await scene.getAttribute("aria-label")) ?? "";
  assert(
    "iso scene: the figure says what the process is",
    named.startsWith("A process in 3 steps") && !named.includes("Check"),
    named,
  );
  assert(
    "iso scene: the drawing is hidden from screen readers",
    (await scene.locator(":scope > div > svg").getAttribute("aria-hidden")) ===
      "true",
  );
  assert(
    "iso scene: the list reads the steps in order",
    (await scene.locator("li").allInnerTexts())
      .join(" ")
      .replace(/\s+/g, " ") === "Draft Check Ship",
  );

  // Each stage made active by the segmented control: the highlight and the flow follow it.
  for (const name of ["Check", "Ship", "Draft"]) {
    await page
      .locator("#scene-step")
      .getByRole("radio", { name, exact: true })
      .click();
    await landed(page);
    await check(`iso scene: ${name} active`);
    assert(
      `iso scene: ${name} reads as the current step`,
      (await current()).includes(name),
    );
  }

  // The loop has a pause; paused, nothing flows.
  await scene.getByRole("button", { name: "Pause the flow" }).click();
  assert("iso scene: pause stops the flow", !(await flowing()));
  await check("iso scene: paused");
  await scene.getByRole("button", { name: "Play the flow" }).click();
  assert("iso scene: play starts it again", await flowing());

  // Reduced motion: still, final state, no loop and so no pause control.
  await page.click("#scene-still");
  await landed(page);
  assert(
    "iso scene: still under reduced motion",
    !(await flowing()) && (await scene.getByRole("button").count()) === 0,
  );
  await check("iso scene: reduced motion");

  // A long label, then two and five stages.
  for (const [id, count] of [
    ["long", 3],
    ["two", 2],
    ["five", 5],
  ]) {
    await page.click(`#scene-${id}`);
    await landed(page);
    assert(
      `iso scene: ${id} shows ${count} stage names`,
      (await scene.locator("li").count()) === count,
    );
    await check(`iso scene: ${id}`);
  }
  await isoDetail(api);
  await page.click("#scene-default");
  await layerStack(api);
}

// Product detail: the caller's screen on the laptop's glass, a figure under each step, its own name.
async function isoDetail(api) {
  const { page, check, assert } = api;
  const scene = page.locator("#iso-scene");
  await page.click("#scene-detail");
  await landed(page);
  const glass = scene.locator("foreignObject[data-iso-screen]");
  assert(
    "iso scene detail: the product's screen is on the glass",
    (await glass.count()) === 1 &&
      ((await glass.textContent()) ?? "").includes("Order 1042"),
  );
  const box = await glass.boundingBox();
  assert(
    "iso scene detail: the screen sits inside the drawing",
    Boolean(box) && box.width > 20 && box.height > 10,
    JSON.stringify(box),
  );
  assert(
    "iso scene detail: each step shows its figure",
    (await scene.locator("li").allInnerTexts()).join(" ").includes("240 today"),
  );
  assert(
    "iso scene detail: the caller's name",
    ((await scene.getAttribute("aria-label")) ?? "").startsWith(
      "How an order moves",
    ),
  );
  await check("iso scene: product detail");
}

// The positions of the travelling points, to tell whether they move.
const dotPlaces = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("#layer-stack-block [data-travel-dot]")]
      .map((dot) => getComputedStyle(dot).transform)
      .join("|"),
  );

// Off screen the points pause once the observer has said so: up to 2 s on a slow machine,
// then they must hold for 300 ms.
async function heldStill(page) {
  for (const until = Date.now() + 2000; Date.now() < until;) {
    const at = await dotPlaces(page);
    await page.waitForTimeout(300);
    if (at === (await dotPlaces(page))) return true;
  }
  return false;
}

// Whether the points move, read until they do: the loop starts once the block is seen.
async function travelling(page) {
  for (const until = Date.now() + 2000; Date.now() < until;) {
    const at = await dotPlaces(page);
    await page.waitForTimeout(300);
    if (at !== (await dotPlaces(page))) return true;
  }
  return false;
}

async function layerStack(api) {
  const { page, check, assert } = api;
  const block = page.locator("#layer-stack-block");
  const planes = () => block.locator("[data-layer]").count();
  const pause = block.getByRole("button", {
    name: /^(Pause|Play) the moving points$/,
  });

  // Default: opened on arrival, points travelling, a pause control of 44 px, a list for screen readers.
  await block.scrollIntoViewIfNeeded();
  await landed(page);
  await check("layer stack: default");
  const box = await pause.boundingBox();
  assert(
    "layer stack: the pause control is 44 px",
    box && box.width >= 44 && box.height >= 44,
    JSON.stringify(box),
  );
  assert(
    "layer stack: a hidden list names the layers in order",
    (await block.locator("ol.sr-only li").allTextContents())
      .join(" ")
      .startsWith("Your tools"),
  );
  assert("layer stack: the points travel", await travelling(page));

  // Off screen, the points stop; paused, they stop where they are.
  await page.evaluate(() => window.scrollTo(0, 0));
  assert(
    "layer stack: off screen, the points are paused",
    await heldStill(page),
  );
  await block.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await pause.click();
  assert(
    "layer stack: the control now offers Play",
    (await pause.getAttribute("aria-label")) === "Play the moving points",
  );
  assert("layer stack: paused, the points hold still", await heldStill(page));
  await check("layer stack: paused");

  // A label focused lifts its layer.
  await page.focus('[data-layer-label="assistant"]');
  await landed(page);
  assert(
    "layer stack: focus lifts the layer",
    (await block
      .locator('[data-layer="assistant"]')
      .getAttribute("data-active")) === "true",
  );
  await check("layer stack: a layer focused");
  await layerStackSamples(api, planes);
}

async function layerStackSamples(api, planes) {
  const { page, check, assert } = api;
  const block = page.locator("#layer-stack-block");
  await page.click("#stack-focused");
  await landed(page);
  assert(
    "layer stack: the lifted label reads as pressed",
    (await page.getAttribute(
      '#layer-stack-block [data-layer-label="assistant"]',
      "aria-pressed",
    )) === "true",
  );
  await check("layer stack: a layer lifted");
  await page.click("#stack-still");
  await landed(page);
  assert(
    "layer stack: still has no pause control and no moving points",
    (await block.getByRole("button", { name: /moving points/ }).count()) === 0,
  );
  await check("layer stack: reduced motion");
  for (const [id, count] of [
    ["two", 2],
    ["five", 5],
    ["long", 3],
  ]) {
    await page.click(`#stack-${id}`);
    await landed(page);
    assert(
      `layer stack: ${id} draws ${count} planes`,
      (await planes()) === count,
    );
    await check(
      `layer stack: ${id === "long" ? "long label" : `${id} layers`}`,
    );
  }

  // Product detail: each label carries the product's figure under it, in the label's own name.
  await page.click("#stack-detail");
  await landed(page);
  const label = block.locator('[data-layer-label="data"]');
  assert(
    "layer stack detail: the figure sits under its label",
    (await label.innerText()).includes("48,210 records"),
  );
  const pressed = await block
    .getByRole("button", { name: /Play|Pause/ })
    .getAttribute("aria-pressed");
  assert(
    "layer stack detail: the pause control states whether it is pressed",
    pressed === "false",
    String(pressed),
  );
  await check("layer stack: product detail");
}

// The diorama is measured as this browser draws it: live where it has WebGL, the still
// image where it has none. Either way the labels are real text and a list names each station.
async function dioramaState(api, value, stations) {
  const { page, assert } = api;
  const figure = page.locator("[data-diorama]");
  await page.click(`#diorama-${value}`);
  await page
    .locator("section[aria-labelledby=diorama-title]")
    .scrollIntoViewIfNeeded();
  if (value !== "loading")
    await page
      .locator('[data-diorama]:not([data-diorama="loading"])')
      .waitFor({ timeout: 20000 });
  const mode = await figure.getAttribute("data-diorama");
  await figure
    .locator(".diorama-label")
    .nth(stations - 1)
    .waitFor();
  assert(
    `diorama ${value}: a list names every station`,
    (await figure.locator("figcaption li").count()) === stations,
  );
  const hidden = await figure.evaluate((el) =>
    [...el.querySelectorAll("canvas, img")].every((pic) =>
      pic.closest("[aria-hidden=true]"),
    ),
  );
  assert(`diorama ${value}: the drawing is hidden from screen readers`, hidden);
  return mode;
}

async function diorama(api) {
  const { page, check, assert } = api;
  const figure = page.locator("[data-diorama]");
  const pause = figure.locator("[data-diorama-pause]");

  // Default: live and moving, with a pause button of 44 px; or the still where WebGL is missing.
  const mode = await dioramaState(api, "default", 4);
  // The measuring browser draws WebGL in software, so the live checks below always run.
  assert(
    "diorama: the scene is live in the measuring browser",
    mode === "live",
    String(mode),
  );
  await check("diorama: default");
  if (mode === "live") {
    const box = await pause.boundingBox();
    assert(
      "diorama: the pause button is a 44 px target",
      box.width >= 44 && box.height >= 44,
    );
    await pause.click();
    assert(
      "diorama: paused, it offers play",
      (await pause.getAttribute("aria-label")) === "Play the workshop",
    );
    await check("diorama: paused");
    await pause.click();
  }

  // Loading: the still image with its labels, until the first frame.
  await dioramaState(api, "loading", 4);
  assert(
    "diorama loading: the still image shows",
    await figure.locator("img").isVisible(),
  );
  await check("diorama: loading", { loading: true });

  // No WebGL: the still image, its labels as text, nothing moving and no pause.
  assert(
    "diorama no WebGL: the still, not a canvas",
    (await dioramaState(api, "nowebgl", 4)) === "still",
  );
  assert("diorama no WebGL: no pause button", (await pause.count()) === 0);
  await check("diorama: no WebGL");

  // Reduced motion: a still frame, and so no pause button.
  const reduced = await dioramaState(api, "reduced", 4);
  assert(
    "diorama reduced motion: held still",
    reduced === "reduced" || reduced === "still",
  );
  assert(
    "diorama reduced motion: no pause button",
    (await pause.count()) === 0,
  );
  await check("diorama: reduced motion");

  // Three and five stations, and a label long enough to wrap.
  await dioramaState(api, "three", 3);
  await check("diorama: three stations");
  await dioramaState(api, "five", 5);
  await check("diorama: five stations");
  await dioramaState(api, "long", 4);
  assert(
    "diorama long label: shown whole",
    (await figure.innerText()).includes(
      "Check every seam twice before it ships",
    ),
  );
  await check("diorama: long label");
  await dioramaDetail(api);
}

// Product detail: figures on the labels, the caller's caption and spoken words, its own objects.
async function dioramaDetail(api) {
  const { page, check, assert } = api;
  const figure = page.locator("[data-diorama]");
  const mode = await dioramaState(api, "detail", 4);
  assert(
    "diorama detail: a label shows its figure",
    (await figure.locator(".diorama-label").nth(2).innerText()).includes(
      "12 checked",
    ),
  );
  const caption = await figure.locator("figcaption").textContent();
  assert(
    "diorama detail: the caller's caption is read",
    caption.startsWith("How an order moves through the shop today"),
    caption,
  );
  assert(
    "diorama detail: each station is read in the product's words",
    caption.includes("Checked: where each order is checked, 12 checked"),
    caption,
  );
  if (mode === "live") {
    const pause = figure.locator("[data-diorama-pause]");
    assert(
      "diorama detail: the pause button states whether it is pressed",
      (await pause.getAttribute("aria-pressed")) === "false",
    );
  }
  await check("diorama: product detail");
}

// The physics shapes are measured as this browser draws them: live where it has WebGL, the
// still where it has none. Either way the picture is decoration, and the words and the
// action are in the page beside it.
async function shapesState(api, value) {
  const { page, assert } = api;
  const stage = page.locator("[data-shapes]");
  await page.click(`#shapes-${value}`);
  await page
    .locator("section[aria-labelledby=shapes-title]")
    .scrollIntoViewIfNeeded();
  if (value !== "loading")
    await page
      .locator('[data-shapes]:not([data-shapes="loading"])')
      .waitFor({ timeout: 30000 });
  const hidden = await stage.evaluate((el) =>
    [...el.querySelectorAll("canvas, svg")].every((pic) =>
      pic.closest("[aria-hidden=true]"),
    ),
  );
  assert(`shapes ${value}: the drawing is hidden from screen readers`, hidden);
  assert(
    `shapes ${value}: the words and the action are in the page`,
    (await page.locator("#shapes-hero h3").isVisible()) &&
      (await page.locator("#shapes-action").isEnabled()),
  );
  return stage.getAttribute("data-shapes");
}

// Live: the shapes come to rest by themselves, the pointer wakes them, and the pause button stops them.
async function shapesLive(api) {
  const { page, check, assert } = api;
  const stage = page.locator("[data-shapes]");
  const pause = stage.locator("[data-shapes-pause]");
  const rest = (value) =>
    page
      .locator(`[data-shapes-rest="${value}"]`)
      .waitFor({ timeout: 60000 })
      .then(
        () => true,
        () => false,
      );
  assert("shapes: they settle and sleep", await rest(true));
  await check("shapes: at rest");
  const box = await stage.boundingBox();
  for (let i = 0; i <= 10; i++)
    await page.mouse.move(
      box.x + box.width * (0.25 + 0.05 * i),
      box.y + box.height * 0.5,
    );
  assert("shapes: the pointer pushes them awake", await rest(false));
  const target = await pause.boundingBox();
  assert(
    "shapes: the pause button is a 44 px target",
    target.width >= 44 && target.height >= 44,
    `${target.width} by ${target.height}`,
  );
  await pause.click();
  assert(
    "shapes: paused, it offers play",
    (await pause.getAttribute("aria-label")) === "Play the shapes" &&
      (await pause.getAttribute("aria-pressed")) === "true",
  );
  await check("shapes: paused");
  await pause.click();
  await page.mouse.move(2, 2);
}

async function shapes(api) {
  const { page, check, assert } = api;
  const stage = page.locator("[data-shapes]");
  const pause = stage.locator("[data-shapes-pause]");

  const mode = await shapesState(api, "default");
  // The measuring browser draws WebGL in software, so the live checks always run.
  assert(
    "shapes: the scene is live in the measuring browser",
    mode === "live",
    String(mode),
  );
  if (mode === "live") await shapesLive(api);

  // Loading: the still drawn from the same shapes, marked busy.
  await shapesState(api, "loading");
  assert(
    "shapes loading: the still shows",
    await stage.locator("svg").first().isVisible(),
  );
  await check("shapes: loading", { loading: true });

  // No WebGL: the still, nothing moving, no pause; a phone-wide window shows half the shapes.
  assert(
    "shapes no WebGL: the still, not a canvas",
    (await shapesState(api, "nowebgl")) === "still" &&
      (await stage.locator("canvas").count()) === 0,
  );
  assert("shapes no WebGL: no pause button", (await pause.count()) === 0);
  const wanted = page.viewportSize().width < 640 ? 12 : 24;
  const drawn = await stage.locator("svg > g").count();
  assert(
    `shapes no WebGL: ${wanted} shapes at this width`,
    drawn === wanted,
    String(drawn),
  );
  await check("shapes: no WebGL");

  // Reduced motion: the composed arrangement, nothing simulated, and so no pause button.
  const reduced = await shapesState(api, "reduced");
  assert(
    "shapes reduced motion: held still",
    reduced === "reduced" || reduced === "still",
  );
  assert(
    "shapes reduced motion: no pause button",
    (await pause.count()) === 0,
  );
  await check("shapes: reduced motion");

  // A caller's own count and colours.
  await shapesState(api, "six");
  await check("shapes: six shapes");
  await shapesState(api, "own");
  await check("shapes: own colours");
}
