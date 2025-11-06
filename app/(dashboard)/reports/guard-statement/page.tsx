"use client";

import React from 'react';

export default function GuardStatementPage() {
  const now = new Date();
  const [year, setYear] = React.useState<number>(now.getFullYear());
  const [month, setMonth] = React.useState<number>(now.getMonth() + 1);

  const monthNames = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

  const downloadUrl = `/api/reports/guard?year=${year}&month=${month}&format=pdf`;
  const downloadExcelUrl = `/api/reports/guard?year=${year}&month=${month}&format=xlsx`;

  async function printReport() {
    try {
      const res = await fetch(`/api/reports/guard?year=${year}&month=${month}`);
      if (!res.ok) throw new Error('فشل تحميل التقرير');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      // Open a new window with the PDF and trigger print
      const w = window.open('about:blank');
      if (!w) {
        // fallback: open blob URL in new tab
        window.open(url, '_blank');
        return;
      }
      w.document.write(`\n        <html><head><title>كشف الحارس</title></head><body style="margin:0">
        <iframe src="${url}" style="border:none; width:100%; height:100vh;" onload="this.contentWindow.print()"></iframe>
        </body></html>`);
      // release object URL after some time
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      alert('حدث خطأ أثناء تحميل التقرير');
      console.error(err);
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ color: '#1e40af' }}>كشف الحارس الشهري</h1>
      <p>يمكنك تحميل أو طباعة كشف التحصيل الموجّه للحارس للشهر الحالي ({month}/{year}).</p>

      <div style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>الشهر</span>
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} style={{ padding: 8, borderRadius: 6 }}>
            {monthNames.map((m, idx) => (
              <option key={m} value={idx+1}>{m}</option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>السنة</span>
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ width: 100, padding: 8, borderRadius: 6 }} />
        </label>

        <a href={downloadUrl} target="_blank" rel="noreferrer" style={{
          display: 'inline-block',
          padding: '10px 16px',
          background: '#2563eb',
          color: 'white',
          borderRadius: 6,
          textDecoration: 'none'
        }}>تحميل كشف الحارس (PDF)</a>

        <a href={downloadExcelUrl} target="_blank" rel="noreferrer" style={{
          display: 'inline-block',
          padding: '10px 16px',
          background: '#0ea5e9',
          color: 'white',
          borderRadius: 6,
          textDecoration: 'none'
        }}>تحميل كشف الحارس (Excel)</a>

        <button onClick={printReport} style={{
          padding: '10px 16px',
          background: '#10b981',
          color: 'white',
          borderRadius: 6,
          border: 'none',
          cursor: 'pointer'
        }}>طباعة مباشر</button>

        <button onClick={() => window.open(downloadUrl, '_blank')} style={{
          padding: '10px 12px',
          background: '#f97316',
          color: 'white',
          borderRadius: 6,
          border: 'none',
          cursor: 'pointer'
        }}>معاينة</button>
      </div>

      <div style={{ marginTop: 12 }}>
        <small>ملاحظة: سيتم تحميل ملف PDF يحتوي على قائمة الشقق المتأخرة أو الجزئية في الشهر المحدد.</small>
      </div>
    </div>
  );
}
