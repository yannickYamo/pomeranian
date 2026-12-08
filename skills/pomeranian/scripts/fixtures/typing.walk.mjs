// Typing is not pressing: entering the name field is one press, and the spaces typed into it
// are letters, so the walk stays within a budget of one press.
export default async function steps({ page, check }) {
  await page.click("#name");
  await page.keyboard.type("Ana de la Cruz");
  await check("name typed", { presses: 1 });
}
