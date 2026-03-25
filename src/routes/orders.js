const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const {
  getOrders,
  getOrderById,
  placeOrder,
  cancelOrder,
} = require("../controllers/ordersController");

router.use(authMiddleware); // All order routes need a valid token

router.get("/", getOrders); // Order history
router.get("/:id", getOrderById); // Single order detail
router.post("/", placeOrder); // Place order from cart
router.patch("/:id/cancel", cancelOrder); // Cancel an order

module.exports = router;
