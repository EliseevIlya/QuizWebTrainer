import { readdir, readFile } from "node:fs/promises";

const allowedDifficulties = new Set(["basic", "medium", "hard"]);
const files = (await readdir("public/data")).filter((file) =>
  file.endsWith(".json"),
);
const questionIds = new Set();
const questionTexts = new Set();
let total = 0;

for (const file of files) {
  const data = JSON.parse(await readFile(`public/data/${file}`, "utf8"));

  if (!data.id || !data.title || !Array.isArray(data.questions)) {
    throw new Error(`${file}: invalid lecture structure`);
  }
  if (data.questions.length < 15 || data.questions.length > 30) {
    throw new Error(
      `${file}: expected 15–30 questions, got ${data.questions.length}`,
    );
  }

  const distribution = { basic: 0, medium: 0, hard: 0 };

  for (const question of data.questions) {
    total += 1;

    if (questionIds.has(question.id))
      throw new Error(`duplicate question id: ${question.id}`);
    if (questionTexts.has(question.question))
      throw new Error(`duplicate question text: ${question.id}`);
    questionIds.add(question.id);
    questionTexts.add(question.question);

    if (!["single", "multiple"].includes(question.type))
      throw new Error(`${file}: ${question.id} has invalid question type`);
    if (!Array.isArray(question.correct) || question.correct.length < 1)
      throw new Error(
        `${file}: ${question.id} must have at least one correct option`,
      );
    if (question.type === "single" && question.correct.length !== 1)
      throw new Error(
        `${file}: ${question.id} single choice must have one correct option`,
      );
    if (question.type === "multiple" && question.correct.length < 2)
      throw new Error(
        `${file}: ${question.id} multiple choice must have at least two correct options`,
      );
    if (!allowedDifficulties.has(question.difficulty))
      throw new Error(`${file}: ${question.id} has invalid difficulty`);
    if (
      !question.topic ||
      !question.source ||
      !question.hint ||
      !question.explanation
    )
      throw new Error(`${file}: ${question.id} is missing metadata`);
    if (
      !Array.isArray(question.options) ||
      question.options.length < 2 ||
      question.options.length > 6
    )
      throw new Error(`${file}: ${question.id} must have 2–6 options`);

    const optionIds = question.options.map((option) => option.id);
    if (
      new Set(optionIds).size !== optionIds.length ||
      optionIds.some((id) => !id)
    )
      throw new Error(`${file}: ${question.id} has invalid option ids`);
    if (question.correct.some((id) => !optionIds.includes(id)))
      throw new Error(`${file}: ${question.id} has invalid correct options`);
    if (question.options.some((option) => !option.text))
      throw new Error(`${file}: ${question.id} has an empty option`);
    distribution[question.difficulty] += 1;
  }

  console.log(
    `${data.title}: ${data.questions.length} questions — basic ${distribution.basic}, medium ${distribution.medium}, hard ${distribution.hard}`,
  );
}

console.log(`Validated ${files.length} lectures and ${total} questions.`);
