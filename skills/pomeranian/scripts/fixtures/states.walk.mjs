// Walks states.html through its failure states with the shared fragment.
import failureStates from "../fragments/failure-states.mjs";

export default async function steps(api) {
  await api.check("orders");
  const calm = api.page.url().includes("calm");
  await failureStates(api, { screen: "orders", requests: "**/orders.json", region: "#orders", emptyAction: !calm });
}
