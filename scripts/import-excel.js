const XLSX = require('xlsx');
const Database = require('better-sqlite3');
const path = require('path');

// تهيئة قاعدة البيانات
const db = new Database(path.join(__dirname, '..', 'building.db'));

// قراءة ملف الإكسل
function readExcelFile(filePath) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false });
    
    console.log("تحليل البيانات...");
    console.log("عدد الصفوف:", rawData.length);
    
    const residents = [];
    for (let i = 0; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || row.length === 0) continue;
        
        console.log(`صف ${i + 1}:`, row);
        
        // تجاهل الصفوف الفارغة والعناوين
        if (row[0] && !isNaN(row[0])) {
            const aptNumber = row[0].toString();
            console.log(`وجدت شقة رقم: ${aptNumber}`);
            
            // تنظيف القيم من الفواصل والرموز
            const cleanNumber = (str) => str ? parseFloat(str.replace(/,/g, '')) : 0;
            
            residents.push({
                "رقم الشقة": row[0].toString(),
                "اسم المالك": row[1] || "",
                "الهاتف": "",  // نترك الهاتف فارغ لأنه غير موجود في الملف
                "البريد الإلكتروني": "",
                "الرسوم الشهرية": 200,
                "المديونية": cleanNumber(row[2]) || 0,  // المستحق
                "ملاحظات": `مدفوع: ${row[3] || '0'} - التاريخ: ${row[5] || ''}`
            });
        }
    }
    
    console.log(`تم العثور على ${residents.length} شقة`);
    return residents;
}

// إدخال بيانات الشقق
function importApartments(data) {
    const stmt = db.prepare(`
        INSERT OR REPLACE INTO apartments (number, owner_name, phone, email, monthly_fee, total_debt, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const results = {
        success: 0,
        errors: []
    };

    data.forEach((row) => {
        try {
            stmt.run(
                row['رقم الشقة'] || row['رقم_الشقة'] || '',
                row['اسم المالك'] || row['اسم_المالك'] || '',
                row['الهاتف'] || row['رقم_الهاتف'] || '',
                row['البريد الإلكتروني'] || row['البريد_الإلكتروني'] || '',
                parseFloat(row['الرسوم الشهرية'] || row['الرسوم_الشهرية'] || 0),
                parseFloat(row['المديونية'] || row['المديونية_الحالية'] || 0),
                row['ملاحظات'] || ''
            );
            results.success++;
        } catch (error) {
            results.errors.push({ row, error: error.message });
        }
    });

    return results;
}

// التنفيذ الرئيسي
try {
    const excelPath = path.join(__dirname, '..', '2025.xlsx');
    console.log('جاري قراءة ملف الإكسل...');
    const data = readExcelFile(excelPath);
    
    console.log(`تم العثور على ${data.length} سجل`);
    console.log('البيانات التي سيتم إدخالها:');
    data.forEach((row, index) => {
        console.log(`\n[${index + 1}] بيانات الشقة:`);
        console.log(row);
    });
    console.log('\nجاري إدخال البيانات...');
    
    const results = importApartments(data);
    
    console.log('\nتم الانتهاء من الاستيراد:');
    console.log(`✓ تم إدخال ${results.success} سجل بنجاح`);
    
    if (results.errors.length > 0) {
        console.log(`⚠ فشل إدخال ${results.errors.length} سجل:`);
        results.errors.forEach((error, index) => {
            console.log(`\n${index + 1}. خطأ في السجل:`, error.row);
            console.log('   السبب:', error.error);
        });
    }
} catch (error) {
    console.error('حدث خطأ:', error.message);
}