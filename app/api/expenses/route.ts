import { NextRequest, NextResponse } from 'next/server';
import { expenseModel } from '@/lib/db/database';
import { validateRequest } from '@/lib/auth/jwt';

export async function GET(request: NextRequest) {
  try {
    const user = await validateRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const year = searchParams.get('year');
    const month = searchParams.get('month');

    let expenses;
    if (year && month) {
      expenses = expenseModel.getByMonth(parseInt(year), parseInt(month));
    } else {
      expenses = expenseModel.getAll();
    }

    return NextResponse.json(expenses);
  } catch (error) {
    console.error('Get expenses error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب المصروفات' },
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
    
    if (!data.title || !data.amount || !data.expense_date || !data.category) {
      return NextResponse.json(
        { error: 'جميع الحقول مطلوبة' },
        { status: 400 }
      );
    }

    const result = expenseModel.create({
      title: data.title,
      description: data.description || null,
      amount: data.amount,
      expense_date: data.expense_date,
      category: data.category
    });

    return NextResponse.json({ 
      success: true,
      id: result.lastInsertRowid
    }, { status: 201 });
  } catch (error) {
    console.error('Create expense error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إضافة المصروف' },
      { status: 500 }
    );
  }
}
