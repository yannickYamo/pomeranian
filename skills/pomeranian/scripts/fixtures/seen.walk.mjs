// Steps for seen.html: a press on a row far down the list updates the summary; its result
// must be seen where the walk left the view.
export default async function steps({ page, check, seen }) {
  await page.click("#late");
  await check("crossing chosen");
  await seen("#summary");
}
