import puppeteer from 'puppeteer';
import { db } from '@/lib/db/database';
// use Gregorian formatting for report dates
import fs from 'fs';
import os from 'os';

export async function generateGuardReport(year: number, month: number): Promise<Buffer> {
  // Include all apartments (1..60) and left-join monthly_collections for the selected month/year
  // This makes the page "full" by listing apartments 1..60 even when there's no collection record.
  const collections = db.prepare(`
    SELECT a.number as apartment_number, a.owner_name,
      a.monthly_fee as monthly_fee,
      a.total_debt as total_debt,
      COALESCE(mc.amount_paid, 0) as amount_paid,
      mc.status, mc.notes
    FROM apartments a
    LEFT JOIN monthly_collections mc ON mc.apartment_id = a.id AND mc.year = ? AND mc.month = ?
    WHERE CAST(a.number AS INTEGER) BETWEEN 1 AND 60
    ORDER BY CAST(a.number AS INTEGER) ASC
  `).all(String(year), String(month).padStart(2, '0'));
  const rows = collections as any[];

  // simple html table for guard (omit phone column; default empty status to 'pending')
  const rowsHtml = rows.map(c => {
    // Prefer current apartment monthly_fee so report reflects the latest subscription
    const fee = Number(c.monthly_fee || 0);
    const paid = Number(c.amount_paid || 0);
    const due = Math.max(0, fee - paid);
    const dueText = due > 0 ? `${due.toFixed(2)} جنيه` : '';
    const statusText = (c.status && c.status !== 'pending') ? c.status : '';
    return `
    <tr>
      <td style="width:6%">${c.apartment_number ?? ''}</td>
      <td style="width:42%">${c.owner_name ?? ''}</td>
      <td style="text-align:right; width:14%">${fee.toFixed(2)} جنيه</td>
      <td style="text-align:right; width:14%">${dueText}</td>
      <td style="text-align:right; width:14%">${Number(c.total_debt || 0).toFixed(2)} جنيه</td>
      <td style="width:10%">${statusText}</td>
    </tr>
  `;
  }).join('');

  const html = `
  <!doctype html>
  <html dir="rtl" lang="ar">
  <head>
    <meta charset="utf-8" />
    <title>كشف تحصيل للحارس - ${month}/${year}</title>
    <style>
  /* Aim for a dense, full A4 portrait layout */
  @page { size: A4 portrait; margin: 4mm }
  html, body { height: 297mm; }
  body { font-family: Arial, sans-serif; margin: 0; padding: 4px; font-size: 9.5px; line-height: 1.02; box-sizing: border-box }
  .container { min-height: calc(297mm - 8mm); display: flex; flex-direction: column }
  h1 { text-align: center; color: #1e40af; font-size: 15px; margin: 6px 0 }
  .meta { text-align: center; margin-bottom: 6px; font-size: 11px }
  table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 9.5px }
  th, td { padding: 2px 4px; border: 1px solid #e6eef8; text-align: right; vertical-align: middle }
  th { background: #2563eb; color: white; font-size: 11px }
      tbody tr { page-break-inside: avoid }
      .small-note { font-size: 10px; color: #475569; margin-top: 6px }
    </style>
  </head>
  <body>
    <h1>كشف تحصيل شهري للحارس</h1>
    <div class="meta">التاريخ: ${new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())} — الشهر: ${month} / ${year}</div>
    <p style="margin:4px 0">هذه القائمة مراد تسليمها للحارس ليتم التحصيل منها.</p>
    <div class="container">
    <table>
      <thead>
        <tr>
          <th>رقم الشقة</th>
          <th>اسم المالك</th>
          <th>قيمة الاشتراك</th>
          <th>المبلغ المستحق للشهر</th>
          <th>إجمالي المديونية</th>
          <th>الحالة</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
    </div>
    <div style="margin-top:12px" class="small-note">ملاحظات: يرجى توقيع استلام الحارس وختم التاريخ.</div>
  </body>
  </html>
  `;

  // Launch puppeteer similar to generator with fallback
  const envExecutable = process.env.PUPPETEER_EXECUTABLE_PATH;
  const commonExecutables: string[] = [];
  if (envExecutable) commonExecutables.push(envExecutable);
  const platform = os.platform();
  if (platform === 'win32') {
    commonExecutables.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    );
  } else if (platform === 'darwin') {
    commonExecutables.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  } else {
    commonExecutables.push('/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium');
  }

  const launchArgs = ['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'];
  let lastErr: any = null;
  for (const candidate of [undefined, ...commonExecutables]) {
    try {
      const opts: any = { headless: true, args: launchArgs };
      if (candidate && fs.existsSync(candidate)) opts.executablePath = candidate;
      const browser = await puppeteer.launch(opts);
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
  // Use portrait A4 with a larger scale and smaller margins to better fill the page vertically
  const pdf = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '4mm', right: '4mm', bottom: '4mm', left: '4mm' }, scale: 1.0, preferCSSPageSize: true });
      await browser.close();
      return Buffer.from(pdf);
    } catch (err) {
      lastErr = err;
      continue;
    }
  }

  throw new Error(`Failed to generate guard PDF: ${lastErr?.message || lastErr}`);
}
