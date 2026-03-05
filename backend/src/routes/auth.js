const { Router } = require("express");
const bcrypt = require("bcryptjs");
const { generateToken } = require("../middleware/auth");

const SALT_ROUNDS = 10;

function authRoutes(db) {
  const router = Router();

  router.post("/register", async (req, res) => {
    try {
      const { name, password } = req.body;
      const email = req.body.email?.toLowerCase().trim();

      if (!email || !name || !password) {
        return res
          .status(400)
          .json({ error: "Email, name, and password are required" });
      }

      if (password.length < 6) {
        return res
          .status(400)
          .json({ error: "Password must be at least 6 characters" });
      }

      const existing = db.get("SELECT id FROM users WHERE email = ?", [email]);
      if (existing) {
        return res
          .status(409)
          .json({ error: "An account with this email already exists" });
      }

      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      const result = db.run(
        "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
        [email, name, passwordHash]
      );

      const user = { id: result.lastInsertRowid, email, name };
      const token = generateToken(user);
      res.status(201).json({ user, token });
    } catch (err) {
      console.error("Registration error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.post("/login", async (req, res) => {
    try {
      const { password } = req.body;
      const email = req.body.email?.toLowerCase().trim();

      if (!email || !password) {
        return res
          .status(400)
          .json({ error: "Email and password are required" });
      }

      const user = db.get("SELECT * FROM users WHERE email = ?", [email]);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = generateToken(user);
      res.json({
        user: { id: user.id, email: user.email, name: user.name },
        token,
      });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  return router;
}

module.exports = authRoutes;
