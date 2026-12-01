// Steps for stepped.html: reach the state behind the button, then measure it there.
export default async function steps({ page, check }) {
  await page.click("#run");
  await check("result shown");
}
