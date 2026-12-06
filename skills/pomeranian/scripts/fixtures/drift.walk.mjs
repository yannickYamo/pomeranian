// Walks drift.html from the first screen to the second.
export default async function steps({ page, check }) {
  await check("profile");
  await page.click("#t2");
  await page.mouse.move(0, 0);
  await check("billing");
}
