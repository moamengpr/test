import { NextResponse } from 'next/server';
import { db } from '@/lib/db/database';

export async function GET() {
  try {
    // Simple DB check — runs a trivial query to ensure DB is accessible
    db.prepare('SELECT 1').get();

    return NextResponse.json({ status: 'ok' });
  } catch (error: any) {
    return NextResponse.json({ status: 'error', message: error?.message || String(error) }, { status: 500 });
  }
}
