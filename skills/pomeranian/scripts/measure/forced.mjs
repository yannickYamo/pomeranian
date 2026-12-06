// Pages whose data requests are being failed on purpose (fragments/failure-states.mjs), with
// the addresses it failed. Those requests' failures, and the browser's own line about each,
// are the test, not a fault of the page, so the report leaves them out; every other error
// in that time is reported. A crash is judged by the fragment itself.
export const forced = new WeakMap();

/** Whether a failed request or console line at this address was forced on purpose. */
export const wasForced = (page, address) => Boolean(address) && Boolean(forced.get(page)?.has(address));
