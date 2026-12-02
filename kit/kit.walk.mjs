// Walks every floor part of the kit through its states, for skills/pomeranian/scripts/measure.mjs.
// Every overlay is opened, measured, closed, and focus must be back on what opened it.

const focusedId = (page) => page.evaluate(() => document.activeElement?.id ?? "");

async function focusIsBack(api, opener, part) {
  const now = await focusedId(api.page);
  api.assert(`${part}: focus returns to the opener`, now === opener, `focus is on "${now || "body"}", not #${opener}`);
}

export default async function steps(api) {
  const { page, check, assert, firstErrorFocused } = api;

  // Button: pending, then done. Pending keeps focus on the button.
  await page.click("#save");
  await check("button: pending", { loading: true });
  assert("button: pending keeps focus", (await focusedId(page)) === "save", "focus left the pending button");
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
      (field.getAttribute("aria-describedby") ?? "").split(" ").includes("email-error")
    );
  });
  assert("text field: the error is tied to the field", tied, "aria-invalid or aria-describedby missing");
  assert("text field: the error moves focus to the field", (await focusedId(page)) === "email");
  await page.fill("#email", "name.example");
  await page.click("#email-submit");
  await check("text field: error, no @");
  assert("text field: focus back on the field after a second error", (await focusedId(page)) === "email");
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
  assert("select: shows the choice", (await page.locator("#repeat").textContent()).includes("Every week"));
  await focusIsBack(api, "repeat", "select");

  // Checkbox and switch: both on.
  const box = page.getByRole("checkbox", { name: "Send me a weekly summary" });
  const toggle = page.getByRole("switch", { name: "Compact view" });
  await box.click();
  await toggle.click();
  await check("checkbox and switch: on");
  const on = (await box.getAttribute("aria-checked")) === "true" && (await toggle.getAttribute("aria-checked")) === "true";
  assert("checkbox and switch: both read as checked", on);

  // Tabs: the second tab.
  await page.getByRole("tab", { name: "Activity" }).click();
  await check("tabs: second tab");
  assert(
    "tabs: the second tab is selected",
    (await page.getByRole("tab", { name: "Activity" }).getAttribute("aria-selected")) === "true",
  );

  // Dialog: open, closed by Escape, then by its Cancel button.
  await page.click("#open-dialog");
  await page.getByRole("dialog").waitFor();
  await check("dialog: open");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await focusIsBack(api, "open-dialog", "dialog (Escape)");
  await page.click("#open-dialog");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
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

  // Accordion: the first item open.
  await page.getByRole("button", { name: "What is kept?" }).click();
  await check("accordion: open");
  assert(
    "accordion: the item reads as expanded",
    (await page.getByRole("button", { name: "What is kept?" }).getAttribute("aria-expanded")) === "true",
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
  await page.locator("[data-slot=table]").waitFor();
  await check("list: loaded after retry");
  await page.click("#list-long");
  await check("list: long content");
}
