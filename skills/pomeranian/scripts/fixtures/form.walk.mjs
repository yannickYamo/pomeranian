// Walks form.html with the shared fragments and the first-error helper.
import amountFuzz from "../fragments/input-fuzz.mjs";
import worstCase from "../fragments/worst-case.mjs";
import firstView from "../fragments/first-view.mjs";

export default async function steps(api) {
  const { page, check, firstErrorFocused } = api;
  // the tip's Dismiss serves no job: the broken page shows it, the fixed walk counts it as chrome
  const good = page.url().includes("good");
  await firstView(api, {
    screen: "form",
    jobs: {
      find: ["css=#q"],
      "sign up": ["css=#email", "css=#city", "Send"],
      "log a spend": ["css=#amount", "css=#save"],
      "add a person": ["css=#name", "css=#add"],
      "paste a code": ["css=#letters", "css=#later"],
    },
    chrome: good ? ["Dismiss"] : [],
  });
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
