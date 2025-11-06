import { NextRequest, NextResponse } from 'next/server';
import { apartmentModel, paymentModel } from '@/lib/db/database';
import { validateRequest } from '@/lib/auth/jwt';

export async function POST(req: NextRequest) {
  try {
    const user = await validateRequest(req);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
    }

    const body = await req.json();
    const { operation, amount, note, year, month } = body;
    const numericAmount = Number(amount || 0);
    if (!operation || !numericAmount || isNaN(numericAmount)) {
      return NextResponse.json({ error: 'بيانات غير صحيحة' }, { status: 400 });
    }

  const apartments = apartmentModel.getAll() as any[];
    let affected = 0;
    const now = new Date();
    const yy = year || now.getFullYear();
    const mm = month || String(now.getMonth() + 1).padStart(2, '0');

    for (const a of apartments) {
      try {
        if (operation === 'charge') {
          // increase total_debt by amount
          apartmentModel.updateDebt(a.id, numericAmount);
        } else if (operation === 'discount' || operation === 'payment') {
          // record a payment for each apartment and reduce debt
          // create payment row
          paymentModel.create({
            apartment_id: a.id,
            amount: numericAmount,
            payment_date: new Date().toISOString().split('T')[0],
            payment_month: String(mm),
            payment_year: Number(yy),
            notes: note || `Bulk ${operation}`
          });
          // reduce debt
          apartmentModel.updateDebt(a.id, -numericAmount);
        } else {
          // unknown operation
          continue;
        }
        affected++;
      } catch (err) {
        // continue on error for other apartments
        console.error('Bulk adjust error for apartment', a.id, err);
        continue;
      }
    }

    return NextResponse.json({ success: true, affected });
  } catch (error: any) {
    console.error('Bulk adjust error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تنفيذ العملية' }, { status: 500 });
  }
}
