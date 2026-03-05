const path = require("path");
const fs = require("fs");
const createApp = require("./app");
const { createDatabase } = require("./db");

const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const PORT = process.env.PORT || 3001;

(async () => {
  try {
    const db = await createDatabase(path.join(dataDir, "tasks.db"));
    const app = createApp(db);

    const server = app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use. Stop the other process or run with PORT=<different-port>.`
        );
        process.exit(1);
      }

      console.error("Server startup error:", err);
      process.exit(1);
    });
  } catch (err) {
    console.error("Failed to initialize backend:", err);
    process.exit(1);
  }
})();
