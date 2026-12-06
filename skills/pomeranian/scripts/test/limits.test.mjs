// A project's own limits and loading words, and the patterns built from them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMITS, loadingPatterns, withConfig } from "../measure/limits.mjs";

test("an empty config is the defaults", () => {
  assert.deepEqual(withConfig({}), { ...LIMITS, loadingWords: [...LIMITS.loadingWords], loadingLines: [...LIMITS.loadingLines] });
});

test("a budget can go either way", () => {
  const limits = withConfig({ limits: { proseWords: 400, typeSizes: 5 } });
  assert.equal(limits.proseWords, 400);
  assert.equal(limits.typeSizes, 5);
  assert.equal(limits.pressMs, 400);
});

test("a standard's limit can be made stricter, never looser", () => {
  assert.equal(withConfig({ limits: { pressMs: 250, shiftFail: 0.05 } }).pressMs, 250);
  assert.throws(() => withConfig({ limits: { pressMs: 600 } }), /pressMs can be made stricter than 400, not looser/);
  assert.throws(() => withConfig({ limits: { shiftFail: 0.25 } }), /shiftFail can be made stricter/);
});

test("words are added to the defaults and the defaults are left alone", () => {
  const limits = withConfig({ loadingWords: [" Bezig met laden "], loadingLines: ["جارٍ التحميل"] });
  assert.ok(limits.loadingWords.includes("loading") && limits.loadingWords.includes("Bezig met laden"));
  assert.ok(limits.loadingLines.includes("جارٍ التحميل"));
  assert.ok(!LIMITS.loadingWords.includes("Bezig met laden"));
});

test("the shift worth a look stays below the shift that fails", () => {
  assert.throws(() => withConfig({ limits: { shiftFail: 0.01 } }), /shiftWarn \(0\.02\) must stay below shiftFail \(0\.01\)/);
  assert.throws(() => withConfig({ limits: { shiftWarn: 0.1 } }), /must stay below/);
  assert.equal(withConfig({ limits: { shiftFail: 0.05, shiftWarn: 0.01 } }).shiftWarn, 0.01);
});

const refused = [
  [null, /needs a JSON object/],
  [[], /needs a JSON object/],
  [{ limit: {} }, /"limit" is not a setting/],
  [{ limits: { contrast: 3 } }, /"contrast" is not a limit/],
  [{ limits: { loadingWords: 3 } }, /"loadingWords" is not a limit/],
  [{ limits: { proseWords: "many" } }, /proseWords needs a number above 0/],
  [{ limits: { proseWords: 0 } }, /proseWords needs a number above 0/],
  [{ loadingWords: "Bezig" }, /loadingWords needs a list of words/],
  [{ loadingWords: [""] }, /loadingWords needs a list of words/],
];
for (const [config, message] of refused) {
  test(`refused: ${JSON.stringify(config)}`, () => assert.throws(() => withConfig(config), message));
}

const saysLoading = (text, limits = LIMITS) => {
  const patterns = loadingPatterns(limits);
  return new RegExp(patterns.message, "iu").test(text) || new RegExp(patterns.line, "u").test(text);
};

test("a loading message is known in more than English", () => {
  for (const text of [
    "Loading…",
    "LOADING DATA...",
    "Chargement des données…",
    "Mise à jour…",
    "Cargando…",
    "Wird geladen…",
    "Carregando…",
    "読み込み中",
    "加载中…",
    "로딩 중",
  ]) {
    assert.equal(saysLoading(text), true, text);
  }
});

test("a sentence, a bare word and a longer word are not loading messages", () => {
  for (const text of [
    "Updating the list.",
    "loading",
    "Loadingdock…",
    "Loading takes a while on a slow line, so the page says what it is doing…",
    "読み込み中のファイル一覧",
  ]) {
    assert.equal(saysLoading(text), false, text);
  }
});

test("a project's own word is matched, with its punctuation taken literally", () => {
  const limits = withConfig({ loadingWords: ["Ophalen (1.0)"] });
  assert.equal(saysLoading("Ophalen (1.0)…", limits), true);
  assert.equal(saysLoading("Ophalen 1x0…", limits), false);
});
