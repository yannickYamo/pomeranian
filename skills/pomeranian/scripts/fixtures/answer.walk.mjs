// Steps for answer.html: the zone name is the answer the customer came to check.
export default async function steps({ check, answer }) {
  await check("zone checked");
  await answer("#zone");
}
