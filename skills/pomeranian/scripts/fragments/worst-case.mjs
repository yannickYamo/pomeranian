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

import { unwrapped } from "../measure/probes/helpers.mjs";
import { clearField, submitField } from "./field.mjs";

const NAMES = {
  "unbroken 40": "Wolfeschlegelsteinhausenbergerdorffvoral",
  emoji: "Zoë 👩🏽‍🚀✨",
  "right to left": "مريم الحسيني",
  "one letter": "Q",
};

export default async function worstCase({ page: walked, check, assert, width }, { field, submit, reset, read }) {
  const page = unwrapped(walked);
  const input = page.locator(field).first();
  for (const [kind, value] of Object.entries(NAMES)) {
    await clearField(page, input, reset);
    await input.fill(value);
    await submitField(page, input, submit);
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
