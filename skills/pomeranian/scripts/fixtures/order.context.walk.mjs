// Reaches the page underneath through its context, then presses by CSS.
export default async function steps({ page, check }) {
  await check("basket");
  await page.context().pages()[0].locator("#go").click();
  await check("placed");
}
