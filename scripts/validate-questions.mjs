import { readdir, readFile } from "node:fs/promises";

const allowedDifficulties = new Set(["basic", "medium", "hard"]);
const files = (await readdir("public/data")).filter((file) => file.endsWith(".json"));
const questionIds = new Set();
const questionTexts = new Set();
let total = 0;

for (const file of files) {
  const data = JSON.parse(await readFile(`public/data/${file}`, "utf8"));

  if (!data.id || !data.title || !Array.isArray(data.questions)) {
    throw new Error(`${file}: invalid lecture structure`);
  }
  if (data.questions.length < 15 || data.questions.length > 30) {
    throw new Error(`${file}: expected 15–30 questions, got ${data.questions.length}`);
  }

  const distribution = { basic: 0, medium: 0, hard: 0 };

  for (const question of data.questions) {
    total += 1;

    if (questionIds.has(question.id)) throw new Error(`duplicate question id: ${question.id}`);
    if (questionTexts.has(question.question)) throw new Error(`duplicate question text: ${question.id}`);
    questionIds.add(question.id);
    questionTexts.add(question.question);

    if (question.type !== "single") throw new Error(`${file}: ${question.id} must be single choice`);
    if (!allowedDifficulties.has(question.difficulty)) throw new Error(`${file}: ${question.id} has invalid difficulty`);
    if (!question.topic || !question.source || !question.hint || !question.explanation) throw new Error(`${file}: ${question.id} is missing metadata`);
    if (!Array.isArray(question.options) || question.options.length !== 4) throw new Error(`${file}: ${question.id} must have 4 options`);

    const optionIds = question.options.map((option) => option.id);
    if (new Set(optionIds).size !== 4 || optionIds.some((id) => !id)) throw new Error(`${file}: ${question.id} has invalid option ids`);
    if (question.correct.length !== 1 || !optionIds.includes(question.correct[0])) throw new Error(`${file}: ${question.id} must have exactly one valid correct option`);
    if (question.options.some((option) => !option.text)) throw new Error(`${file}: ${question.id} has an empty option`);
    distribution[question.difficulty] += 1;
  }

  console.log(`${data.title}: ${data.questions.length} questions — basic ${distribution.basic}, medium ${distribution.medium}, hard ${distribution.hard}`);
}

console.log(`Validated ${files.length} lectures and ${total} questions.`);
