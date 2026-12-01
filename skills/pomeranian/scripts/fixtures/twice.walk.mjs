// Two states whose names make the same file name: each keeps its own picture.
export default async function steps({ check }) {
  await check("Answer shown");
  await check("answer-shown");
}
