import { NextRequest, NextResponse } from 'next/server';
import { paymentModel, expenseModel, apartmentModel } from '@/lib/db/database';
import { validateRequest } from '@/lib/auth/jwt';
import { generateMonthlyReport } from '@/lib/pdf/generator';

const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

export async function GET(request: NextRequest) {
  try {
    const user = await validateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString());
    const monthIndex = parseInt(searchParams.get('month') || (new Date().getMonth() + 1).toString());
    const format = searchParams.get('format') || 'json';

    const monthName = MONTHS[monthIndex - 1];
    
    // جلب البيانات
    const payments = paymentModel.getByMonth(year, monthName) as any[];
    const expenses = expenseModel.getByMonth(year, monthIndex) as any[];
    const apartments = apartmentModel.getAll() as any[];

    const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netBalance = totalPayments - totalExpenses;

    const reportData = {
      month: monthName,
      year,
      apartments,
      payments,
      expenses,
      totalPayments,
      totalExpenses,
      netBalance
    };

    if (format === 'pdf') {
      const pdfBuffer = await generateMonthlyReport(reportData);
      
      return new NextResponse(pdfBuffer as any, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="report-${year}-${monthIndex}.pdf"`
        }
      });
    }

    return NextResponse.json(reportData);
  } catch (error) {
    console.error('Generate report error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إنشاء التقرير' },
      { status: 500 }
    );
  }
}
