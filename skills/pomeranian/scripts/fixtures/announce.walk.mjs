// Walks announce.html: one check after each press, so each finding lands on its own state.
export default async function steps({ page, check }) {
  for (const id of ["moves", "expands", "says", "warns", "copy", "remove", "like", "silent", "dressed", "clears"]) {
    await page.click(`#${id}`);
    await check(`after ${id}`);
  }
  // The answer lands after the loading state was checked.
  await page.click("#late");
  await check("late, loading", { loading: true });
  await page.waitForTimeout(500);
  await check("after late");
  // The message is gone before the check.
  await page.click("#toast");
  await page.waitForTimeout(600);
  await check("after toast");
  // Moving on to a field that was already there says nothing about the change.
  await page.click("#then");
  await page.fill("#other", "next");
  await check("after then");
  // Enter in a field is a press on its form's button.
  await page.fill("#q", "notes");
  await page.press("#q", "Enter");
  await check("after search");
}
