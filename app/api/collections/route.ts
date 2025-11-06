import { NextResponse } from 'next/server';
import { db } from '@/lib/db/database';

export async function GET(request) {
    try {
        const collections = db.prepare(`
            SELECT 
                mc.*,
                a.number as apartment_number,
                a.owner_name
            FROM monthly_collections mc
            JOIN apartments a ON mc.apartment_id = a.id
            ORDER BY mc.year DESC, mc.month DESC, apartment_number ASC
        `).all();

        return NextResponse.json(collections);
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request) {
    try {
        const data = await request.json();
        const { apartment_id, amount_paid, month, year, notes } = data;

        // التحقق من وجود التحصيل
        const collection = db.prepare(`
            SELECT * FROM monthly_collections 
            WHERE apartment_id = ? AND month = ? AND year = ?
        `).get(apartment_id, month, year);

        if (!collection) {
            return NextResponse.json({ error: 'لم يتم العثور على التحصيل' }, { status: 404 });
        }

        // تحديث التحصيل
        db.prepare(`
            UPDATE monthly_collections 
            SET 
                amount_paid = ?,
                payment_date = DATE('now'),
                status = CASE 
                    WHEN ? >= amount_due THEN 'paid'
                    WHEN ? > 0 THEN 'partial'
                    ELSE 'pending'
                END,
                notes = ?
            WHERE id = ?
        `).run(amount_paid, amount_paid, amount_paid, notes, collection.id);

        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}