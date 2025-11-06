const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'building.db'));

function createMonthlyCollections(month, year) {
    const insertCollection = db.prepare(`
        INSERT OR IGNORE INTO monthly_collections 
        (month, year, apartment_id, amount_due, status)
        SELECT ?, ?, id, monthly_fee, 'pending'
        FROM apartments
    `);

    try {
        const result = insertCollection.run(month, year);
        console.log(`✅ تم إنشاء ${result.changes} تحصيل للشهر ${month}/${year}`);
    } catch (error) {
        console.error('❌ حدث خطأ:', error.message);
    }
}

// إنشاء تحصيلات للشهر الحالي
const now = new Date();
const currentMonth = now.getMonth() + 1;
const currentYear = now.getFullYear();

createMonthlyCollections(currentMonth, currentYear);