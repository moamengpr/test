const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'building.db'));

try {
    // حذف جميع الشقق
    db.prepare('DELETE FROM apartments').run();
    console.log('تم حذف جميع الشقق بنجاح');

    // إعادة ضبط التسلسل
    db.prepare('DELETE FROM sqlite_sequence WHERE name = ?').run('apartments');
    console.log('تم إعادة ضبط التسلسل');
} catch (error) {
    console.error('حدث خطأ:', error.message);
}