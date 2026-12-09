// Walks states.html through its failure states with the shared fragment.
import failureStates from "../fragments/failure-states.mjs";

export default async function steps(api) {
  await api.check("orders");
  const calm = api.page.url().includes("calm");
  // The calm page names its requests with a predicate, which is handed the address as a string.
  const requests = calm ? (url) => url.includes("/orders.json") : "**/orders.json";
  await failureStates(api, { screen: "orders", requests, region: "#orders", emptyAction: !calm });
}
