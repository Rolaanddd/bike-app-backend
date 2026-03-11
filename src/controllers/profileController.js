const pool = require("../db/pool");

// ── GET PROFILE ───────────────────────────────────────────────
async function getProfile(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, city, age,
              avatar_url, address_line, address_city,
              address_state, address_zip, address_country
       FROM users WHERE id = $1`,
      [req.user.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.status(200).json({ user: result.rows[0] });
  } catch (err) {
    console.error("Get profile error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── UPDATE PROFILE ────────────────────────────────────────────
async function updateProfile(req, res) {
  const {
    full_name,
    city,
    age,
    avatar_url,
    address_line,
    address_city,
    address_state,
    address_zip,
    address_country,
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE users SET
         full_name       = COALESCE($1, full_name),
         city            = COALESCE($2, city),
         age             = COALESCE($3, age),
         avatar_url      = COALESCE($4, avatar_url),
         address_line    = COALESCE($5, address_line),
         address_city    = COALESCE($6, address_city),
         address_state   = COALESCE($7, address_state),
         address_zip     = COALESCE($8, address_zip),
         address_country = COALESCE($9, address_country)
       WHERE id = $10
       RETURNING id, full_name, email, city, age,
                 avatar_url, address_line, address_city,
                 address_state, address_zip, address_country`,
      [
        full_name || null,
        city || null,
        age || null,
        avatar_url || null,
        address_line || null,
        address_city || null,
        address_state || null,
        address_zip || null,
        address_country || null,
        req.user.id,
      ],
    );

    return res
      .status(200)
      .json({ message: "Profile updated", user: result.rows[0] });
  } catch (err) {
    console.error("Update profile error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

module.exports = { getProfile, updateProfile };
