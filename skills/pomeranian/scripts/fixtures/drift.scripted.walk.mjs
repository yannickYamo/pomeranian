// Reaches the second screen by script, which no person can do.
export default async function steps({ page, check }) {
  await check("profile");
  await page.$eval("#t2", (tab) => tab.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await check("billing");
}
