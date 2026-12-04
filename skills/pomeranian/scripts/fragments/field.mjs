// What the fragments share for one field: empty it before an entry and submit it after.
//
//   reset    async (page) => {}, run before each entry; by default the field is cleared
//   submit   a selector to press, or async (page) => {}; by default the field is left (Tab)

/** Empties the field, or runs the walk's own reset. */
export async function clearField(page, input, reset) {
  if (reset) await reset(page);
  else await input.fill("");
}

/** Submits what was entered: the walk's own submit, a press, or leaving the field. */
export async function submitField(page, input, submit) {
  if (typeof submit === "function") await submit(page);
  else if (submit) await page.click(submit);
  else await input.press("Tab");
}
