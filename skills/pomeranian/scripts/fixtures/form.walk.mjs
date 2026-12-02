// Walks form.html with the shared fragments and the first-error helper.
import amountFuzz from "../fragments/input-fuzz.mjs";
import worstCase from "../fragments/worst-case.mjs";

export default async function steps(api) {
  const { page, check, firstErrorFocused } = api;
  await page.click("#dismiss");
  await check("tip dismissed");
  await page.click("#send");
  await check("errors shown");
  await firstErrorFocused();
  await amountFuzz(api, {
    field: "#amount",
    submit: "#save",
    read: async (page) => {
      const text = (await page.locator("#saved").textContent()).trim();
      return text === "" ? null : Number(text);
    },
  });
  await worstCase(api, { field: "#name", submit: "#add", read: (page) => page.locator("#who").textContent() });
}
