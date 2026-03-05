const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT    NOT NULL UNIQUE,
    name          TEXT    NOT NULL,
    password_hash TEXT    NOT NULL,
    created_at    TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    description TEXT    DEFAULT '',
    status      TEXT    NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','doing','done')),
    owner_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TEXT    DEFAULT (datetime('now')),
    updated_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_owner  ON tasks(owner_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
`;

class Database {
  constructor(sqlDb, filePath) {
    this._db = sqlDb;
    this._filePath = filePath;
    this._db.run("PRAGMA foreign_keys = ON");
    this._db.run(SCHEMA);
  }

  run(sql, params = []) {
    this._db.run(sql, params);
    const lastInsertRowid = this._db.exec("SELECT last_insert_rowid() AS id")[0]
      ?.values[0][0];
    const changes = this._db.getRowsModified();
    this._save();
    return {
      lastInsertRowid,
      changes,
    };
  }

  get(sql, params = []) {
    const stmt = this._db.prepare(sql);
    stmt.bind(params);
    let row = null;
    if (stmt.step()) {
      row = stmt.getAsObject();
    }
    stmt.free();
    return row;
  }

  all(sql, params = []) {
    const stmt = this._db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  close() {
    this._db.close();
  }

  _save() {
    if (!this._filePath) return;
    const data = this._db.export();
    const dir = path.dirname(this._filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(this._filePath, Buffer.from(data));
  }
}

async function createDatabase(filePath) {
  const SQL = await initSqlJs();
  let sqlDb;
  if (filePath && fs.existsSync(filePath)) {
    const fileBuffer = fs.readFileSync(filePath);
    sqlDb = new SQL.Database(fileBuffer);
  } else {
    sqlDb = new SQL.Database();
  }
  return new Database(sqlDb, filePath);
}

async function createInMemoryDatabase() {
  const SQL = await initSqlJs();
  return new Database(new SQL.Database(), null);
}

module.exports = { createDatabase, createInMemoryDatabase };
