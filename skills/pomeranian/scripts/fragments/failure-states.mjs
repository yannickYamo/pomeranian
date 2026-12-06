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
//   - keep its place: the region holds at least half its height, and the page runs on
//   - say what happened in words, never the machine's ("undefined", "500", "Failed to fetch")
//   - offer a next step (empty, error, offline): a control in the region
//   - be said aloud (error, offline): the words are in a status or alert region
// The slow state is measured while it waits and again when the data arrives.
//
//   screen    the screen's name, as in the brief
//   requests  the screen's data requests: a URL glob, a RegExp or (url) => boolean
//   region    where the data is shown; by default `main`, else the body
//   empty     the body of an empty answer; by default `[]` as JSON
//   open      async (page) => {}, reaches the screen again; by default the page is reloaded
//   only      a subset of ["empty", "error", "slow", "offline"]

import { forced } from "../measure/forced.mjs";
import { inPage } from "../measure/probes/helpers.mjs";

const SLOW_MS = 3000;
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
    /\b(undefined|null|NaN|\[object Object\]|Internal Server Error|Failed to fetch|NetworkError|TypeError|SyntaxError|Unexpected token|status (code )?\d{3}|50[0-4])\b/,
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

export default async function failureStates(
  { page, check, assert },
  { screen, requests, region = "main", empty = "[]", open = (p) => p.reload(), only = ALL },
) {
  if (!requests) throw new Error("failure-states: say which requests carry the screen's data (requests)");
  const crashes = [];
  const crashed = (error) => crashes.push(String(error.message ?? error).split("\n")[0]);
  page.on("pageerror", crashed);
  forced.add(page);
  const read = () => inPage(page, readRegion, region);
  const before = await read();
  const keepsPlace = (now) => now.height >= before.height / 2;
  // Words the loaded screen did not have: a heading that stays is not the screen saying what happened.
  const said = (now) => now.lines.filter((line) => !before.lines.includes(line));
  try {
    for (const kind of ALL.filter((k) => only.includes(k))) {
      const answer = ANSWERS[kind](typeof empty === "string" ? empty : JSON.stringify(empty));
      await page.route(requests, answer);
      crashes.length = 0;
      try {
        if (kind === "slow") {
          await Promise.all([open(page), page.waitForTimeout(800)]).catch(() => {});
          await check(`${screen}: slow, while waiting`, { loading: true });
          const now = await read();
          assert(
            `${screen}: slow keeps its place while waiting`,
            keepsPlace(now) && now.text !== "",
            `${Math.round(now.height)} of ${Math.round(before.height)} px, "${now.text.slice(0, 40)}"`,
          );
          await page.waitForTimeout(SLOW_MS);
          await check(`${screen}: slow, arrived`);
        } else {
          await open(page);
          if (kind === "offline") await page.context().setOffline(true);
          const state = `${screen}: ${NAMES[kind]}`;
          await check(state);
          const now = await read();
          assert(
            `${state} keeps its place`,
            keepsPlace(now) && !crashes.length,
            crashes.length ? `the page stopped: ${crashes[0]}` : `${Math.round(now.height)} of ${Math.round(before.height)} px`,
          );
          const fresh = said(now);
          assert(
            `${state} says what happened in words`,
            fresh.length > 0 && !now.machine,
            now.machine ? `shows "${now.machine}"` : "no new words in the region",
          );
          assert(`${state} offers a next step`, now.controls > 0, "no control in the region");
          if (kind !== "empty") assert(`${state} is said aloud`, now.said.length > 0, "no status or alert region holds the words");
        }
      } finally {
        if (kind === "offline") await page.context().setOffline(false);
        await page.unroute(requests, answer);
      }
    }
  } finally {
    page.off("pageerror", crashed);
    await open(page).catch(() => {});
    forced.delete(page);
  }
}
