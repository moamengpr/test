import puppeteer from 'puppeteer';
import fs from 'fs';
import os from 'os';

interface MonthlyReportData {
  month: string;
  year: number;
  apartments: any[];
  payments: any[];
  expenses: any[];
  totalPayments: number;
  totalExpenses: number;
  netBalance: number;
}

export async function generateMonthlyReport(data: MonthlyReportData): Promise<Buffer> {
  // Allow overriding the browser executable via env var to avoid bundled Chromium issues on some systems
  const envExecutable = process.env.PUPPETEER_EXECUTABLE_PATH;

  // Common locations to try on different platforms (Windows, macOS, Linux)
  const commonExecutables: string[] = [];
  if (envExecutable) commonExecutables.push(envExecutable);
  const platform = os.platform();
  if (platform === 'win32') {
    commonExecutables.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'
    );
  } else if (platform === 'darwin') {
    commonExecutables.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  } else {
    // linux
    commonExecutables.push('/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium');
  }

  const launchArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--single-process'
  ];

  // Try launching Puppeteer. If it fails, attempt to find a local Chrome/Chromium executable and retry.
  let lastError: any = null;
  for (const candidate of [undefined, ...commonExecutables]) {
    try {
      const opts: any = { headless: true, args: launchArgs };
      if (candidate) {
        // only use candidate if the file exists
        if (!fs.existsSync(candidate)) {
          // skip non-existing candidate
          continue;
        }
        opts.executablePath = candidate;
      }

      const browser = await puppeteer.launch(opts);

      const page = await browser.newPage();

      const html = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>تقرير شهري - ${data.month} ${data.year}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Arial', sans-serif;
          padding: 40px;
          background: white;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 3px solid #2563eb;
        }
        h1 {
          color: #1e40af;
          font-size: 28px;
          margin-bottom: 10px;
        }
        .subtitle {
          color: #64748b;
          font-size: 16px;
        }
        .summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 30px;
        }
        .summary-card {
          background: #f1f5f9;
          padding: 20px;
          border-radius: 8px;
          text-align: center;
        }
        .summary-card h3 {
          color: #64748b;
          font-size: 14px;
          margin-bottom: 10px;
        }
        .summary-card .amount {
          color: #1e293b;
          font-size: 24px;
          font-weight: bold;
        }
        .summary-card.positive .amount {
          color: #16a34a;
        }
        .summary-card.negative .amount {
          color: #dc2626;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }
        table caption {
          text-align: right;
          font-size: 18px;
          font-weight: bold;
          color: #1e40af;
          margin-bottom: 15px;
        }
        th, td {
          padding: 12px;
          text-align: right;
          border-bottom: 1px solid #e2e8f0;
        }
        th {
          background: #2563eb;
          color: white;
          font-weight: 600;
        }
        tr:hover {
          background: #f8fafc;
        }
        .footer {
          margin-top: 50px;
          padding-top: 20px;
          border-top: 2px solid #e2e8f0;
          text-align: center;
          color: #64748b;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>تقرير مالي شهري - عمارة 62</h1>
        <div class="subtitle">${data.month} ${data.year}</div>
      </div>

      <div class="summary">
        <div class="summary-card positive">
          <h3>إجمالي المدفوعات</h3>
          <div class="amount">${data.totalPayments.toFixed(2)} جنيه</div>
        </div>
        <div class="summary-card negative">
          <h3>إجمالي المصروفات</h3>
          <div class="amount">${data.totalExpenses.toFixed(2)} جنيه</div>
        </div>
        <div class="summary-card ${data.netBalance >= 0 ? 'positive' : 'negative'}">
          <h3>الرصيد الصافي</h3>
          <div class="amount">${data.netBalance.toFixed(2)} جنيه</div>
        </div>
      </div>

          ${data.payments.length > 0 ? `
      <table>
        <caption>المدفوعات الشهرية</caption>
        <thead>
          <tr>
            <th>رقم الشقة</th>
            <th>اسم المالك</th>
            <th>المبلغ</th>
            <th>تاريخ الدفع</th>
            <th>ملاحظات</th>
          </tr>
        </thead>
        <tbody>
          ${data.payments.map(payment => `
            <tr>
              <td>${payment.apartment_number}</td>
              <td>${payment.owner_name}</td>
              <td>${payment.amount.toFixed(2)} جنيه</td>
              <td>${new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(payment.payment_date))}</td>
              <td>${payment.notes || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ` : ''}

      ${data.expenses.length > 0 ? `
      <table>
        <caption>المصروفات الشهرية</caption>
        <thead>
          <tr>
            <th>العنوان</th>
            <th>الوصف</th>
            <th>الفئة</th>
            <th>المبلغ</th>
            <th>التاريخ</th>
          </tr>
        </thead>
        <tbody>
          ${data.expenses.map(expense => `
            <tr>
              <td>${expense.title}</td>
              <td>${expense.description || '-'}</td>
              <td>${expense.category}</td>
              <td>${expense.amount.toFixed(2)} جنيه</td>
              <td>${new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(expense.expense_date))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ` : ''}

      <div class="footer">
        <p>تم إنشاء التقرير بتاريخ ${new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())} - نظام إدارة عمارة 62</p>
      </div>
    </body>
    </html>
  `;

      await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    });

    await browser.close();
    return Buffer.from(pdf);
    } catch (err) {
      lastError = err;
      // if candidate was undefined we attempted default bundled Chromium; continue to try candidates
      continue;
    }
  }

  // If we exit the loop without returning, throw a helpful error
  const hint = `\nFailed to launch Chromium/Chrome. Common fixes:\n- Ensure Chromium downloaded by Puppeteer exists (delete %USERPROFILE%\\.cache\\puppeteer and reinstall)\n- Or set PUPPETEER_EXECUTABLE_PATH to your Chrome executable (e.g. C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe)\n- Reinstall node modules: npm ci && npm rebuild puppeteer\nSee https://pptr.dev/troubleshooting for more details.`;
  console.error('Generate report error:', lastError);
  console.error(hint);
  throw new Error(`Failed to generate PDF: ${lastError?.message || lastError}${hint}`);
}
