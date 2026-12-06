// Walks drift.html as an agent would: every control found by its role and name.
export default async function steps({ page, check }) {
  await check("profile");
  await page.getByRole("tab", { name: "Billing" }).click();
  await check("billing");
}
