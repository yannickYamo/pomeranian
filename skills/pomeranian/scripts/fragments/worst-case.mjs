// A shared walk for a text field that a name goes into, imported by a steps file:
//
//   import worstCase from "<this skill>/scripts/fragments/worst-case.mjs";
//   export default async function steps(api) {
//     await worstCase(api, { field: "#name", submit: "text=Add", read: (page) => ... });
//   }
//
// Each name is entered and submitted, the state is measured, then measured again at 320 px
// wide, where an unbroken word or a long line most often runs past the edge.
//
//   field    the input's selector
//   submit   a selector to press, or async (page) => {}; by default the field is left (Tab)
//   reset    async (page) => {}, run before each name; by default the field is cleared
//   read     async (page) => the text where the name is shown; it must hold the name whole

export const NAMES = {
  "unbroken 40": "Wolfeschlegelsteinhausenbergerdorffvoral",
  emoji: "Zoë 👩🏽‍🚀✨",
  "right to left": "مريم الحسيني",
  "one letter": "Q",
};

export default async function worstCase({ page, check, assert, width }, { field, submit, reset, read }) {
  const input = page.locator(field).first();
  for (const [kind, value] of Object.entries(NAMES)) {
    if (reset) await reset(page);
    else await input.fill("");
    await input.fill(value);
    if (typeof submit === "function") await submit(page);
    else if (submit) await page.click(submit);
    else await input.press("Tab");
    await check(`name ${kind}`);
    if (read) {
      const shown = String((await read(page)) ?? "");
      assert(`name ${kind} is kept whole`, shown.includes(value), `shows "${shown.slice(0, 60)}"`);
    }
    if (width > 320) {
      const size = page.viewportSize();
      await page.setViewportSize({ width: 320, height: size.height });
      await check(`name ${kind} at 320 px`);
      await page.setViewportSize(size);
    }
  }
}
