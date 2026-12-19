// An agent's walk: the order is placed by its role and name.
export default async function steps({ page, check, shows }) {
  await check("basket");
  await page.getByRole("button", { name: "Place order" }).click();
  await check("placed");
  await shows(page.getByText("Order placed"), "9:46");
}
