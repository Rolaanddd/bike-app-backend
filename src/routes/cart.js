const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require("../controllers/cartController");

router.use(authMiddleware); // All cart routes need a valid token

router.get("/", getCart); // Get user's cart
router.post("/", addToCart); // Add item to cart
router.patch("/:id", updateCartItem); // Update item quantity
router.delete("/", clearCart); // Clear entire cart
router.delete("/:id", removeCartItem); // Remove single item

module.exports = router;
