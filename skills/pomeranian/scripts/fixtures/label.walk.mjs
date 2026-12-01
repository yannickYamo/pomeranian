// A label wrapping its radio: one press, however the browser forwards the click.
export default async function steps({ page, check }) {
  await page.click("label");
  await check("large chosen", { presses: 1 });
}
