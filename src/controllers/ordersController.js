const pool = require("../db/pool");

// ── GET ORDER HISTORY ─────────────────────────────────────────
// GET /api/orders
async function getOrders(req, res) {
  try {
    // Fetch all orders for this user
    const ordersResult = await pool.query(
      `SELECT * FROM orders WHERE user_id = $1 ORDER BY placed_at DESC`,
      [req.user.id],
    );

    if (ordersResult.rows.length === 0) {
      return res.status(200).json({ orders: [] });
    }

    const orderIds = ordersResult.rows.map((o) => o.id);

    // Fetch all items for those orders in one query
    const itemsResult = await pool.query(
      `SELECT * FROM order_items WHERE order_id = ANY($1::int[])`,
      [orderIds],
    );

    // Group items by order_id
    const itemsByOrder = {};
    for (const item of itemsResult.rows) {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push(item);
    }

    const orders = ordersResult.rows.map((order) => ({
      ...order,
      items: itemsByOrder[order.id] || [],
    }));

    return res.status(200).json({ orders });
  } catch (err) {
    console.error("Get orders error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── GET SINGLE ORDER ──────────────────────────────────────────
// GET /api/orders/:id
async function getOrderById(req, res) {
  const { id } = req.params;

  try {
    const orderResult = await pool.query(
      `SELECT * FROM orders WHERE id = $1 AND user_id = $2`,
      [id, req.user.id],
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const itemsResult = await pool.query(
      `SELECT * FROM order_items WHERE order_id = $1`,
      [id],
    );

    return res.status(200).json({
      order: { ...orderResult.rows[0], items: itemsResult.rows },
    });
  } catch (err) {
    console.error("Get order by id error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── PLACE ORDER ───────────────────────────────────────────────
// POST /api/orders
// Converts the user's current cart into an order, then clears the cart
// body: { payment_method, payment_ref? }
async function placeOrder(req, res) {
  const { payment_method = "cod", payment_ref = null } = req.body;
  const SHIPPING = 250;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Fetch cart items with bike details
    const cartResult = await client.query(
      `SELECT
         c.id AS cart_id,
         c.quantity,
         c.variant,
         b.id    AS bike_id,
         b.name  AS bike_name,
         b.image AS bike_image,
         b.price
       FROM cart c
       JOIN bikes b ON b.id = c.bike_id
       WHERE c.user_id = $1`,
      [req.user.id],
    );

    if (cartResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Cart is empty" });
    }

    // 2. Calculate totals
    const subtotal = cartResult.rows.reduce(
      (sum, item) => sum + parseFloat(item.price) * item.quantity,
      0,
    );
    const total = subtotal + SHIPPING;

    // 3. Fetch user's address for snapshot
    const userResult = await client.query(
      `SELECT address_line, address_city, address_state, address_zip, address_country
       FROM users WHERE id = $1`,
      [req.user.id],
    );
    const addr = userResult.rows[0] || {};

    // 4. Create the order
    const orderResult = await client.query(
      `INSERT INTO orders
         (user_id, status, subtotal, shipping, total,
          address_line, address_city, address_state, address_zip, address_country,
          payment_method, payment_ref)
       VALUES ($1, 'confirmed', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        req.user.id,
        subtotal,
        SHIPPING,
        total,
        addr.address_line || null,
        addr.address_city || null,
        addr.address_state || null,
        addr.address_zip || null,
        addr.address_country || null,
        payment_method,
        payment_ref,
      ],
    );

    const order = orderResult.rows[0];

    // 5. Insert order items (snapshot of each bike)
    for (const item of cartResult.rows) {
      await client.query(
        `INSERT INTO order_items
           (order_id, bike_id, bike_name, bike_image, variant, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          order.id,
          item.bike_id,
          item.bike_name,
          item.bike_image,
          item.variant,
          item.quantity,
          parseFloat(item.price),
          parseFloat(item.price) * item.quantity,
        ],
      );
    }

    // 6. Clear the cart
    await client.query(`DELETE FROM cart WHERE user_id = $1`, [req.user.id]);

    await client.query("COMMIT");

    // 7. Return the full order with items
    const finalItems = await pool.query(
      `SELECT * FROM order_items WHERE order_id = $1`,
      [order.id],
    );

    return res.status(201).json({
      message: "Order placed successfully!",
      order: { ...order, items: finalItems.rows },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Place order error:", err);
    return res.status(500).json({ error: "Server error" });
  } finally {
    client.release();
  }
}

// ── CANCEL ORDER ──────────────────────────────────────────────
// PATCH /api/orders/:id/cancel
async function cancelOrder(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `UPDATE orders
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND user_id = $2
         AND status IN ('pending', 'confirmed')
       RETURNING *`,
      [id, req.user.id],
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ error: "Order not found or cannot be cancelled" });
    }

    return res
      .status(200)
      .json({ message: "Order cancelled", order: result.rows[0] });
  } catch (err) {
    console.error("Cancel order error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

module.exports = { getOrders, getOrderById, placeOrder, cancelOrder };
