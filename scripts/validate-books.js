// Checks data/books.json: required fields, unique ISBN-13 with valid check digit.
const { loadRaw } = require("../backend/src/utils/seedBooks");
const books = loadRaw();
const seen = new Set();
let problems = 0;
const fail = (m) => { problems++; console.error("✗", m); };
for (const b of books) {
  for (const f of ["title", "author", "category", "isbn", "description"]) if (!b[f]) fail(`${b.title || "?"}: missing ${f}`);
  const d = String(b.isbn);
  const sum = [...d.slice(0, 12)].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0);
  if (!/^\d{13}$/.test(d) || (10 - (sum % 10)) % 10 !== Number(d[12])) fail(`${b.title}: invalid ISBN-13 ${d}`);
  if (seen.has(d)) fail(`${b.title}: duplicate ISBN ${d}`);
  seen.add(d);
  if (!(b.totalCopies >= 1)) fail(`${b.title}: totalCopies`);
}
console.log(`${books.length} books, ${new Set(books.map((b) => b.author)).size} authors, ${new Set(books.map((b) => b.category)).size} categories.`);
if (problems) process.exit(1);
console.log("books.json OK");
