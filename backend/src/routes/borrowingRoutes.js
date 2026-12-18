const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const { protect } = require("../middleware/auth");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Borrow a book.
// Stock is checked and decremented in the same atomic Book update so two
// simultaneous requests cannot borrow the final copy twice.
router.post("/:bookId", protect, async (req, res, next) => {
  try {
    const { bookId } = req.params;

    if (!isValidId(bookId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID"
      });
    }

    const existingActiveBorrow = await Borrowing.findOne({
      user: req.user.id,
      book: bookId,
      status: { $in: ["borrowed", "overdue"] }
    });

    if (existingActiveBorrow) {
      return res.status(409).json({
        success: false,
        message: "You have already borrowed this book and have not returned it yet"
      });
    }

    const dueDate = req.body.dueDate
      ? new Date(req.body.dueDate)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    if (Number.isNaN(dueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid dueDate"
      });
    }

    if (dueDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "dueDate must be in the future"
      });
    }

    const book = await Book.findOneAndUpdate(
      {
        _id: bookId,
        availableCopies: { $gt: 0 }
      },
      {
        $inc: { availableCopies: -1 }
      },
      {
        new: true
      }
    )
      .populate("author", "name bio")
      .populate("category", "name description");

    if (!book) {
      const exists = await Book.exists({ _id: bookId });

      return res.status(exists ? 409 : 404).json({
        success: false,
        message: exists
          ? "No available copies of this book"
          : "Book not found"
      });
    }

    try {
      const borrowing = await Borrowing.create({
        user: req.user.id,
        book: book._id,
        dueDate,
        status: "borrowed"
      });

      const populatedBorrowing = await Borrowing.findById(borrowing._id)
        .populate("book", "title isbn totalCopies availableCopies")
        .populate("user", "name email");

      return res.status(201).json({
        success: true,
        message: "Book borrowed successfully",
        data: populatedBorrowing
      });
    } catch (error) {
      // Roll back stock if the borrowing record could not be created.
      await Book.updateOne(
        { _id: book._id },
        { $inc: { availableCopies: 1 } }
      );
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

// Return a borrowed book.
// The borrowing status is changed atomically so the same record cannot be returned twice.
router.put("/:id/return", protect, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrowing ID"
      });
    }

    const borrowing = await Borrowing.findOneAndUpdate(
      {
        _id: id,
        user: req.user.id,
        status: { $in: ["borrowed", "overdue"] }
      },
      {
        $set: {
          returnDate: new Date(),
          status: "returned"
        }
      },
      { new: true }
    );

    if (!borrowing) {
      return res.status(404).json({
        success: false,
        message: "Active borrowing record not found"
      });
    }

    // Increase stock only when the book has room below totalCopies.
    // The condition is part of the update filter, so it stays atomic.
    const bookDoc = await Book.findById(borrowing.book).select("totalCopies");
    const book = bookDoc && await Book.findOneAndUpdate(
      { _id: borrowing.book, availableCopies: { $lt: bookDoc.totalCopies } },
      { $inc: { availableCopies: 1 } },
      { new: true }
    )
      .populate("author", "name bio")
      .populate("category", "name description");

    if (!book) {
      // Keep the borrowing record consistent if stock could not be restored.
      await Borrowing.updateOne(
        { _id: borrowing._id, status: "returned" },
        {
          $set: {
            status: "borrowed",
            returnDate: null
          }
        }
      );

      return res.status(409).json({
        success: false,
        message: "Book stock could not be updated because it is already at maximum"
      });
    }

    const populatedBorrowing = await Borrowing.findById(borrowing._id)
      .populate("book", "title isbn totalCopies availableCopies")
      .populate("user", "name email");

    return res.json({
      success: true,
      message: "Book returned successfully",
      data: populatedBorrowing
    });
  } catch (error) {
    next(error);
  }
});

// Borrowing history for the logged-in user.
router.get("/history", protect, async (req, res, next) => {
  try {
    const history = await Borrowing.find({ user: req.user.id })
      .populate("book", "title isbn author category totalCopies availableCopies")
      .populate({
        path: "book",
        populate: [
          { path: "author", select: "name" },
          { path: "category", select: "name" }
        ]
      })
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      message: "Borrowing history fetched successfully",
      data: history
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
