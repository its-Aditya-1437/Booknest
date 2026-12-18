// Inserts the raw catalogue in data/books.json. Idempotent: books are matched by
// ISBN and existing ones are left untouched (so admin edits are never overwritten).
const path = require("path");
const fs = require("fs");
const Author = require("../models/Author");
const Category = require("../models/Category");
const Book = require("../models/Book");

const DATA_FILE = path.resolve(__dirname, "../../../data/books.json");

function loadRaw() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

async function seedBooks({ log = console.log } = {}) {
  const raw = loadRaw();
  const authorIds = new Map();
  const categoryIds = new Map();

  for (const name of new Set(raw.map((b) => b.author))) {
    const doc = await Author.findOneAndUpdate({ name }, { $setOnInsert: { name } }, { upsert: true, new: true });
    authorIds.set(name, doc._id);
  }
  for (const name of new Set(raw.map((b) => b.category))) {
    const doc = await Category.findOneAndUpdate({ name }, { $setOnInsert: { name } }, { upsert: true, new: true });
    categoryIds.set(name, doc._id);
  }

  const existing = new Set((await Book.find({ isbn: { $in: raw.map((b) => b.isbn) } }).select("isbn")).map((b) => b.isbn));
  const fresh = raw
    .filter((b) => !existing.has(b.isbn))
    .map((b) => ({
      title: b.title,
      isbn: b.isbn,
      author: authorIds.get(b.author),
      category: categoryIds.get(b.category),
      publishedYear: b.publishedYear ?? undefined,
      description: b.description,
      coverImage: b.coverImage,
      totalCopies: b.totalCopies,
      availableCopies: b.totalCopies
    }));

  if (fresh.length) await Book.insertMany(fresh, { ordered: false });
  log(`Catalogue seed: ${fresh.length} added, ${raw.length - fresh.length} already present (${raw.length} in data/books.json).`);
  return { added: fresh.length, total: raw.length };
}

module.exports = { seedBooks, loadRaw };
