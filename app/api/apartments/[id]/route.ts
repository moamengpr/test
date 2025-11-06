import { NextRequest, NextResponse } from 'next/server';
import { apartmentModel } from '@/lib/db/database';
import { validateRequest } from '@/lib/auth/jwt';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const apartment = apartmentModel.getById(parseInt(params.id));
    if (!apartment) {
      return NextResponse.json({ error: 'الشقة غير موجودة' }, { status: 404 });
    }

    return NextResponse.json(apartment);
  } catch (error) {
    console.error('Get apartment error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب الشقة' },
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

    const data = await request.json();
    const apartmentId = parseInt(params.id);

    apartmentModel.update(apartmentId, {
      number: data.number,
      owner_name: data.owner_name,
      phone: data.phone || null,
      email: data.email || null,
      monthly_fee: data.monthly_fee || 0,
      total_debt: data.total_debt || 0,
      notes: data.notes || null
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update apartment error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تحديث الشقة' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await validateRequest(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });
    }

    apartmentModel.delete(parseInt(params.id));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete apartment error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حذف الشقة' },
      { status: 500 }
    );
  }
}
