// A shared walk for an amount field, imported by a steps file:
//
//   import amountFuzz from "<this skill>/scripts/fragments/input-fuzz.mjs";
//   export default async function steps(api) {
//     await amountFuzz(api, { field: "#amount", submit: "text=Save", read: (page) => ... });
//   }
//
// Each entry is typed as a person types it, then submitted. What the page then holds must
// be one of the expected readings, or the entry is refused with one message. It is never
// cut short or misread (a double dot read as ×100, a decimal comma read as thousands).
// What the page held before each entry is read first, so a save the page ignores reads as
// nothing saved, not as the entry before.
//
//   field    the input's selector
//   read     async (page) => the number the page shows or saved, or null when it holds
//            nothing; for a type=number field the field's own value is read by default
//   submit   a selector to press, or async (page) => {}; by default the field is left (Tab)
//   reset    async (page) => {}, run before each entry; by default the field is cleared
//   error    what a refusal message is; by default [role=alert]
//   expect   readings by entry, replacing a default below or adding an entry:
//            { "12.345": [12345], "0,5": [0.5] }; EMPTY means nothing saved
//   keypad   (key) => the selector of that key, for an on-screen keypad: "12..34" is
//            pressed on it too

export const REFUSED = "refused";
export const EMPTY = "empty";

// Every reading a person could have meant. A refusal is always allowed besides.
export const AMOUNTS = [
  ["1,250.50", [1250.5]],
  ["1.250,50", [1250.5]],
  ["7,40", [7.4]],
  ["12..34", [12.34]],
  ["12.345", [12345, 12.345]],
  ["-5", [-5]],
  ["€ 180 EUR", [180]],
  ["300,-", [300]],
  ["99999999", [99999999]],
  ["", [EMPTY]],
  ["   ", [EMPTY]],
];

export default async function amountFuzz(
  { page, check, assert },
  { field, read, submit, reset, error = "[role=alert]", expect = {}, keypad },
) {
  const input = page.locator(field).first();
  const readValue =
    read ??
    (async () => {
      if ((await input.getAttribute("type")) !== "number") throw new Error(`input-fuzz: ${field} is not type=number, so pass read(page)`);
      const value = (await input.inputValue()).trim();
      return value === "" ? null : Number(value);
    });
  const send = async () => {
    if (typeof submit === "function") await submit(page);
    else if (submit) await page.click(submit);
    else await input.press("Tab");
  };
  const reading = async () => {
    const value = await readValue(page);
    return value === null || value === "" ? EMPTY : Number(value);
  };
  const same = (a, b) => a === b || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-9);
  // One assertion name per entry, whatever the outcome, so the steps history stays stable.
  const judge = async (allowed, name, before) => {
    await check(name);
    const state = await page.evaluate(
      ({ field, error }) => {
        const el = document.querySelector(field);
        const shown = (node) =>
          node.getClientRects().length && node.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false;
        const messages = [...new Set([...document.querySelectorAll(error)].filter(shown).map((node) => node.textContent.trim()))].filter(
          Boolean,
        );
        const native = Boolean(el?.validity && !el.validity.valid);
        return { refused: el?.getAttribute("aria-invalid") === "true" || native || messages.length > 0, native, messages };
      },
      { field, error },
    );
    if (state.refused) {
      // The browser's own message counts as the one message of a field it found invalid.
      const count = state.messages.length || (state.native ? 1 : 0);
      assert(`${name} reads as meant`, count === 1, `refused with ${count} messages: ${state.messages.join(" | ")}`);
      return;
    }
    const after = await reading();
    // Unchanged from before the entry, the page saved nothing, or saved the same number again.
    const kept = after !== EMPTY && same(after, before);
    const ok = [REFUSED, ...allowed].some((want) => same(want, after) || (kept && want === EMPTY));
    const read = kept ? `kept ${after} from before the entry` : `read as ${after}`;
    assert(`${name} reads as meant`, ok, `${read}; expected ${[REFUSED, ...allowed].join(" or ")}`);
  };
  const enter = async (name, allowed, type) => {
    if (reset) await reset(page);
    else await input.fill("");
    const before = await reading();
    await type();
    await send();
    await judge(allowed, name, before);
  };

  const defaults = new Map(AMOUNTS);
  const entries = [...AMOUNTS.map(([entry]) => entry), ...Object.keys(expect).filter((entry) => !defaults.has(entry))];
  for (const entry of entries) {
    await enter(`amount "${entry}"`, expect[entry] ?? defaults.get(entry), () => entry && input.pressSequentially(entry));
  }
  if (keypad) {
    await enter('keypad "12..34"', expect["12..34"] ?? defaults.get("12..34"), async () => {
      for (const key of "12..34") await page.click(keypad(key));
    });
  }
}
