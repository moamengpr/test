const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'building.db'));

// عرض بيانات الشقق
const apartments = db.prepare('SELECT * FROM apartments').all();
console.log('\nبيانات الشقق:');
console.log('===========');
apartments.forEach(apt => {
    console.log(`
رقم الشقة: ${apt.number}
اسم المالك: ${apt.owner_name}
الرسوم الشهرية: ${apt.monthly_fee} جنيه
المديونية: ${apt.total_debt} جنيه
--------------------`);
});