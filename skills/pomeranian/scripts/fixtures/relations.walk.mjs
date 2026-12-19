// Steps for relations.html: each moment ends in what it must show, the values taken from
// the run's own data (the recorded run fell at 2.02 s, the replay stood at 4.48 s).
export default async function steps({ page, check, shows }) {
  await check("compared");
  await shows(page.getByRole("row", { name: /Recorded run/ }), ["2.02 s"]);
  await page.getByRole("button", { name: "Replay" }).click({ timeout: 3000 });
  await check("replayed");
  await shows("#status", ["4.48 s"]);
}
