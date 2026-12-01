// The same walk with a budget of no presses: the result must be on the first screen.
export default async function steps({ page, check }) {
  await page.click("#run");
  await check("result shown", { presses: 0 });
}
