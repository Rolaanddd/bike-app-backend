const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const {
  getProfile,
  updateProfile,
} = require("../controllers/profileController");

router.use(authMiddleware); // All profile routes need a valid token

router.get("/", getProfile);
router.patch("/", updateProfile);

module.exports = router;
