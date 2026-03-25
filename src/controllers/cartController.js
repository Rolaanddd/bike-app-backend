const pool = require("../db/pool");

// ── GET CART ──────────────────────────────────────────────────
// GET /api/cart
async function getCart(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         c.id,
         c.quantity,
         c.variant,
         c.added_at,
         b.id          AS bike_id,
         b.name,
         b.category,
         b.price,
         b.rating,
         b.image,
         b.series,
         b.engine
       FROM cart c
       JOIN bikes b ON b.id = c.bike_id
       WHERE c.user_id = $1
       ORDER BY c.added_at DESC`,
      [req.user.id],
    );

    const items = result.rows.map((row) => ({
      id: row.id,
      quantity: row.quantity,
      variant: row.variant,
      added_at: row.added_at,
      bike: {
        id: row.bike_id,
        name: row.name,
        category: row.category,
        price: parseFloat(row.price),
        rating: parseFloat(row.rating),
        image: row.image,
        series: row.series,
        engine: row.engine,
      },
    }));

    // Calculate totals
    const subtotal = items.reduce(
      (sum, item) => sum + item.bike.price * item.quantity,
      0,
    );

    return res.status(200).json({ items, subtotal, count: items.length });
  } catch (err) {
    console.error("Get cart error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── ADD TO CART ───────────────────────────────────────────────
// POST /api/cart
// body: { bike_id, quantity?, variant? }
async function addToCart(req, res) {
  const { bike_id, quantity = 1, variant = null } = req.body;

  if (!bike_id) {
    return res.status(400).json({ error: "bike_id is required" });
  }

  try {
    // Check bike exists
    const bikeCheck = await pool.query(
      `SELECT id, stock FROM bikes WHERE id = $1`,
      [bike_id],
    );
    if (bikeCheck.rows.length === 0) {
      return res.status(404).json({ error: "Bike not found" });
    }

    // Upsert: if same user+bike+variant already in cart, increment quantity
    const result = await pool.query(
      `INSERT INTO cart (user_id, bike_id, quantity, variant)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, bike_id, variant)
       DO UPDATE SET quantity = cart.quantity + EXCLUDED.quantity
       RETURNING *`,
      [req.user.id, bike_id, quantity, variant],
    );

    return res
      .status(201)
      .json({ message: "Added to cart", item: result.rows[0] });
  } catch (err) {
    console.error("Add to cart error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── UPDATE CART ITEM QUANTITY ─────────────────────────────────
// PATCH /api/cart/:id
// body: { quantity }
async function updateCartItem(req, res) {
  const { id } = req.params;
  const { quantity } = req.body;

  if (!quantity || quantity < 1) {
    return res.status(400).json({ error: "quantity must be at least 1" });
  }

  try {
    const result = await pool.query(
      `UPDATE cart SET quantity = $1
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [quantity, id, req.user.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Cart item not found" });
    }

    return res
      .status(200)
      .json({ message: "Cart updated", item: result.rows[0] });
  } catch (err) {
    console.error("Update cart item error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── REMOVE CART ITEM ──────────────────────────────────────────
// DELETE /api/cart/:id
async function removeCartItem(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `DELETE FROM cart WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.user.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Cart item not found" });
    }

    return res.status(200).json({ message: "Item removed from cart" });
  } catch (err) {
    console.error("Remove cart item error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── CLEAR CART ────────────────────────────────────────────────
// DELETE /api/cart
async function clearCart(req, res) {
  try {
    await pool.query(`DELETE FROM cart WHERE user_id = $1`, [req.user.id]);
    return res.status(200).json({ message: "Cart cleared" });
  } catch (err) {
    console.error("Clear cart error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
