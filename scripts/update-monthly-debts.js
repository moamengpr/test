const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'building.db'));

function updateMonthlyDebts() {
    try {
        // إضافة التحصيلات الجديدة للشهر الحالي
        db.exec(`
            INSERT OR IGNORE INTO monthly_collections 
            (month, year, apartment_id, amount_due, status, notes)
            SELECT 
                strftime('%m', 'now') as month,
                strftime('%Y', 'now') as year,
                id as apartment_id,
                monthly_fee as amount_due,
                'pending' as status,
                'تم إضافة المستحقات الشهرية تلقائياً' as notes
            FROM apartments
        `);

        // تحديث المديونيات للتحصيلات السابقة التي لم يتم دفعها بالكامل
        db.exec(`
            UPDATE apartments
            SET total_debt = total_debt + (
                SELECT COALESCE(SUM(amount_due - amount_paid), 0)
                FROM monthly_collections
                WHERE apartment_id = apartments.id
                AND (status = 'pending' OR status = 'partial')
                AND (
                    -- التحصيلات من الشهر السابق
                    (year = strftime('%Y', date('now', '-1 month')) AND month = strftime('%m', date('now', '-1 month')))
                )
            )
        `);

        // تحديث حالة التحصيلات القديمة إلى 'late' إذا لم يتم الدفع
        db.exec(`
            UPDATE monthly_collections
            SET status = 'late'
            WHERE status = 'pending'
            AND (
                year < strftime('%Y', 'now')
                OR (
                    year = strftime('%Y', 'now')
                    AND month < strftime('%m', 'now')
                )
            )
        `);

        console.log('✅ تم تحديث المديونيات للشهر الجديد بنجاح');

        // عرض تقرير بالتحديثات
        const stats = db.prepare(`
            SELECT 
                COUNT(*) as total_apartments,
                SUM(CASE WHEN total_debt > 0 THEN 1 ELSE 0 END) as apartments_with_debt,
                SUM(total_debt) as total_debt
            FROM apartments
        `).get();

        console.log('\nإحصائيات المديونيات:');
        console.log(`إجمالي الشقق: ${stats.total_apartments}`);
        console.log(`عدد الشقق المتأخرة: ${stats.apartments_with_debt}`);
        console.log(`إجمالي المديونيات: ${stats.total_debt.toFixed(2)} جنيه`);

        // عرض قائمة بالشقق المتأخرة
        const lateApartments = db.prepare(`
            SELECT 
                a.number,
                a.owner_name,
                a.total_debt,
                COUNT(mc.id) as months_late
            FROM apartments a
            LEFT JOIN monthly_collections mc ON a.id = mc.apartment_id
            WHERE mc.status IN ('pending', 'partial', 'late')
            GROUP BY a.id
            HAVING a.total_debt > 0
            ORDER BY a.total_debt DESC
        `).all();

        if (lateApartments.length > 0) {
            console.log('\nقائمة الشقق المتأخرة:');
            lateApartments.forEach(apt => {
                console.log(`شقة ${apt.number} - ${apt.owner_name}:`);
                console.log(`  المديونية: ${apt.total_debt.toFixed(2)} جنيه`);
                console.log(`  عدد الشهور المتأخرة: ${apt.months_late}`);
            });
        }

    } catch (error) {
        console.error('❌ حدث خطأ:', error.message);
    }
}

// تشغيل التحديث
updateMonthlyDebts();