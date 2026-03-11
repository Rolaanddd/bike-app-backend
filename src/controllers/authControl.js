const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");

// ── REGISTER ─────────────────────────────────────────────────
async function register(req, res) {
  const { full_name, email, city, age, password } = req.body;

  if (!full_name || !email || !password) {
    return res
      .status(400)
      .json({ error: "Name, email and password are required" });
  }

  try {
    // Check if email is already taken
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
      email.toLowerCase(),
    ]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }

    // Hash the password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save the new user
    const result = await pool.query(
      `INSERT INTO users (full_name, email, city, age, password)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, full_name, email, city, age`,
      [
        full_name.trim(),
        email.toLowerCase().trim(),
        city || null,
        age || null,
        hashedPassword,
      ],
    );

    const user = result.rows[0];

    // Create a token for this user
    const token = jwt.sign(
      { id: user.id, email: user.email, full_name: user.full_name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN },
    );

    return res.status(201).json({ message: "Account created!", token, user });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

// ── LOGIN ─────────────────────────────────────────────────────
async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    // Find user by email
    const result = await pool.query(
      `SELECT id, full_name, email, password, city, age,
              avatar_url, address_line, address_city,
              address_state, address_zip, address_country
       FROM users WHERE email = $1`,
      [email.toLowerCase().trim()],
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = result.rows[0];

    // Check password
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Create token
    const token = jwt.sign(
      { id: user.id, email: user.email, full_name: user.full_name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN },
    );

    // Remove password from response
    const { password: _, ...safeUser } = user;

    return res
      .status(200)
      .json({ message: "Login successful", token, user: safeUser });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}

module.exports = { register, login };
