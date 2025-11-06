ما عملت خصم اضافconst XLSX = require('xlsx');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const db = new Database(path.join(__dirname, '..', 'building.db'));

function exportCollectionsForMonth(year, month) {
  try {
    const rows = db.prepare(`
      SELECT mc.id, mc.month, mc.year, mc.apartment_id, mc.amount_due, mc.amount_paid, mc.status, mc.notes,
             a.number as apartment_number, a.owner_name
      FROM monthly_collections mc
      LEFT JOIN apartments a ON mc.apartment_id = a.id
      WHERE mc.year = ? AND mc.month = ?
      ORDER BY a.number ASC
    `).all(String(year), String(month).padStart(2, '0'));

    const exportDir = path.join(__dirname, '..', 'exports');
    if (!fs.existsSync(exportDir)) fs.mkdirSync(exportDir, { recursive: true });

    const fileName = `collections-${year}-${String(month).padStart(2, '0')}.xlsx`;
    const filePath = path.join(exportDir, fileName);

    // Transform rows to friendly column names
    const data = rows.map(r => ({
      ID: r.id,
      Month: r.month,
      Year: r.year,
      ApartmentNumber: r.apartment_number,
      OwnerName: r.owner_name,
      AmountDue: r.amount_due,
      AmountPaid: r.amount_paid,
      Status: r.status,
      Notes: r.notes || ''
    }));

    const wb = XLSX.utils.book_new();

    // Build headers in desired friendly order, then reverse them so they appear
    // from the right in Excel even when RTL hints are ignored.
    const headers = [
      'ID', 'Month', 'Year', 'ApartmentNumber', 'OwnerName',
      'AmountDue', 'AmountPaid', 'Status', 'Notes'
    ];

    // Create an array-of-arrays: header row (reversed) + data rows (reversed)
  const reversedHeaders = headers.slice().reverse();
  const dataRows = data.map(r => headers.map(h => r[h]));
  const reversedRows = dataRows.map(row => row.slice().reverse());
  const aoa = [reversedHeaders, ...reversedRows];

    // Convert to worksheet
    const ws = XLSX.utils.aoa_to_sheet(aoa);

    // Mark the workbook view as right-to-left (hint) — keep this in case the client honors it
    wb.Workbook = wb.Workbook || {};
    wb.Workbook.Views = wb.Workbook.Views || [];
    wb.Workbook.Views[0] = wb.Workbook.Views[0] || {};
    wb.Workbook.Views[0].RTL = true;

    // Also set a sheet-level view hint for RTL — some Excel versions respect this on the sheet
    ws['!sheetViews'] = [{ rightToLeft: true }];

    XLSX.utils.book_append_sheet(wb, ws, 'collections');
    XLSX.writeFile(wb, filePath);

    console.log(`✅ تم تصدير ${data.length} سجل إلى ${filePath}`);
  } catch (error) {
    console.error('❌ فشل التصدير:', error.message || error);
    process.exitCode = 1;
  }
}

function run() {
  // Allow passing year/month via args: node export-collections-excel.js 2025 11
  const args = process.argv.slice(2);
  const now = new Date();
  const year = args[0] || now.getFullYear();
  const month = args[1] || (now.getMonth() + 1);

  exportCollectionsForMonth(year, month);
}

run();
