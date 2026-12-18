const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Book = require("../models/Book");
const Author = require("../models/Author");
const Category = require("../models/Category");
const { protect, adminOnly } = require("../middleware/auth");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

function sendValidationError(res, message) {
  return res.status(400).json({ success: false, message });
}

/*
  ARJYA MODULE

  BOOKS
  GET    /                 -> list/search books
  GET    /:id              -> complete book details + availability
  POST   /                 -> add book (admin)
  PUT    /:id              -> edit book (admin)
  DELETE /:id              -> delete book (admin)

  AUTHORS
  GET    /authors
  POST   /authors          -> admin
  PUT    /authors/:id      -> admin
  DELETE /authors/:id      -> admin

  CATEGORIES
  GET    /categories
  POST   /categories       -> admin
  PUT    /categories/:id   -> admin
  DELETE /categories/:id   -> admin
*/

// -------------------------
// BOOK MANAGEMENT
// -------------------------

// Search supports:
// ?search=keyword
// ?title=...
// ?author=...
// ?category=...
// ?isbn=...
router.get("/", async (req, res, next) => {
  try {
    const { search, title, author, category, isbn } = req.query;
    const query = {};

    const andConditions = [];

    if (search?.trim()) {
      const keyword = search.trim();
      const matchingAuthors = await Author.find({
        name: { $regex: keyword, $options: "i" }
      }).select("_id");

      const matchingCategories = await Category.find({
        name: { $regex: keyword, $options: "i" }
      }).select("_id");

      andConditions.push({
        $or: [
          { title: { $regex: keyword, $options: "i" } },
          { isbn: { $regex: keyword, $options: "i" } },
          { author: { $in: matchingAuthors.map((item) => item._id) } },
          { category: { $in: matchingCategories.map((item) => item._id) } }
        ]
      });
    }

    if (title?.trim()) {
      andConditions.push({ title: { $regex: title.trim(), $options: "i" } });
    }

    if (isbn?.trim()) {
      andConditions.push({ isbn: { $regex: isbn.trim(), $options: "i" } });
    }

    if (author?.trim()) {
      const authors = await Author.find({
        name: { $regex: author.trim(), $options: "i" }
      }).select("_id");

      andConditions.push({
        author: { $in: authors.map((item) => item._id) }
      });
    }

    if (category?.trim()) {
      const categories = await Category.find({
        name: { $regex: category.trim(), $options: "i" }
      }).select("_id");

      andConditions.push({
        category: { $in: categories.map((item) => item._id) }
      });
    }

    if (andConditions.length) {
      query.$and = andConditions;
    }

    const books = await Book.find(query)
      .populate("author", "name bio")
      .populate("category", "name description")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      message: "Books fetched successfully",
      data: books
    });
  } catch (error) {
    next(error);
  }
});

// These collection routes must appear before /:id so that "authors" and
// "categories" are not interpreted as MongoDB ObjectIds.
router.get("/authors", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.json({ success: true, message: "Authors fetched successfully", data: authors });
  } catch (error) {
    next(error);
  }
});

router.get("/categories", async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    return res.json({ success: true, message: "Categories fetched successfully", data: categories });
  } catch (error) {
    next(error);
  }
});

// Complete book details + availability.
// Keep this before /:id-related management only because /authors and /categories
// are defined above the dynamic /:id route.
router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return sendValidationError(res, "Invalid book ID");
    }

    const book = await Book.findById(req.params.id)
      .populate("author", "name bio")
      .populate("category", "name description");

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found"
      });
    }

    return res.json({
      success: true,
      message: "Book details fetched successfully",
      data: {
        book,
        availability: {
          totalCopies: book.totalCopies,
          availableCopies: book.availableCopies,
          borrowedCopies: book.totalCopies - book.availableCopies,
          available: book.availableCopies > 0
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, adminOnly, async (req, res, next) => {
  try {
    const {
      title,
      author,
      isbn,
      description,
      coverImage,
      category,
      publishedYear,
      totalCopies,
      availableCopies
    } = req.body;

    if (!title?.trim() || !author) {
      return sendValidationError(res, "Title and author are required");
    }

    if (!isValidId(author)) {
      return sendValidationError(res, "Invalid author ID");
    }

    if (category && !isValidId(category)) {
      return sendValidationError(res, "Invalid category ID");
    }

    const authorExists = await Author.exists({ _id: author });
    if (!authorExists) {
      return res.status(404).json({
        success: false,
        message: "Author not found"
      });
    }

    if (category) {
      const categoryExists = await Category.exists({ _id: category });
      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: "Category not found"
        });
      }
    }

    const copies = Number(totalCopies ?? 1);
    const available = Number(availableCopies ?? copies);

    if (!Number.isInteger(copies) || copies < 0) {
      return sendValidationError(res, "totalCopies must be a non-negative integer");
    }

    if (!Number.isInteger(available) || available < 0 || available > copies) {
      return sendValidationError(
        res,
        "availableCopies must be an integer between 0 and totalCopies"
      );
    }

    const book = await Book.create({
      title: title.trim(),
      author,
      isbn: isbn?.trim() || undefined,
      description: description || "",
      coverImage: coverImage || "",
      category: category || undefined,
      publishedYear,
      totalCopies: copies,
      availableCopies: available
    });

    const populatedBook = await Book.findById(book._id)
      .populate("author", "name bio")
      .populate("category", "name description");

    return res.status(201).json({
      success: true,
      message: "Book added successfully",
      data: populatedBook
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A book with this ISBN already exists"
      });
    }
    next(error);
  }
});

router.put("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return sendValidationError(res, "Invalid book ID");
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found"
      });
    }

    const {
      title,
      author,
      isbn,
      description,
      coverImage,
      category,
      publishedYear,
      totalCopies,
      availableCopies
    } = req.body;

    if (author !== undefined) {
      if (!isValidId(author)) {
        return sendValidationError(res, "Invalid author ID");
      }

      if (!(await Author.exists({ _id: author }))) {
        return res.status(404).json({
          success: false,
          message: "Author not found"
        });
      }

      book.author = author;
    }

    if (category !== undefined && category !== null && category !== "") {
      if (!isValidId(category)) {
        return sendValidationError(res, "Invalid category ID");
      }

      if (!(await Category.exists({ _id: category }))) {
        return res.status(404).json({
          success: false,
          message: "Category not found"
        });
      }

      book.category = category;
    } else if (category === null || category === "") {
      book.category = undefined;
    }

    if (title !== undefined) {
      if (!title.trim()) {
        return sendValidationError(res, "Title cannot be empty");
      }
      book.title = title.trim();
    }

    if (isbn !== undefined) book.isbn = isbn?.trim() || undefined;
    if (description !== undefined) book.description = description;
    if (coverImage !== undefined) book.coverImage = coverImage;
    if (publishedYear !== undefined) book.publishedYear = publishedYear;

    const borrowedCopies = book.totalCopies - book.availableCopies;

    if (totalCopies !== undefined) {
      const newTotal = Number(totalCopies);

      if (!Number.isInteger(newTotal) || newTotal < borrowedCopies) {
        return sendValidationError(
          res,
          `totalCopies cannot be less than currently borrowed copies (${borrowedCopies})`
        );
      }

      book.totalCopies = newTotal;

      // If availableCopies is not explicitly supplied, preserve borrowed count.
      if (availableCopies === undefined) {
        book.availableCopies = newTotal - borrowedCopies;
      }
    }

    if (availableCopies !== undefined) {
      const newAvailable = Number(availableCopies);

      if (
        !Number.isInteger(newAvailable) ||
        newAvailable < 0 ||
        newAvailable > book.totalCopies ||
        book.totalCopies - newAvailable > borrowedCopies
      ) {
        return sendValidationError(
          res,
          "availableCopies cannot exceed totalCopies or reduce currently borrowed stock"
        );
      }

      book.availableCopies = newAvailable;
    }

    await book.save();

    const updatedBook = await Book.findById(book._id)
      .populate("author", "name bio")
      .populate("category", "name description");

    return res.json({
      success: true,
      message: "Book updated successfully",
      data: updatedBook
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A book with this ISBN already exists"
      });
    }
    next(error);
  }
});

router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return sendValidationError(res, "Invalid book ID");
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found"
      });
    }

    const activeBorrowing = await require("../models/Borrowing").exists({
      book: book._id,
      status: { $in: ["borrowed", "overdue"] }
    });

    if (activeBorrowing) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete a book while it is currently borrowed"
      });
    }

    await Book.deleteOne({ _id: book._id });

    return res.json({
      success: true,
      message: "Book deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
});

// -------------------------
// AUTHOR MANAGEMENT
// -------------------------

router.post("/authors", protect, adminOnly, async (req, res, next) => {
  try {
    const { name, bio } = req.body;

    if (!name?.trim()) {
      return sendValidationError(res, "Author name is required");
    }

    const author = await Author.create({
      name: name.trim(),
      bio: bio || ""
    });

    return res.status(201).json({
      success: true,
      message: "Author added successfully",
      data: author
    });
  } catch (error) {
    next(error);
  }
});

router.put("/authors/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return sendValidationError(res, "Invalid author ID");
    }

    const author = await Author.findById(req.params.id);

    if (!author) {
      return res.status(404).json({
        success: false,
        message: "Author not found"
      });
    }

    if (req.body.name !== undefined) {
      if (!req.body.name.trim()) {
        return sendValidationError(res, "Author name cannot be empty");
      }
      author.name = req.body.name.trim();
    }

    if (req.body.bio !== undefined) author.bio = req.body.bio;

    await author.save();

    return res.json({
      success: true,
      message: "Author updated successfully",
      data: author
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/authors/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return sendValidationError(res, "Invalid author ID");
    }

    const author = await Author.findById(req.params.id);

    if (!author) {
      return res.status(404).json({
        success: false,
        message: "Author not found"
      });
    }

    const bookUsingAuthor = await Book.exists({ author: author._id });

    if (bookUsingAuthor) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete author while books are linked to this author"
      });
    }

    await Author.deleteOne({ _id: author._id });

    return res.json({
      success: true,
      message: "Author deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
});

// -------------------------
// CATEGORY MANAGEMENT
// -------------------------

router.post("/categories", protect, adminOnly, async (req, res, next) => {
  try {
    const { name, description } = req.body;

    if (!name?.trim()) {
      return sendValidationError(res, "Category name is required");
    }

    const category = await Category.create({
      name: name.trim(),
      description: description || ""
    });

    return res.status(201).json({
      success: true,
      message: "Category added successfully",
      data: category
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category with this name already exists"
      });
    }
    next(error);
  }
});

router.put("/categories/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return sendValidationError(res, "Invalid category ID");
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    if (req.body.name !== undefined) {
      if (!req.body.name.trim()) {
        return sendValidationError(res, "Category name cannot be empty");
      }
      category.name = req.body.name.trim();
    }

    if (req.body.description !== undefined) {
      category.description = req.body.description;
    }

    await category.save();

    return res.json({
      success: true,
      message: "Category updated successfully",
      data: category
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category with this name already exists"
      });
    }
    next(error);
  }
});

router.delete("/categories/:id", protect, adminOnly, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return sendValidationError(res, "Invalid category ID");
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    const bookUsingCategory = await Book.exists({ category: category._id });

    if (bookUsingCategory) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete category while books are linked to this category"
      });
    }

    await Category.deleteOne({ _id: category._id });

    return res.json({
      success: true,
      message: "Category deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
