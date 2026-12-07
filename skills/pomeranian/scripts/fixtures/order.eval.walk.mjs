// Clicks the order by script, through a locator an agent's method returned.
export default async function steps({ page, check }) {
  await check("basket");
  await page.getByText("Place order").evaluate((el) => el.click());
  await check("placed");
}
