// Every number the measure judges by that a project may want to set, and the words that
// mean "still loading", in one place. A project changes them with --config <file.json>:
//
//   { "limits": { "pressMs": 250, "proseWords": 180 }, "loadingWords": ["Bezig"] }
//
// A limit taken from a standard (WCAG, the Core Web Vitals) can be made stricter, never
// looser: a looser one would pass what the standard fails. The contrast ratios and the
// 24 px target are not here for that reason.

export const LIMITS = Object.freeze({
  /** From a press to the first change on screen, in ms: failing over (Doherty), worth a look over (INP "good"). Stricter only. */
  pressMs: 400,
  pressWarnMs: 200,
  /** Layout shift reaching a state that fails (the Core Web Vitals limit). Stricter only. */
  shiftFail: 0.1,
  /** Layout shift reaching a state that is worth a look. */
  shiftWarn: 0.02,
  /** The largest paint after load (Core Web Vitals LCP): good under, failing over. Stricter only. */
  paintWarnMs: 2500,
  paintFailMs: 4000,
  /** Words of prose above the fold before it is a wall of text; on a --decision screen. */
  proseWords: 250,
  decisionWords: 150,
  /** Distinct type sizes on one page before it has no scale. */
  typeSizes: 8,
  /**
   * A short line that begins with one of these and ends in an ellipsis is a loading
   * message. Latin words are matched whole, whatever their case.
   */
  loadingWords: Object.freeze([
    ...["loading", "updating", "fetching", "refreshing", "syncing", "connecting"],
    ...["chargement", "mise à jour", "connexion", "cargando", "actualizando", "conectando"],
    ...["wird geladen", "lädt", "laden", "aktualisiere", "carregando", "a carregar", "caricamento", "aggiornamento", "bezig"],
  ]),
  /** A whole line that is a loading message as it stands, for scripts with no ellipsis habit. */
  loadingLines: Object.freeze(["読み込み中", "ロード中", "更新中", "加载中", "正在加载", "載入中", "로딩 중", "불러오는 중"]),
});

const STRICTER_ONLY = new Set(["pressMs", "pressWarnMs", "shiftFail", "paintWarnMs", "paintFailMs"]);
const LISTS = new Set(["loadingWords", "loadingLines"]);

/**
 * The limits with a project's own laid over them. An unknown name, a value of the wrong
 * kind, or a standard's limit made looser throws, naming it. Words are added to the
 * defaults, never taken away.
 * @param {{limits?: Record<string, number>, loadingWords?: string[], loadingLines?: string[]}} config
 * @returns {typeof LIMITS}
 */
export function withConfig(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error("--config needs a JSON object");
  const known = new Set(["limits", ...LISTS]);
  for (const name of Object.keys(config))
    if (!known.has(name)) throw new Error(`--config: "${name}" is not a setting (limits, loadingWords, loadingLines)`);
  const out = { ...LIMITS };
  for (const [name, value] of Object.entries(config.limits ?? {})) {
    if (!(name in LIMITS) || LISTS.has(name))
      throw new Error(
        `--config: "${name}" is not a limit (${Object.keys(LIMITS)
          .filter((key) => !LISTS.has(key))
          .join(", ")})`,
      );
    if (typeof value !== "number" || !(value > 0))
      throw new Error(`--config: ${name} needs a number above 0, not ${JSON.stringify(value)}`);
    if (STRICTER_ONLY.has(name) && value > LIMITS[name])
      throw new Error(`--config: ${name} can be made stricter than ${LIMITS[name]}, not looser`);
    out[name] = value;
  }
  if (!(out.shiftWarn < out.shiftFail))
    throw new Error(`--config: shiftWarn (${out.shiftWarn}) must stay below shiftFail (${out.shiftFail})`);
  for (const name of LISTS) {
    const more = config[name] ?? [];
    if (!Array.isArray(more) || more.some((word) => typeof word !== "string" || !word.trim()))
      throw new Error(`--config: ${name} needs a list of words`);
    out[name] = [...LIMITS[name], ...more.map((word) => word.trim())];
  }
  return out;
}

const escaped = (words) => words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

/**
 * The two patterns a loading message is known by, as sources for the page to compile
 * (`message` with the flags "iu", `line` with "u"): a loading word, then at most 30 more
 * characters and an ellipsis; or a whole line that is a loading message as it stands.
 * @param {{loadingWords: readonly string[], loadingLines: readonly string[]}} limits
 */
export function loadingPatterns(limits) {
  return {
    message: `^(?:${escaped(limits.loadingWords)})(?![\\p{L}\\p{N}])[^.]{0,30}(?:…|\\.\\.\\.)$`,
    line: `^(?:${escaped(limits.loadingLines)})[…。.]*$`,
  };
}
