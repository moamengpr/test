import { NextResponse } from 'next/server';
import { generateGuardReport } from '@/lib/pdf/guardGenerator';
import * as XLSX from 'xlsx';
import { db } from '@/lib/db/database';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const yearParam = url.searchParams.get('year');
    const monthParam = url.searchParams.get('month');

    const now = new Date();
    const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();
    const month = monthParam ? parseInt(monthParam, 10) : (now.getMonth() + 1);

    const format = url.searchParams.get('format') || 'pdf';

    if (format === 'xlsx' || format === 'excel') {
      // produce an Excel file using current apartments data and monthly_collections
      const rows = db.prepare(`
        SELECT a.number as apartment_number, a.owner_name, a.monthly_fee, a.total_debt,
               COALESCE(mc.amount_paid, 0) as amount_paid, mc.status, mc.notes
        FROM apartments a
        LEFT JOIN monthly_collections mc ON mc.apartment_id = a.id AND mc.year = ? AND mc.month = ?
        WHERE CAST(a.number AS INTEGER) BETWEEN 1 AND 60
        ORDER BY CAST(a.number AS INTEGER) ASC
      `).all(String(year), String(month).padStart(2, '0')) as any[];

      const data = rows.map(r => ({
        ApartmentNumber: r.apartment_number,
        OwnerName: r.owner_name,
        MonthlyFee: Number(r.monthly_fee || 0).toFixed(2),
        AmountPaid: Number(r.amount_paid || 0).toFixed(2),
        DueThisMonth: (Math.max(0, Number(r.monthly_fee || 0) - Number(r.amount_paid || 0))).toFixed(2),
        TotalDebt: Number(r.total_debt || 0).toFixed(2),
        Status: r.status || '',
        Notes: r.notes || ''
      }));

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'guard');
      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      return new NextResponse(buf, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="guard-statement-${year}-${String(month).padStart(2,'0')}.xlsx"`
        }
      });
    }

    // default: PDF
    const pdfBuffer = await generateGuardReport(year, month);
    return new NextResponse(pdfBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="guard-statement-${year}-${String(month).padStart(2,'0')}.pdf"`
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
