const { Router } = require("express");
const { authenticate } = require("../middleware/auth");

const VALID_STATUSES = ["todo", "doing", "done"];

function serializeTask(task) {
  if (!task) return null;
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    owner: task.owner_id,
    created_at: task.created_at,
    updated_at: task.updated_at,
  };
}

function taskRoutes(db) {
  const router = Router();

  router.use(authenticate);

  router.get("/", (req, res) => {
    try {
      const { status, q } = req.query;
      let sql = "SELECT * FROM tasks WHERE owner_id = ?";
      const params = [req.user.id];

      if (status) {
        if (!VALID_STATUSES.includes(status)) {
          return res.status(400).json({
            error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`,
          });
        }
        sql += " AND status = ?";
        params.push(status);
      }

      if (q) {
        sql += " AND (title LIKE ? OR description LIKE ?)";
        const keyword = `%${q}%`;
        params.push(keyword, keyword);
      }

      sql += " ORDER BY created_at DESC";

      const tasks = db.all(sql, params).map(serializeTask);
      res.json(tasks);
    } catch (err) {
      console.error("List tasks error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.post("/", (req, res) => {
    try {
      const { title, description = "", status = "todo" } = req.body;

      if (!title || !title.trim()) {
        return res.status(400).json({ error: "Title is required" });
      }

      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`,
        });
      }

      const result = db.run(
        "INSERT INTO tasks (title, description, status, owner_id) VALUES (?, ?, ?, ?)",
        [title.trim(), description, status, req.user.id]
      );

      const task = db.get("SELECT * FROM tasks WHERE id = ?", [
        result.lastInsertRowid,
      ]);
      if (!task) {
        return res.status(500).json({
          error: "Task was created but could not be loaded",
        });
      }
      res.status(201).json(serializeTask(task));
    } catch (err) {
      console.error("Create task error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.put("/:id", (req, res) => {
    try {
      const task = db.get("SELECT * FROM tasks WHERE id = ?", [
        Number(req.params.id),
      ]);

      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      if (task.owner_id !== req.user.id) {
        return res
          .status(403)
          .json({ error: "You can only modify your own tasks" });
      }

      const title = req.body.title ?? task.title;
      const description = req.body.description ?? task.description;
      const status = req.body.status ?? task.status;

      if (!title || !String(title).trim()) {
        return res.status(400).json({ error: "Title is required" });
      }

      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`,
        });
      }

      db.run(
        "UPDATE tasks SET title = ?, description = ?, status = ?, updated_at = datetime('now') WHERE id = ?",
        [String(title).trim(), description, status, Number(req.params.id)]
      );

      const updated = db.get("SELECT * FROM tasks WHERE id = ?", [
        Number(req.params.id),
      ]);
      res.json(serializeTask(updated));
    } catch (err) {
      console.error("Update task error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  router.delete("/:id", (req, res) => {
    try {
      const task = db.get("SELECT * FROM tasks WHERE id = ?", [
        Number(req.params.id),
      ]);

      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      if (task.owner_id !== req.user.id) {
        return res
          .status(403)
          .json({ error: "You can only delete your own tasks" });
      }

      db.run("DELETE FROM tasks WHERE id = ?", [Number(req.params.id)]);
      res.status(204).send();
    } catch (err) {
      console.error("Delete task error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  return router;
}

module.exports = taskRoutes;
