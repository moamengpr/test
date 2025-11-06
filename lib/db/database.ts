import Database from 'better-sqlite3';
import { join } from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = process.env.DB_PATH || join(process.cwd(), 'building.db');

export const db = new Database(DB_PATH);

// تفعيل foreign keys
db.pragma('foreign_keys = ON');

// إنشاء الجداول
export function initializeDatabase() {
  // جدول المستخدمين
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'viewer')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // جدول الشقق
  db.exec(`
    CREATE TABLE IF NOT EXISTS apartments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      number TEXT UNIQUE NOT NULL,
      owner_name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      monthly_fee REAL NOT NULL DEFAULT 0,
      total_debt REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // جدول المدفوعات
  db.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      apartment_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date DATE NOT NULL,
      payment_month TEXT NOT NULL,
      payment_year INTEGER NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (apartment_id) REFERENCES apartments(id) ON DELETE CASCADE
    )
  `);

  // جدول المصروفات
  db.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      amount REAL NOT NULL,
      expense_date DATE NOT NULL,
      category TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // جدول الجلسات
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token TEXT UNIQUE NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // إضافة مستخدم admin افتراضي
  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('admin', hashedPassword, 'admin');
    console.log('✅ تم إنشاء مستخدم admin افتراضي: admin/admin123');
  }
}

// نماذج البيانات
export const userModel = {
  findByUsername: (username: string) => db.prepare('SELECT * FROM users WHERE username = ?').get(username),
  findById: (id: number) => db.prepare('SELECT id, username, role FROM users WHERE id = ?').get(id),
  create: (username: string, password: string, role: string) => {
    const hashedPassword = bcrypt.hashSync(password, 10);
    return db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hashedPassword, role);
  },
};

export const apartmentModel = {
  // Ensure numeric ordering of apartment numbers (1,2,3,...,60)
  getAll: () => db.prepare('SELECT * FROM apartments ORDER BY CAST(number AS INTEGER) ASC').all(),
  getById: (id: number) => db.prepare('SELECT * FROM apartments WHERE id = ?').get(id),
  create: (data: any) => db.prepare(`
    INSERT INTO apartments (number, owner_name, phone, email, monthly_fee, total_debt, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(data.number, data.owner_name, data.phone, data.email, data.monthly_fee, data.total_debt, data.notes),
  update: (id: number, data: any) => db.prepare(`
    UPDATE apartments 
    SET number = ?, owner_name = ?, phone = ?, email = ?, monthly_fee = ?, total_debt = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(data.number, data.owner_name, data.phone, data.email, data.monthly_fee, data.total_debt, data.notes, id),
  delete: (id: number) => db.prepare('DELETE FROM apartments WHERE id = ?').run(id),
  updateDebt: (id: number, amount: number) => db.prepare('UPDATE apartments SET total_debt = total_debt + ? WHERE id = ?').run(amount, id),
};

export const paymentModel = {
  getAll: () => db.prepare('SELECT p.*, a.number as apartment_number, a.owner_name FROM payments p LEFT JOIN apartments a ON p.apartment_id = a.id ORDER BY p.payment_date DESC').all(),
  getByApartment: (apartmentId: number) => db.prepare('SELECT * FROM payments WHERE apartment_id = ? ORDER BY payment_date DESC').all(apartmentId),
  getByMonth: (year: number, month: string) => db.prepare(`
    SELECT p.*, a.number as apartment_number, a.owner_name 
    FROM payments p 
    LEFT JOIN apartments a ON p.apartment_id = a.id 
    WHERE p.payment_year = ? AND p.payment_month = ?
    ORDER BY p.payment_date DESC
  `).all(year, month),
  create: (data: any) => db.prepare(`
    INSERT INTO payments (apartment_id, amount, payment_date, payment_month, payment_year, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(data.apartment_id, data.amount, data.payment_date, data.payment_month, data.payment_year, data.notes),
  update: (id: number, data: any) => db.prepare(`
    UPDATE payments 
    SET apartment_id = ?, amount = ?, payment_date = ?, payment_month = ?, payment_year = ?, notes = ?
    WHERE id = ?
  `).run(data.apartment_id, data.amount, data.payment_date, data.payment_month, data.payment_year, data.notes, id),
  delete: (id: number) => db.prepare('DELETE FROM payments WHERE id = ?').run(id),
};

export const expenseModel = {
  getAll: () => db.prepare('SELECT * FROM expenses ORDER BY expense_date DESC').all(),
  getByMonth: (year: number, month: number) => db.prepare(`
    SELECT * FROM expenses 
    WHERE strftime('%Y', expense_date) = ? AND strftime('%m', expense_date) = ?
    ORDER BY expense_date DESC
  `).all(year.toString(), month.toString().padStart(2, '0')),
  create: (data: any) => db.prepare(`
    INSERT INTO expenses (title, description, amount, expense_date, category)
    VALUES (?, ?, ?, ?, ?)
  `).run(data.title, data.description, data.amount, data.expense_date, data.category),
  delete: (id: number) => db.prepare('DELETE FROM expenses WHERE id = ?').run(id),
};

export const sessionModel = {
  create: (userId: number, token: string, expiresAt: Date) => db.prepare(`
    INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)
  `).run(userId, token, expiresAt.toISOString()),
  findByToken: (token: string) => db.prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > CURRENT_TIMESTAMP').get(token),
  delete: (token: string) => db.prepare('DELETE FROM sessions WHERE token = ?').run(token),
  cleanup: () => db.prepare('DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP').run(),
};
