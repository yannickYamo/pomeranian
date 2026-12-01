// Steps for stepped.html across two loads of the page: two presses in all, so a budget
// of one press must fail. A count kept inside the page would forget the first press.
export default async function steps({ page, check }) {
  await page.click("#run");
  await page.reload();
  await page.click("#run");
  await check("result again", { presses: 1 });
}
