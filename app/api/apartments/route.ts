import { NextRequest, NextResponse } from 'next/server';
import { apartmentModel } from '@/lib/db/database';
import { validateRequest } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
  try {
    const user = await validateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const apartments = apartmentModel.getAll();
    return NextResponse.json(apartments);
  } catch (error) {
    console.error('Get apartments error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب الشقق' },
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
    
    if (!data.number || !data.owner_name) {
      return NextResponse.json(
        { error: 'رقم الشقة واسم المالك مطلوبان' },
        { status: 400 }
      );
    }

    const result = apartmentModel.create({
      number: data.number,
      owner_name: data.owner_name,
      phone: data.phone || null,
      email: data.email || null,
      monthly_fee: data.monthly_fee || 0,
      total_debt: data.total_debt || 0,
      notes: data.notes || null
    });

    return NextResponse.json({ 
      success: true,
      id: result.lastInsertRowid
    }, { status: 201 });
  } catch (error: any) {
    console.error('Create apartment error:', error);
    if (error.message?.includes('UNIQUE constraint failed')) {
      return NextResponse.json(
        { error: 'رقم الشقة موجود مسبقاً' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إضافة الشقة' },
      { status: 500 }
    );
  }
}
