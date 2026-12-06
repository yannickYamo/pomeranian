// The complexity budget of one screen, imported by a steps file:
//
//   import firstView from "<this skill>/scripts/fragments/first-view.mjs";
//   export default async function steps(api) {
//     await firstView(api, {
//       screen: "orders",
//       jobs: {
//         "pack the next order": ["Pack next", "css=#search"],
//         "fix a blocked order": ["Blocked"],
//       },
//     });
//   }
//
// Every control visible in the window, in the state the steps have reached, must serve
// one of the screen's jobs from the brief's Screens line. A control that serves none is
// complexity shown too early: fold it behind disclosure, or cut it, and say why in the
// decision record. The state is measured as "<screen>: first view".
//
//   screen   the screen's name, as in the brief
//   jobs     { job: [match, ...] }; a match is part of the control's name (any case), or
//            "css=<selector>" for a control without a stable name
//   chrome   matches for controls every screen carries (skip link, the product's mark,
//            a menu button); they serve the page, not a job. Kept short on purpose.

import { inPage, unwrapped } from "../measure/probes/helpers.mjs";

// The controls in the window, each with its name and the job it matched, if any. Runs
// inside the page with the shared helper set `h`.
function controlsInView(h, entries) {
  const sel =
    'a[href], button, input:not([type="hidden"]), select, textarea, summary, ' +
    '[role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="switch"], ' +
    '[role="checkbox"], [role="combobox"], [role="slider"], [tabindex]:not([tabindex="-1"])';
  const shown = (el) =>
    !el.closest("[inert], [hidden], [aria-hidden='true']") && !el.disabled && h.visible(el) && h.onScreen(el.getBoundingClientRect());
  const els = [...document.querySelectorAll(sel)].filter(shown);
  // a control inside another counted control (an icon button inside a link) is the same press
  const top = els.filter((el) => !els.some((o) => o !== el && o.contains(el)));
  return top.map((el) => {
    const name = h.accessibleText(el);
    const hit = entries.find(({ m }) => (m.startsWith("css=") ? el.matches(m.slice(4)) : name.toLowerCase().includes(m.toLowerCase())));
    return { name: name.slice(0, 60) || `<${el.tagName.toLowerCase()}>`, job: hit ? hit.job : undefined };
  });
}

export default async function firstView({ page: walked, check, assert }, { screen, jobs, chrome = [] }) {
  const page = unwrapped(walked);
  await check(`${screen}: first view`);
  const entries = Object.entries(jobs).flatMap(([job, ms]) => ms.map((m) => ({ job, m })));
  for (const m of chrome) entries.push({ job: null, m });
  const seen = await inPage(page, controlsInView, entries);
  const loose = seen.filter((c) => c.job === undefined);
  const forJobs = seen.filter((c) => c.job);
  assert(
    `${screen}: every control in the first view serves a job`,
    loose.length === 0,
    loose.length
      ? `serves none: ${loose.map((c) => `"${c.name}"`).join(", ")}`
      : `${forJobs.length} controls, ${new Set(forJobs.map((c) => c.job)).size} jobs`,
  );
}
