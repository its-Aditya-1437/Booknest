const express = require("express");
const { register, login } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { getProfile } = require("../controllers/userController");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getProfile);

module.exports = router;
