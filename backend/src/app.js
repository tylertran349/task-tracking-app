const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");

function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use("/api/auth", authRoutes(db));
  app.use("/api/tasks", taskRoutes(db));

  app.use((err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Invalid JSON in request body" });
    }
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

module.exports = createApp;
