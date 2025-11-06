import { NextRequest, NextResponse } from 'next/server';
import { paymentModel, apartmentModel } from '@/lib/db/database';
import { validateRequest } from '@/lib/auth/jwt';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
    }

    const paymentId = parseInt(params.id);
    
    // الحصول على معلومات الدفعة قبل الحذف
    const payment = (paymentModel.getAll() as any[]).find((p: any) => p.id === paymentId);
    
    if (payment) {
      // حذف الدفعة
      paymentModel.delete(paymentId);
      
      // إعادة المبلغ إلى المديونية
      apartmentModel.updateDebt(payment.apartment_id, payment.amount);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete payment error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حذف الدفعة' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
    }

    const paymentId = parseInt(params.id);
    const body = await request.json();

    const existing = (paymentModel.getAll() as any[]).find((p: any) => p.id === paymentId);
    if (!existing) {
      return NextResponse.json({ error: 'الدفعة غير موجودة' }, { status: 404 });
    }

    // update payment row
    paymentModel.update(paymentId, body);

    // adjust debts
    const newAmount = parseFloat(body.amount) || 0;
    const newApartmentId = parseInt(body.apartment_id);
    const oldAmount = parseFloat(existing.amount) || 0;
    const oldApartmentId = existing.apartment_id;

    if (oldApartmentId === newApartmentId) {
      // same apartment: adjust by the difference
      const delta = newAmount - oldAmount; // positive means more payment -> reduce debt
      // to reduce total_debt, we add negative delta
      apartmentModel.updateDebt(newApartmentId, -delta);
    } else {
      // different apartments: revert old payment effect, apply new payment effect
      // revert old: increase debt by oldAmount
      apartmentModel.updateDebt(oldApartmentId, oldAmount);
      // apply new: reduce debt by newAmount
      apartmentModel.updateDebt(newApartmentId, -newAmount);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update payment error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث الدفعة' }, { status: 500 });
  }
}
