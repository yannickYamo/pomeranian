// An agent's walk: the order is placed by its role and name.
export default async function steps({ page, check }) {
  await check("basket");
  await page.getByRole("button", { name: "Place order" }).click();
  await check("placed");
}
