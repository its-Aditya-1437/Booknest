const express = require("express");
const { protect } = require("../middleware/auth");
const {
  getProfile,
  updateProfile,
  getMyBooks,
  getWishlist,
  addWishlist,
  removeWishlist
} = require("../controllers/userController");

const router = express.Router();

router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.get("/my-books", protect, getMyBooks);
router.get("/wishlist", protect, getWishlist);
router.post("/wishlist/:bookId", protect, addWishlist);
router.delete("/wishlist/:bookId", protect, removeWishlist);

module.exports = router;
