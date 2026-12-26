// The measurable laws of one state, read in one pass inside the page. Every in-page
// function below is declared by name in one script, so they call one another by name and
// share the law context `c`: { h, p, add, opts, out } plus what earlier laws found
// (sideways, targets, areas, text, hoverWeights). LAWS run in the order of the report.

import { borrowedLaw } from "./borrowed.mjs";
import { drawingLaw, imageLaws } from "./figures.mjs";
import { controlLooks, fakeInput } from "./looks.mjs";
import { pageHelpers } from "./helpers.mjs";
import { aboveTopLaw, anchorLaw, documentLaws, edgeLaws, pastEdge, sidewaysLaw } from "./layout.mjs";
import { hoverWeightLaw, loopLaws, mediaLaws, resolveVars, sheetLaws, styleRuleLaws, transitionOf, walkRules } from "./motion.mjs";
import { boxHelpers, colourHelpers, paintHelpers } from "./paint.mjs";
import { badgeLaw, boxLaws, cutTextLaw, dialogLaws, helpTextLaw, ownWords, sparkleLaw, typedDecorationLaw } from "./restraint.mjs";
import { accentLaw, faceLaws, gradientLaw, vividHue } from "./public-page.mjs";
import { accessibleName, firstScreenLaws, hitArea, overlapLaw, phoneNavLaw, targetLaws, touchLaw } from "./targets.mjs";
import { contentCounts, cutBy, headingRows, pictured, readElement, readRun, textLaws, textOnTextLaw, typeScaleLaw } from "./text.mjs";

// Called by the laws, never run on their own.
const HELPERS = [
  ...[pageHelpers, paintHelpers, colourHelpers, boxHelpers],
  ...[pastEdge, hitArea, accessibleName, cutBy, readRun, readElement, pictured],
  ...[resolveVars, transitionOf, styleRuleLaws, walkRules, vividHue, ownWords],
];
const LAWS = [
  // First, before a law changes how the page is hit.
  fakeInput,
  documentLaws,
  sidewaysLaw,
  edgeLaws,
  aboveTopLaw,
  targetLaws,
  overlapLaw,
  textLaws,
  contentCounts,
  textOnTextLaw,
  typeScaleLaw,
  headingRows,
  firstScreenLaws,
  imageLaws,
  drawingLaw,
  anchorLaw,
  loopLaws,
  mediaLaws,
  touchLaw,
  phoneNavLaw,
  sheetLaws,
  hoverWeightLaw,
  faceLaws,
  gradientLaw,
  accentLaw,
  controlLooks,
  ...[dialogLaws, badgeLaw, sparkleLaw, typedDecorationLaw, helpTextLaw, cutTextLaw, boxLaws],
  borrowedLaw,
];

const SCRIPT = `(opts) => {
${[...HELPERS, ...LAWS].map(String).join("\n")}
const out = { fail: {}, warn: {}, info: {} };
const add = (level, key, item) => { (out[level][key] ||= []).push(item); };
const h = pageHelpers();
const c = { h, p: paintHelpers(h), add, opts, out };
${LAWS.map((law) => `${law.name}(c);`).join("\n")}
return out;
}`;

/**
 * Measures the laws on the page as it is now.
 * @param {import("playwright-core").Page} page
 * @param {{decision: boolean, phone: boolean, scale: number[]|null, publicPage: boolean, limits: object}} opts
 * @returns {Promise<{fail: object, warn: object, info: object}>}
 */
export function measureLaws(page, opts) {
  return page.evaluate(`(${SCRIPT})(${JSON.stringify(opts)})`);
}
