const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "Author", required: true },
    isbn: { type: String, trim: true, unique: true, sparse: true },
    description: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    publishedYear: { type: Number },
    totalCopies: { type: Number, required: true, min: 0, default: 1 },
    availableCopies: { type: Number, required: true, min: 0, default: 1 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Book", bookSchema);
