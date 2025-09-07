import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../db/index.js";

const router = express.Router();

// Signup
router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const trimmedName = (name || "").trim();
    const normalizedEmail = (email || "").trim().toLowerCase();
    const trimmedPassword = (password || "").trim();

    if (!trimmedName || !normalizedEmail || !trimmedPassword) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }

    const hashedPassword = await bcrypt.hash(trimmedPassword, 10);
    // Check existence case-insensitively
    const existing = await pool.query("SELECT id FROM users WHERE lower(email) = $1", [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "User already exists" });
    }

    const result = await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *",
      [trimmedName, normalizedEmail, hashedPassword]
    );
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error("/api/auth/signup error:", err);
    if (err && err.code === '23505') {
      return res.status(400).json({ error: "User already exists" });
    }
    return res.status(500).json({ error: "Server error" });
  }
});

// Login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const normalizedEmail = (email || "").trim().toLowerCase();
    const trimmedPassword = (password || "").trim();

    if (!normalizedEmail || !trimmedPassword) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const result = await pool.query("SELECT * FROM users WHERE lower(email) = $1", [normalizedEmail]);
    if (result.rows.length === 0) return res.status(400).json({ error: "User not found" });

    const user = result.rows[0];
    const valid = await bcrypt.compare(trimmedPassword, user.password);
    if (!valid) return res.status(401).json({ error: "Invalid password" });

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not set in environment variables");
      return res.status(500).json({ error: "Server configuration error" });
    }
    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error("/api/auth/login error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
