import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'shop_floor.db');

// Connect to SQLite Database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to the SQLite database at:', dbPath);
  }
});

// Helper functions to wrap sqlite3 queries in Promises
export const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

export const queryOne = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

export const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

// Initialize schema
export const initDB = async () => {
  // Enable foreign keys
  await run('PRAGMA foreign_keys = ON');

  // Users Table
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Admin', 'Supervisor', 'Management')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Departments Table
  await run(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL
    )
  `);

  // Work Centers Table
  await run(`
    CREATE TABLE IF NOT EXISTS work_centers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department_id TEXT NOT NULL,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
    )
  `);

  // Labour Categories Table
  await run(`
    CREATE TABLE IF NOT EXISTS labour_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      hourly_rate REAL NOT NULL
    )
  `);

  // Employees Table
  await run(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department_id TEXT NOT NULL,
      labour_category_id TEXT NOT NULL,
      skill_level TEXT NOT NULL CHECK(skill_level IN ('Beginner', 'Intermediate', 'Expert')),
      status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Inactive')),
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
      FOREIGN KEY (labour_category_id) REFERENCES labour_categories(id) ON DELETE RESTRICT
    )
  `);

  // Sales Orders Table
  await run(`
    CREATE TABLE IF NOT EXISTS sales_orders (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      project_description TEXT,
      planned_manhours REAL NOT NULL,
      planned_labour_cost REAL NOT NULL,
      start_date TEXT NOT NULL,
      target_completion_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Not Started' CHECK(status IN ('Not Started', 'In Progress', 'On Hold', 'Completed'))
    )
  `);

  // Transactions Table
  await run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY, -- Can be UUID (for mobile offline capability) or Autoincrement
      sales_order_id TEXT NOT NULL,
      labour_category_id TEXT NOT NULL,
      personnel_count INTEGER NOT NULL,
      start_time TEXT NOT NULL,
      stop_time TEXT,
      duration_hours REAL,
      manhours REAL,
      labour_cost REAL,
      department_id TEXT,
      work_center_id TEXT,
      activity_description TEXT,
      remarks TEXT,
      supervisor_id INTEGER NOT NULL,
      is_synced INTEGER DEFAULT 1, -- 1 = true, 0 = false
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sales_order_id) REFERENCES sales_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (labour_category_id) REFERENCES labour_categories(id) ON DELETE RESTRICT,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
      FOREIGN KEY (work_center_id) REFERENCES work_centers(id) ON DELETE SET NULL,
      FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE RESTRICT
    )
  `);

  // Audit Logs Table
  await run(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  console.log('Database tables verified/created successfully.');
};

export default db;
