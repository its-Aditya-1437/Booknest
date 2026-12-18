const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const User = require("../models/User");
const Borrowing = require("../models/Borrowing");
const Wishlist = require("../models/Wishlist");
const Book = require("../models/Book");

const { publicUser } = require("./authController");


// ============================================================
// CHECK MONGODB OBJECT ID
// ============================================================

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}


// ============================================================
// CALCULATE BORROWING STATUS
// ============================================================

function calculateStatus(record) {
  if (record.status === "returned") {
    return "returned";
  }

  if (
    record.dueDate &&
    new Date(record.dueDate) < new Date()
  ) {
    return "overdue";
  }

  return "borrowed";
}


// ============================================================
// GET MY PROFILE
// GET /api/user/profile
// ============================================================

async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id)
      .select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists"
      });
    }

    return res.json({
      success: true,
      message: "Profile fetched successfully",
      data: publicUser(user)
    });

  } catch (error) {
    next(error);
  }
}


// ============================================================
// UPDATE MY PROFILE
// PUT /api/user/profile
//
// Can update:
// - name
// - email
// - password
//
// Password must contain at least 6 characters.
// ============================================================

async function updateProfile(req, res, next) {
  try {
    const {
      name,
      email,
      currentPassword,
      newPassword,
      confirmPassword
    } = req.body;


    // --------------------------------------------------------
    // FIND LOGGED-IN USER
    // --------------------------------------------------------

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists"
      });
    }


    // --------------------------------------------------------
    // UPDATE NAME
    // --------------------------------------------------------

    if (name !== undefined) {

      const cleanName = String(name).trim();

      if (cleanName.length < 2) {
        return res.status(400).json({
          success: false,
          message: "Name must contain at least 2 characters"
        });
      }

      user.name = cleanName;
    }


    // --------------------------------------------------------
    // UPDATE EMAIL
    // --------------------------------------------------------

    if (email !== undefined) {

      const cleanEmail =
        String(email).trim().toLowerCase();

      const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address"
        });
      }


      // Check whether another account uses this email
      const duplicate = await User.findOne({
        email: cleanEmail,
        _id: {
          $ne: user._id
        }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email is already registered"
        });
      }

      user.email = cleanEmail;
    }


    // --------------------------------------------------------
    // CHANGE PASSWORD (minimum 6 characters)
    // --------------------------------------------------------

    if (
      newPassword !== undefined &&
      newPassword !== ""
    ) {

      // Current password is required
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message:
            "Current password is required to change password"
        });
      }


      if (typeof newPassword !== "string" || newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: "New password must contain at least 6 characters"
        });
      }


      // Confirm new password
      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message:
            "New passwords do not match"
        });
      }


      // Verify current password
      const matches = await bcrypt.compare(
        currentPassword,
        user.password
      );

      if (!matches) {
        return res.status(401).json({
          success: false,
          message:
            "Current password is incorrect"
        });
      }


      // Hash new password
      user.password =
        await bcrypt.hash(newPassword, 12);
    }


    // --------------------------------------------------------
    // SAVE USER
    // --------------------------------------------------------

    await user.save();


    return res.json({
      success: true,
      message: "Profile updated successfully",
      data: publicUser(user)
    });

  } catch (error) {

    // Duplicate email
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    next(error);
  }
}


// ============================================================
// GET MY BOOKS
// GET /api/user/my-books
// ============================================================

async function getMyBooks(req, res, next) {
  try {

    const records = await Borrowing.find({
      user: req.user.id
    })
      .populate({
        path: "book",
        select:
          "title isbn coverImage author category totalCopies availableCopies"
      })
      .populate({
        path: "book",
        populate: [
          {
            path: "author",
            select: "name"
          },
          {
            path: "category",
            select: "name"
          }
        ]
      })
      .sort({
        createdAt: -1
      });


    const data = records.map(record => ({
      id: record._id,
      borrowDate: record.borrowDate,
      dueDate: record.dueDate,
      returnDate: record.returnDate,
      status: calculateStatus(record),
      book: record.book
    }));


    return res.json({
      success: true,
      message: "My books fetched successfully",
      data
    });

  } catch (error) {
    next(error);
  }
}


// ============================================================
// GET MY WISHLIST
// GET /api/user/wishlist
// ============================================================

async function getWishlist(req, res, next) {
  try {

    const items = await Wishlist.find({
      user: req.user.id
    })
      .populate({
        path: "book",
        select:
          "title isbn coverImage author category totalCopies availableCopies"
      })
      .populate({
        path: "book",
        populate: [
          {
            path: "author",
            select: "name"
          },
          {
            path: "category",
            select: "name"
          }
        ]
      })
      .sort({
        createdAt: -1
      });


    return res.json({
      success: true,
      message: "Wishlist fetched successfully",
      data: items
    });

  } catch (error) {
    next(error);
  }
}


// ============================================================
// ADD BOOK TO WISHLIST
// POST /api/user/wishlist/:bookId
// ============================================================

async function addWishlist(req, res, next) {
  try {

    const {
      bookId
    } = req.params;


    // Check book ID
    if (!validId(bookId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID"
      });
    }


    // Check book exists
    const book = await Book.findById(bookId);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found"
      });
    }


    // Check if already in wishlist
    const existing = await Wishlist.findOne({
      user: req.user.id,
      book: bookId
    });


    if (existing) {
      return res.status(409).json({
        success: false,
        message:
          "Book is already in your wishlist",
        data: existing
      });
    }


    // Create wishlist item
    const item = await Wishlist.create({
      user: req.user.id,
      book: bookId
    });


    // Return populated item
    const populated =
      await Wishlist.findById(item._id)
        .populate(
          "book",
          "title isbn coverImage"
        );


    return res.status(201).json({
      success: true,
      message: "Book added to wishlist",
      data: populated
    });

  } catch (error) {

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "Book is already in your wishlist"
      });
    }

    next(error);
  }
}


// ============================================================
// REMOVE BOOK FROM WISHLIST
// DELETE /api/user/wishlist/:bookId
// ============================================================

async function removeWishlist(req, res, next) {
  try {

    const {
      bookId
    } = req.params;


    // Check book ID
    if (!validId(bookId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid book ID"
      });
    }


    // Remove wishlist item
    const removed =
      await Wishlist.findOneAndDelete({
        user: req.user.id,
        book: bookId
      });


    if (!removed) {
      return res.status(404).json({
        success: false,
        message:
          "Book is not in your wishlist"
      });
    }


    return res.json({
      success: true,
      message:
        "Book removed from wishlist"
    });

  } catch (error) {
    next(error);
  }
}


// ============================================================
// EXPORT CONTROLLERS
// ============================================================

module.exports = {
  getProfile,
  updateProfile,
  getMyBooks,
  getWishlist,
  addWishlist,
  removeWishlist
};