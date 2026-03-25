const express = require("express");
const router = express.Router();
const { getAllBikes, getBikeById } = require("../controllers/bikesController");

// Public routes — no auth needed
router.get("/", getAllBikes);
router.get("/:id", getBikeById);

module.exports = router;
