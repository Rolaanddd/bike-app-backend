const pool = require("../db/pool");

// ── GET ALL BIKES ─────────────────────────────────────────────
// GET /api/bikes
// Query params: category, popular, search
async function getAllBikes(req, res) {
  const { category, popular, search } = req.query;

  let query = `SELECT * FROM bikes WHERE 1=1`;
  const params = [];

  if (category) {
    params.push(category.toUpperCase());
    query += ` AND category = $${params.length}`;
  }

  if (popular === "true") {
    query += ` AND popular = TRUE`;
  }

  if (search) {
    params.push(`%${search}%`);
    query += ` AND (name ILIKE $${params.length} OR category ILIKE $${params.length})`;
  }

  query += ` ORDER BY popular DESC, rating DESC`;

  try {
    const result = await pool.query(query, params);
    return res.status(200).json({ bikes: result.rows });
  } catch (err) {
    console.error("Get all bikes error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── GET SINGLE BIKE ───────────────────────────────────────────
// GET /api/bikes/:id
async function getBikeById(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query(`SELECT * FROM bikes WHERE id = $1`, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Bike not found" });
    }

    return res.status(200).json({ bike: result.rows[0] });
  } catch (err) {
    console.error("Get bike by id error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

module.exports = { getAllBikes, getBikeById };
