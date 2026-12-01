// Steps for slow.html: the loading state is measured on purpose and declared, then the answer.
export default async function steps({ page, check }) {
  await page.reload();
  await check("updating", { loading: true });
  await page.locator("#ready").waitFor();
  await check("answer");
}
