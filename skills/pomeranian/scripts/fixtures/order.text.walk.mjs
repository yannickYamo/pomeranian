// Presses the order by its text, which finds a div with no role.
export default async function steps({ page, check }) {
  await check("basket");
  await page.getByText("Place order").click();
  await check("placed");
}
