const express = require("express");
const router = express.Router();

const Book = require("../models/Book");
const User = require("../models/User");
const Borrowing = require("../models/Borrowing");
const { protect, adminOnly } = require("../middleware/auth");

router.use(protect, adminOnly);

// Library-wide numbers for the admin overview.
router.get("/stats", async (req, res, next) => {
  try {
    const now = new Date();
    const active = { status: { $in: ["borrowed", "overdue"] } };

    const [titles, copies, users, activeLoans, overdueLoans, returnedLoans, top] = await Promise.all([
      Book.countDocuments(),
      Book.aggregate([{ $group: { _id: null, total: { $sum: "$totalCopies" }, available: { $sum: "$availableCopies" } } }]),
      User.countDocuments(),
      Borrowing.countDocuments(active),
      Borrowing.countDocuments({ ...active, dueDate: { $lt: now } }),
      Borrowing.countDocuments({ status: "returned" }),
      Borrowing.aggregate([
        { $group: { _id: "$book", loans: { $sum: 1 } } },
        { $sort: { loans: -1 } },
        { $limit: 5 },
        { $lookup: { from: "books", localField: "_id", foreignField: "_id", as: "book" } },
        { $unwind: "$book" },
        { $project: { _id: 0, title: "$book.title", loans: 1 } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        titles,
        totalCopies: copies[0]?.total || 0,
        availableCopies: copies[0]?.available || 0,
        users,
        activeLoans,
        overdueLoans,
        returnedLoans,
        topBooks: top
      }
    });
  } catch (error) { next(error); }
});

// Every loan in the library. ?status=active|overdue|returned
router.get("/borrowings", async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status === "returned") filter.status = "returned";
    else if (status === "active") filter.status = { $in: ["borrowed", "overdue"] };
    else if (status === "overdue") { filter.status = { $in: ["borrowed", "overdue"] }; filter.dueDate = { $lt: new Date() }; }

    const rows = await Borrowing.find(filter)
      .populate("user", "name email")
      .populate("book", "title isbn")
      .sort({ createdAt: -1 })
      .limit(300);
    res.json({ success: true, data: rows });
  } catch (error) { next(error); }
});

router.get("/users", async (req, res, next) => {
  try {
    const users = await User.find().select("name email role createdAt").sort({ createdAt: -1 }).limit(300);
    res.json({ success: true, data: users });
  } catch (error) { next(error); }
});

module.exports = router;
