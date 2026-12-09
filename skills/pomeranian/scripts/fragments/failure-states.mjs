// The states a screen reaches when its data does not come as planned, imported by a steps
// file:
//
//   import failureStates from "<this skill>/scripts/fragments/failure-states.mjs";
//   export default async function steps(api) {
//     await failureStates(api, { screen: "orders", requests: "**/api/orders*", region: "#orders" });
//   }
//
// The screen is opened again four times, with its data requests answered empty, with a
// server error, three seconds late, and with the connection gone. Each is measured, and
// each must:
//   - keep its place: the region does not collapse (it keeps half its height, or 48 px when
//     that is less, so a long list may become a short message) and the page runs on
//   - say what happened in words, never the machine's ("undefined", "status 500", "Failed to fetch")
//   - offer a next step (empty, error, offline): a control in the region; an empty state that
//     is the good news ("No alarms") is let off with `emptyAction: false`
//   - be said aloud (error, offline): the words are in a status or alert region
// The slow state is measured while it waits and again when the data arrives.
//
//   screen    the screen's name, as in the brief
//   requests  the screen's data requests: a URL glob, a RegExp or (url: string) => boolean
//   region    where the data is shown; by default `main`, else the body
//   empty     the body of an empty answer; by default `[]` as JSON
//   open      async (page) => {}, reaches the screen again; by default the page is reloaded
//   only      a subset of ["empty", "error", "slow", "offline"]
//   emptyAction  false when the empty state rightly offers nothing to do
//
// Only the forced requests' own failures are left out of the report, and offline, every
// request that fails while the connection is gone; any other console error in that time is
// still the page's.

import { forced } from "../measure/forced.mjs";
import { inPage, unwrapped } from "../measure/probes/helpers.mjs";

const SLOW_MS = 3000;
const FLOOR_PX = 48;
const ALL = ["empty", "error", "slow", "offline"];

// The region as a person sees it, and what in it reads as the machine talking. Runs inside
// the page with the shared helper set `h`.
function readRegion(h, selector) {
  const region = document.querySelector(selector) ?? document.querySelector("main, [role=main]") ?? document.body;
  const lines = (region.innerText ?? "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const text = lines.join(" ");
  const machine = text.match(
    /\b(undefined|null|NaN|\[object Object\]|Internal Server Error|Failed to fetch|NetworkError|TypeError|SyntaxError|Unexpected token|(status|HTTP|error)( code)? ?:? ?\d{3})\b/i,
  );
  const controls = [...region.querySelectorAll("a[href], button, [role=button], input, select, textarea")].filter(
    (el) => !el.disabled && h.visible(el),
  );
  const live = [...document.querySelectorAll("[role=alert], [role=status], [aria-live]:not([aria-live=off]), output")].filter(
    (el) => h.visible(el, false) && (el.innerText ?? "").trim(),
  );
  return {
    height: region.getBoundingClientRect().height,
    text: text.slice(0, 200),
    lines: lines.slice(0, 200),
    machine: machine ? machine[0] : "",
    controls: controls.length,
    said: live.map((el) => el.innerText.trim().slice(0, 60)),
  };
}

// Each answer notes the address it forced, so only that failure is left out of the report.
const ANSWERS = {
  empty: (body) => (route) => route.fulfill({ status: 200, contentType: "application/json", body }),
  error: () => (route) => route.fulfill({ status: 500, contentType: "text/plain", body: "" }),
  slow: () => async (route) => {
    await new Promise((resolve) => setTimeout(resolve, SLOW_MS));
    await route.continue().catch(() => {});
  },
  offline: () => (route) => route.abort("internetdisconnected"),
};

const NAMES = { empty: "empty", error: "server error", offline: "offline" };

// While the connection is gone, every request made is the test, not the page's fault: each is
// noted as it starts, before its failure is reported.
const lost = (request) => forced.get(request.frame().page())?.add(request.url());
async function goOffline(page, on) {
  page[on ? "on" : "off"]("request", lost);
  await page.context().setOffline(on);
}

export default async function failureStates(
  { page: walked, check, assert },
  { screen, requests, region = "main", empty = "[]", open = (p) => p.reload(), only = ALL, emptyAction = true },
) {
  const page = unwrapped(walked);
  if (!requests) throw new Error("failure-states: say which requests carry the screen's data (requests)");
  const matches = typeof requests === "function" ? (url) => requests(String(url)) : requests; // Playwright passes a URL object
  const crashes = [];
  const crashed = (error) => crashes.push(String(error.message ?? error).split("\n")[0]);
  page.on("pageerror", crashed);
  const addresses = new Set();
  forced.set(page, addresses);
  const read = () => inPage(page, readRegion, region);
  const before = await read();
  const keepsPlace = (now) => now.height >= Math.min(before.height / 2, FLOOR_PX);
  // Words the loaded screen did not have: a heading that stays is not the screen saying what happened.
  const said = (now) => now.lines.filter((line) => !before.lines.includes(line));
  try {
    for (const kind of ALL.filter((k) => only.includes(k))) {
      const answerWith = ANSWERS[kind](typeof empty === "string" ? empty : JSON.stringify(empty));
      const answer = (route) => {
        addresses.add(route.request().url());
        return answerWith(route);
      };
      await page.route(matches, answer);
      crashes.length = 0;
      try {
        if (kind === "slow") {
          await Promise.all([open(page), page.waitForTimeout(800)]).catch(() => {});
          await check(`${screen}: slow, while waiting`, { loading: true });
          const now = await read();
          assert(
            `${screen}: slow keeps its place while waiting`,
            keepsPlace(now) && now.text !== "",
            `${Math.round(now.height)} of ${Math.round(before.height)} px, "${now.text.slice(0, 40)}": hold the region's height and say it is loading`,
          );
          await page.waitForTimeout(SLOW_MS);
          await check(`${screen}: slow, arrived`);
        } else {
          await open(page);
          if (kind === "offline") await goOffline(page, true);
          const state = `${screen}: ${NAMES[kind]}`;
          await check(state);
          const now = await read();
          assert(
            `${state} keeps its place`,
            keepsPlace(now) && !crashes.length,
            crashes.length
              ? `the page stopped: ${crashes[0]}`
              : `${Math.round(now.height)} of ${Math.round(before.height)} px: hold the region's height and put the message in it`,
          );
          const fresh = said(now);
          assert(
            `${state} says what happened in words`,
            fresh.length > 0 && !now.machine,
            now.machine ? `shows "${now.machine}": say it in the customer's words` : "no new words in the region: say there what happened",
          );
          if (kind !== "empty" || emptyAction)
            assert(
              `${state} offers a next step`,
              now.controls > 0,
              "no control in the region: offer the next step there (try again, or the first action)",
            );
          if (kind !== "empty")
            assert(
              `${state} is said aloud`,
              now.said.length > 0,
              "no status or alert region holds the words: put them in one that is on the page before they change",
            );
        }
      } finally {
        if (kind === "offline") await goOffline(page, false);
        await page.unroute(matches, answer);
      }
    }
  } finally {
    page.off("pageerror", crashed);
    await open(page).catch(() => {});
    forced.delete(page);
  }
}
