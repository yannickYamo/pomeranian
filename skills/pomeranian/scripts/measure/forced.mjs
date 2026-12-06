// Pages whose failures are being forced on purpose (fragments/failure-states.mjs): their
// failed requests and console errors are the test, not a fault of the page, so the report
// leaves them out. A crash in that time is judged by the fragment itself.
export const forced = new WeakSet();
