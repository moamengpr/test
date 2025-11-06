# نظام إدارة عمارة 62

نظام إدارة شامل لمصروفات ومديونية العمارة السكنية مبني على Next.js 14 مع قاعدة بيانات SQLite.

## المتطلبات

- Node.js >= 20.9.0 (حالياً يعمل على 18.19.0 مع تحذيرات)
- pnpm أو npm
- PM2 (للنشر في الإنتاج)

## الميزات

### نظام المصادقة
- تسجيل دخول آمن باستخدام JWT
- صلاحيات المستخدمين (Admin / Viewer)
- جلسات محمية في قاعدة البيانات

### إدارة الشقق
- إضافة وتعديل وحذف الشقق (62 شقة)
- تتبع المديونية لكل شقة
- معلومات تفصيلية (رقم الشقة، المالك، الهاتف، البريد الإلكتروني)

### نظام الدفع
- تسجيل المدفوعات الشهرية
- تحديث المديونية تلقائياً
- سجل كامل لجميع المدفوعات

### إدارة المصروفات
- تسجيل المصروفات العامة
- تصنيف المصروفات (صيانة، كهرباء، ماء، نظافة، أمن، إدارة، أخرى)
- تتبع إجمالي المصروفات

### التقارير
- تقارير شهرية شاملة
- تصدير التقارير بصيغة PDF
- إحصائيات مالية مفصلة

## التثبيت والتشغيل محلياً

### 1. تثبيت المكتبات

```bash
cd building-management
pnpm install
```

### 2. إعداد البيئة

أنشئ ملف `.env.local`:

```env
JWT_SECRET=your-secret-key-change-in-production
DB_PATH=./building.db
```

### 3. تشغيل التطبيق في وضع التطوير

```bash
pnpm dev
```

التطبيق سيعمل على: `http://localhost:3000`

### 4. بناء التطبيق للإنتاج

```bash
pnpm build
pnpm start
```

## النشر على السيرفر (IP: 46.62.222.184)

### 1. تحضير السيرفر

```bash
# تثبيت Node.js 20+
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# تثبيت PM2
sudo npm install -g pm2
```

### 2. إعداد المجلدات

```bash
sudo mkdir -p /var/www/building-management
sudo mkdir -p /var/lib/building-management
sudo chown -R $USER:$USER /var/www/building-management
sudo chown -R $USER:$USER /var/lib/building-management
```

### 3. نقل الملفات

```bash
# رفع الملفات من جهازك المحلي إلى السيرفر
scp -r building-management/* user@46.62.222.184:/var/www/building-management/
```

### 4. إعداد البيئة على السيرفر

```bash
cd /var/www/building-management

# إنشاء ملف .env
cat > .env << EOF
JWT_SECRET=$(openssl rand -base64 32)
DB_PATH=/var/lib/building-management/building.db
NODE_ENV=production
EOF

# تثبيت المكتبات
pnpm install --production
```

### 5. بناء التطبيق

```bash
pnpm run build
```

### 6. تشغيل التطبيق باستخدام PM2

```bash
# تشغيل التطبيق باستخدام ملف ecosystem.config.js الموجود
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 7. إعداد Nginx (اختياري)

```bash
# تثبيت Nginx
sudo apt install -y nginx

# إنشاء ملف تكوين Nginx
sudo cat > /etc/nginx/sites-available/building-management << 'EOF'
server {
    listen 80;
    server_name 46.62.222.184;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
EOF

# تفعيل التكوين
sudo ln -s /etc/nginx/sites-available/building-management /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 8. جدار الحماية

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 22/tcp
sudo ufw enable
```

## استخدام النظام

### إعداد أولي - إنشاء حساب المدير (موصى به)

**قبل تسجيل الدخول للمرة الأولى:**

```bash
cd /var/www/building-management
npm run setup
```

سيطلب منك السكريبت:
- إنشاء اسم مستخدم (3 أحرف على الأقل)
- إدخال كلمة مرور آمنة (8 أحرف على الأقل)
- تأكيد كلمة المرور

هذه الطريقة **أكثر أماناً** من استخدام المستخدم الافتراضي.

### تسجيل الدخول الافتراضي (إذا لم تستخدم setup)

إذا لم تقم بتشغيل سكريبت setup، يمكنك استخدام:

- **اسم المستخدم:** admin
- **كلمة المرور:** admin123

**مهم:** قم بتغيير كلمة المرور فوراً بعد أول تسجيل دخول باستخدام:
```bash
npm run change-password
```

### سكريبتات الإدارة المتوفرة

```bash
# إنشاء حساب مدير جديد بأمان
npm run setup

# تغيير كلمة مرور مستخدم موجود
npm run change-password

# إنشاء نسخة احتياطية من قاعدة البيانات
npm run backup
```

### تصدير تحصيلات شهرية إلى ملف Excel

يمكنك الآن تصدير جدول `monthly_collections` إلى ملف Excel باستخدام السكربت المضاف:

```bash
# تصدير تحصيلات الشهر الحالي
npm run export-monthly-excel

# تصدير لشهر معين (مثال: نوفمبر 2025)
node scripts/export-collections-excel.js 2025 11
```

الملف الناتج سيُحفظ في مجلد `exports/` في جذر المشروع باسم `collections-YYYY-MM.xlsx`.

كيفية تشغيله تلقائياً في أول يوم من كل شهر:

- عبر نظام التشغيل Linux (cron): أضف مهمة cron للمستخدم أو للمسؤول مثلاً:

```cron
# تشغيل في منتصف الليل (00:05) من يوم 1 من كل شهر
5 0 1 * * cd /path/to/building-management && /usr/bin/node scripts/export-collections-excel.js
```

- عبر Windows Task Scheduler: جدولة مهمة تقوم بتشغيل الأمر التالي في يوم 1 من كل شهر:

```powershell
cd C:\path\to\building-management; node scripts/export-collections-excel.js
```

- عبر GitHub Actions (مثال): يمكنك أيضاً إنشاء Workflow مجدول في `.github/workflows/export-monthly.yml` لتشغيل التصدير ووضع النتيجة كأرتيفاكت أو رفعها إلى S3/FTP.

مثال قصير لملف Workflow:

```yaml
name: Export Monthly Collections

on:
    schedule:
        - cron: '5 0 1 * *' # يوم 1 كل شهر عند 00:05 UTC

jobs:
    export:
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v4
            - name: Set up Node
                uses: actions/setup-node@v4
                with:
                    node-version: '20'
            - name: Install
                run: pnpm install --frozen-lockfile || npm install
            - name: Run export
                run: node scripts/export-collections-excel.js
            - name: Upload artifact
                uses: actions/upload-artifact@v4
                with:
                    name: collections
                    path: exports/collections-*.xlsx
```

ملاحظة: عند تشغيله في CI ستحتاج إلى توفير ملف `building.db` أو إعداد طريقة للوصول إلى قاعدة البيانات (مثل استعادة نسخة احتياطية أو ربط قاعدة بيانات). بدلاً من ذلك، يمكنك تعديل السكربت ليتصل بقاعدة بيانات عن بُعد أو توليد الملف من مصدر آخر.


### صلاحيات المستخدمين

#### Admin (مدير)
- جميع الصلاحيات
- إضافة وتعديل وحذف الشقق
- إضافة وحذف المدفوعات
- إضافة وحذف المصروفات
- عرض وتصدير التقارير

#### Viewer (مشاهد)
- عرض البيانات فقط
- عرض التقارير
- لا يمكنه التعديل أو الحذف

## صيانة قاعدة البيانات

### نسخ احتياطي

```bash
# نسخ ملف قاعدة البيانات
cp /var/lib/building-management/building.db /var/lib/building-management/building.db.backup-$(date +%Y%m%d)
```

### استعادة من نسخة احتياطية

```bash
# إيقاف التطبيق
pm2 stop building-management

# استعادة النسخة الاحتياطية
cp /var/lib/building-management/building.db.backup-20250105 /var/lib/building-management/building.db

# إعادة تشغيل التطبيق
pm2 start building-management
```

## استكشاف الأخطاء

### عرض السجلات

```bash
# سجلات PM2
pm2 logs building-management

# سجلات Nginx
sudo tail -f /var/log/nginx/error.log
```

### إعادة تشغيل التطبيق

```bash
pm2 restart building-management
```

### مراقبة التطبيق

```bash
pm2 monit
```

## التقنيات المستخدمة

- **Frontend:** Next.js 14, React 19, TypeScript, TailwindCSS 4
- **Backend:** Next.js API Routes
- **Database:** SQLite (better-sqlite3)
- **Authentication:** JWT (jsonwebtoken)
- **PDF Generation:** Puppeteer
- **Process Management:** PM2

## المشاكل الشائعة وحلولها

### مشكلة: "Cannot find module 'better_sqlite3.node'"

```bash
# الحل
cd /var/www/building-management
npm rebuild better-sqlite3
pm2 restart building-management
```

### مشكلة: فشل إطلاق المتصفح عند تصدير PDF باستخدام Puppeteer

إذا واجهت خطأ مشابهًا لهذا عند توليد PDF:

```
Failed to launch the browser process!
[...]
Failed to load C:\Users\<user>\.cache\puppeteer\...
```

خطوات سريعة لإصلاح المشكلة على Windows:

1. إزالة مخبأ Puppeteer ثم إعادة تثبيت الحزم:

```powershell
# احذف مجلد الكاش الخاص بالمستخدم
Remove-Item -Recurse -Force "$env:USERPROFILE\.cache\puppeteer"

# إعادة تثبيت الحزم
npm ci
# أو
npm install
```

2. بديل سريع: استخدم Chrome المثبت على الجهاز بدلاً من Chromium المرفق. افتح PowerShell ثم شغّل التطبيق مع تعيين متغير البيئة:

```powershell
#$env:PUPPETEER_EXECUTABLE_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
cd C:\path\to\building-management; npm run dev
```

3. إن لم تنفع الخطوتان السابقتان، جرّب إعادة بناء Puppeteer:

```powershell
npm rebuild puppeteer --update-binary
```

4. للمزيد من التفاصيل والتحرّي: https://pptr.dev/troubleshooting


### للمزيد من الحلول

راجع ملف [TROUBLESHOOTING.md](TROUBLESHOOTING.md) للحصول على دليل شامل لحل المشاكل.

## الدعم

للمشاكل والاستفسارات، يرجى التواصل مع المطور.

## الترخيص

هذا النظام مخصص لإدارة عمارة 62 فقط.
