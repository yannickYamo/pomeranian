// Walks spring-open.html: the row is checked right after the press, while its script-run
// spring is still opening, as a walk that waits a fixed time would.
export default async function steps({ page, check }) {
  await page.click("#open");
  await check("opened");
}
