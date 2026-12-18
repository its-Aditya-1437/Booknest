// Loads the raw catalogue (data/books.json) into MongoDB. Safe to re-run.
//   npm run seed
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const connectDB = require("../backend/src/config/db");
const { seedBooks } = require("../backend/src/utils/seedBooks");

(async () => {
  await connectDB();
  await seedBooks();
  await mongoose.connection.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
