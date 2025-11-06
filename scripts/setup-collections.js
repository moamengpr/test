const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'building.db'));

try {
    // إنشاء جدول التحصيل الشهري
    db.exec(`
        CREATE TABLE IF NOT EXISTS monthly_collections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            month INTEGER NOT NULL,
            year INTEGER NOT NULL,
            apartment_id INTEGER NOT NULL,
            amount_due REAL NOT NULL,
            amount_paid REAL DEFAULT 0,
            payment_date DATE,
            status TEXT CHECK(status IN ('pending', 'partial', 'paid', 'late')) DEFAULT 'pending',
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (apartment_id) REFERENCES apartments(id) ON DELETE CASCADE,
            UNIQUE(month, year, apartment_id)
        )
    `);

    // إنشاء trigger لتحديث المديونية تلقائياً
    db.exec(`
        CREATE TRIGGER IF NOT EXISTS update_debt_after_collection
        AFTER INSERT ON monthly_collections
        BEGIN
            UPDATE apartments 
            SET total_debt = total_debt + (NEW.amount_due - NEW.amount_paid)
            WHERE id = NEW.apartment_id;
        END;
    `);

    // إنشاء trigger لتحديث المديونية عند تحديث الدفع
    db.exec(`
        CREATE TRIGGER IF NOT EXISTS update_debt_after_payment
        AFTER UPDATE OF amount_paid ON monthly_collections
        BEGIN
            UPDATE apartments 
            SET total_debt = total_debt - (NEW.amount_paid - OLD.amount_paid)
            WHERE id = NEW.apartment_id;
        END;
    `);

    console.log('✅ تم إنشاء جداول وقواعد التحصيل الشهري بنجاح');
} catch (error) {
    console.error('❌ حدث خطأ:', error.message);
}