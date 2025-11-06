import { NextRequest, NextResponse } from 'next/server';
import { paymentModel, apartmentModel } from '@/lib/db/database';
import { validateRequest } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
  try {
    const user = await validateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const apartmentId = searchParams.get('apartment_id');
    const year = searchParams.get('year');
    const month = searchParams.get('month');

    let payments;
    if (apartmentId) {
      payments = paymentModel.getByApartment(parseInt(apartmentId));
    } else if (year && month) {
      payments = paymentModel.getByMonth(parseInt(year), month);
    } else {
      payments = paymentModel.getAll();
    }

    return NextResponse.json(payments);
  } catch (error) {
    console.error('Get payments error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب المدفوعات' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await validateRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
    }

    const data = await request.json();
    
    // Support creating payment for single apartment (apartment_id)
    // or multiple apartments (apartment_ids: number[])
    if (!data.amount || !data.payment_date || !data.payment_month || !data.payment_year) {
      return NextResponse.json(
        { error: 'جميع الحقول مطلوبة' },
        { status: 400 }
      );
    }

    const createdIds: number[] = [];

    if (Array.isArray(data.apartment_ids) && data.apartment_ids.length > 0) {
      for (const aptId of data.apartment_ids) {
        const result = paymentModel.create({
          apartment_id: aptId,
          amount: data.amount,
          payment_date: data.payment_date,
          payment_month: data.payment_month,
          payment_year: data.payment_year,
          notes: data.notes || null
        });
        // update debt for each apartment
        apartmentModel.updateDebt(aptId, -data.amount);
        if (result && (result as any).lastInsertRowid) createdIds.push((result as any).lastInsertRowid);
      }
    } else if (data.apartment_id) {
      const result = paymentModel.create({
        apartment_id: data.apartment_id,
        amount: data.amount,
        payment_date: data.payment_date,
        payment_month: data.payment_month,
        payment_year: data.payment_year,
        notes: data.notes || null
      });
      apartmentModel.updateDebt(data.apartment_id, -data.amount);
      if (result && (result as any).lastInsertRowid) createdIds.push((result as any).lastInsertRowid);
    } else {
      return NextResponse.json({ error: 'لم يتم تحديد شقة واحدة على الأقل' }, { status: 400 });
    }

    return NextResponse.json({ success: true, ids: createdIds }, { status: 201 });
  } catch (error) {
    console.error('Create payment error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إضافة الدفعة' },
      { status: 500 }
    );
  }
}
