const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

// If running on Render, use the persistent disk mount path by default
let DB_DIR = process.env.DB_DIR;
if (!DB_DIR) {
  DB_DIR = process.env.RENDER ? '/opt/render/project/src/data' : path.join(__dirname, '..');
}
const DB_PATH = path.join(DB_DIR, 'database.db');

// Ensure directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let db = null;
let SQL = null;

async function getDatabase() {
  if (db) return db;

  SQL = await initSqlJs();

  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  initializeSchema();
  return db;
}

function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

function initializeSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      due_date TEXT,
      priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high')),
      category TEXT DEFAULT 'geral',
      is_completed INTEGER DEFAULT 0,
      notify_email INTEGER DEFAULT 1,
      notify_push INTEGER DEFAULT 1,
      notify_before_minutes INTEGER DEFAULT 30,
      notified INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      endpoint TEXT NOT NULL UNIQUE,
      keys_p256dh TEXT NOT NULL,
      keys_auth TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT DEFAULT '#6c5ce7',
      icon TEXT DEFAULT '📋'
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sushi_counters (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      count INTEGER DEFAULT 0
    )
  `);

  // Insert default categories if empty
  const result = db.exec('SELECT COUNT(*) as count FROM categories');
  const count = result.length > 0 ? result[0].values[0][0] : 0;

  if (count === 0) {
    const defaultCategories = [
      ['Geral', '#6c5ce7', '📋'],
      ['Trabalho', '#0984e3', '💼'],
      ['Pessoal', '#00b894', '🏠'],
      ['Saúde', '#e17055', '❤️'],
      ['Estudos', '#fdcb6e', '📚'],
      ['Compras', '#e84393', '🛒'],
    ];

    const stmt = db.prepare('INSERT INTO categories (name, color, icon) VALUES (?, ?, ?)');
    for (const cat of defaultCategories) {
      stmt.run(cat);
    }
    stmt.free();
  }

  // Insert default sushi counters if empty
  const sushiCountResult = db.exec('SELECT COUNT(*) as count FROM sushi_counters');
  const sushiCount = sushiCountResult.length > 0 ? sushiCountResult[0].values[0][0] : 0;

  if (sushiCount === 0) {
    db.run("INSERT INTO sushi_counters (id, name, count) VALUES (1, 'Ari Hassan', 0)");
    db.run("INSERT INTO sushi_counters (id, name, count) VALUES (2, 'Maria Clara', 0)");
  }

  saveDatabase();
}

function closeDatabase() {
  if (db) {
    saveDatabase();
    db.close();
    db = null;
  }
}

// Helper: run query and return rows as objects
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

// Helper: run query and return first row as object
function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

// Helper: run insert/update/delete and return changes info
function runSql(sql, params = []) {
  db.run(sql, params);
  const lastId = db.exec('SELECT last_insert_rowid()');
  const changes = db.exec('SELECT changes()');
  saveDatabase();
  return {
    lastInsertRowid: lastId.length > 0 ? lastId[0].values[0][0] : 0,
    changes: changes.length > 0 ? changes[0].values[0][0] : 0,
  };
}

module.exports = { getDatabase, closeDatabase, queryAll, queryOne, runSql, saveDatabase };
