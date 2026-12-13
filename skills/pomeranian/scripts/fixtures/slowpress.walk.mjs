// A press answered at once, then one answered after 900 ms.
export default async ({ page, check }) => {
  await page.getByRole("button", { name: "Save" }).click();
  await check("saved");
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByText("Sent").waitFor();
  await check("sent");
};
