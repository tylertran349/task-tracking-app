import { useState, useEffect } from "react";

const STATUS_OPTIONS = ["todo", "doing", "done"];
const STATUS_LABELS = { todo: "To Do", doing: "Doing", done: "Done" };

export default function TaskItem({ task, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: task.title,
    description: task.description,
    status: task.status,
  });

  useEffect(() => {
    if (!editing) {
      setForm({
        title: task.title,
        description: task.description,
        status: task.status,
      });
    }
  }, [task, editing]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setError("");
    setLoading(true);
    try {
      await onUpdate(task.id, form);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setError("");
    setLoading(true);
    try {
      await onDelete(task.id);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setForm({ title: task.title, description: task.description, status: task.status });
    setEditing(false);
    setError("");
  };

  if (editing) {
    return (
      <li className="task-item editing">
        <input
          type="text"
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        />
        <input
          type="text"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Description"
        />
        <select
          value={form.status}
          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        {error && <p className="error-msg">{error}</p>}
        <div className="task-actions">
          <button onClick={handleSave} className="btn-primary" disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </button>
          <button onClick={handleCancel} className="btn-secondary">
            Cancel
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className={`task-item status-${task.status}`}>
      <div className="task-content">
        <div className="task-header">
          <h3>{task.title}</h3>
          <span className={`badge badge-${task.status}`}>
            {STATUS_LABELS[task.status]}
          </span>
        </div>
        {task.description && <p className="task-desc">{task.description}</p>}
      </div>
      {error && <p className="error-msg">{error}</p>}
      <div className="task-actions">
        <button onClick={() => setEditing(true)} className="btn-secondary">
          Edit
        </button>
        <button onClick={handleDelete} className="btn-danger" disabled={loading}>
          {loading ? "..." : "Delete"}
        </button>
      </div>
    </li>
  );
}
