import { readdir, readFile } from 'node:fs/promises'
const files = (await readdir('public/data')).filter(f => f.endsWith('.json')); const ids = new Set(); let total = 0
for (const file of files) { const data = JSON.parse(await readFile(`public/data/${file}`, 'utf8')); if (!data.id || !data.title || !Array.isArray(data.questions)) throw Error(`${file}: invalid lecture`); for (const q of data.questions) { total++; if (ids.has(q.id)) throw Error(`duplicate id: ${q.id}`); ids.add(q.id); if (!q.question || q.options.length !== 4 || !q.correct?.length || !q.options.some(o => o.id === q.correct[0])) throw Error(`${file}: invalid question ${q.id}`) } }
console.log(`Validated ${files.length} lectures and ${total} questions.`)
