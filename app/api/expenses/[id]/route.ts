import { NextRequest, NextResponse } from 'next/server';
import { expenseModel } from '@/lib/db/database';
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

    expenseModel.delete(parseInt(params.id));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete expense error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حذف المصروف' },
      { status: 500 }
    );
  }
}
