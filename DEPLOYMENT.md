# دليل النشر التفصيلي - نظام إدارة عمارة 62

## ⚠️ ملاحظة هامة جداً

هذا النظام يستخدم `better-sqlite3` التي تتطلب **بناءً أصلياً** (native compilation) على السيرفر. 
يجب أن يحتوي السيرفر على:
- **Node.js 20+**
- **Python 3**  
- **build-essential** (gcc, g++, make)

لن يعمل التطبيق بدون بناء better-sqlite3 بشكل صحيح على السيرفر المستهدف.

## المتطلبات على السيرفر

### 1. Node.js وأدوات التطوير

```bash
# تحديث النظام
sudo apt update && sudo apt upgrade -y

# تثبيت Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# تثبيت أدوات البناء اللازمة لـ better-sqlite3
sudo apt-get install -y build-essential python3

# تثبيت pnpm
npm install -g pnpm

# تثبيت PM2
npm install -g pm2
```

### 2. إعداد المجلدات

```bash
# إنشاء المجلدات
sudo mkdir -p /var/www/building-management
sudo mkdir -p /var/lib/building-management

# تعيين الصلاحيات
sudo chown -R $USER:$USER /var/www/building-management
sudo chown -R $USER:$USER /var/lib/building-management
```

## خطوات النشر

### 1. نقل الملفات

من جهازك المحلي، قم برفع ملفات المشروع:

```bash
# ضغط المشروع (من مجلد المشروع على جهازك)
tar -czf building-management.tar.gz --exclude=node_modules --exclude=.next building-management/

# رفع على السيرفر
scp building-management.tar.gz user@46.62.222.184:/tmp/

# على السيرفر: فك الضغط
ssh user@46.62.222.184
cd /var/www
tar -xzf /tmp/building-management.tar.gz
cd building-management
```

### 2. تثبيت المكتبات

```bash
cd /var/www/building-management

# إنشاء ملف .env
cat > .env << 'EOF'
# JWT Secret - مهم: قم بتوليد مفتاح آمن
JWT_SECRET=$(openssl rand -base64 32)

# مسار قاعدة البيانات
DB_PATH=/var/lib/building-management/building.db

# البيئة
NODE_ENV=production
PORT=3000
EOF

# تثبيت المكتبات (سيقوم ببناء better-sqlite3 تلقائياً)
pnpm install --prod
```

### 3. بناء التطبيق

```bash
# بناء التطبيق للإنتاج
pnpm run build
```

### 4. تشغيل التطبيق باستخدام PM2

```bash
# التطبيق يأتي مع ملف ecosystem.config.js جاهز
pm2 start ecosystem.config.js

# حفظ التكوين
pm2 save

# تفعيل بدء التشغيل التلقائي
pm2 startup
# ثم قم بتنفيذ الأمر الذي يظهر لك

# التحقق من حالة التطبيق
pm2 status
pm2 logs building-management
```

### 5. إعداد Nginx كـ Reverse Proxy

```bash
# تثبيت Nginx
sudo apt install -y nginx

# إنشاء ملف التكوين
sudo nano /etc/nginx/sites-available/building-management
```

أضف المحتوى التالي:

```nginx
server {
    listen 80;
    server_name 46.62.222.184;

    # زيادة حجم الملفات المسموح برفعها
    client_max_body_size 50M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeout settings للتعامل مع تصدير PDF
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

تفعيل التكوين:

```bash
# إنشاء رابط رمزي
sudo ln -s /etc/nginx/sites-available/building-management /etc/nginx/sites-enabled/

# حذف التكوين الافتراضي (اختياري)
sudo rm /etc/nginx/sites-enabled/default

# اختبار التكوين
sudo nginx -t

# إعادة تشغيل Nginx
sudo systemctl restart nginx

# تفعيل بدء التشغيل التلقائي
sudo systemctl enable nginx
```

### 6. إعداد جدار الحماية

```bash
# السماح بـ HTTP و HTTPS و SSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 22/tcp

# تفعيل جدار الحماية
sudo ufw enable

# التحقق من الحالة
sudo ufw status
```

## اختبار التطبيق

### الوصول للتطبيق

افتح متصفح الويب واذهب إلى:
```
http://46.62.222.184
```

### بيانات الدخول الافتراضية

- **اسم المستخدم:** admin
- **كلمة المرور:** admin123

**مهم جداً:** قم بتغيير كلمة المرور فوراً بعد أول تسجيل دخول!

## الصيانة والإدارة

### إدارة التطبيق

```bash
# عرض حالة التطبيق
pm2 status

# عرض السجلات
pm2 logs building-management

# إعادة تشغيل التطبيق
pm2 restart building-management

# إيقاف التطبيق
pm2 stop building-management

# حذف التطبيق من PM2
pm2 delete building-management
```

### النسخ الاحتياطي

#### نسخ احتياطي لقاعدة البيانات

```bash
# نسخ احتياطي يدوي
cp /var/lib/building-management/building.db /var/lib/building-management/backup-$(date +%Y%m%d-%H%M%S).db

# إنشاء سكريبت للنسخ الاحتياطي التلقائي
cat > /usr/local/bin/backup-building-db.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/var/lib/building-management/backups"
mkdir -p $BACKUP_DIR

# الاحتفاظ بـ 30 نسخة احتياطية فقط
find $BACKUP_DIR -name "*.db" -mtime +30 -delete

# إنشاء نسخة احتياطية
cp /var/lib/building-management/building.db "$BACKUP_DIR/backup-$(date +%Y%m%d-%H%M%S).db"

echo "Backup completed at $(date)"
EOF

chmod +x /usr/local/bin/backup-building-db.sh

# جدولة النسخ الاحتياطي اليومي باستخدام cron
crontab -e
# أضف السطر التالي: (نسخ احتياطي يومياً في الساعة 2 صباحاً)
0 2 * * * /usr/local/bin/backup-building-db.sh >> /var/log/building-backup.log 2>&1
```

#### استعادة من نسخة احتياطية

```bash
# إيقاف التطبيق
pm2 stop building-management

# استعادة النسخة الاحتياطية
cp /var/lib/building-management/backups/backup-YYYYMMDD-HHMMSS.db /var/lib/building-management/building.db

# إعادة تشغيل التطبيق
pm2 start building-management
```

### التحديثات

عند تحديث التطبيق:

```bash
cd /var/www/building-management

# إنشاء نسخة احتياطية
cp -r . ../building-management-backup-$(date +%Y%m%d)

# سحب التحديثات أو رفع الملفات الجديدة

# تثبيت المكتبات الجديدة
pnpm install --prod

# إعادة البناء
pnpm run build

# إعادة تشغيل التطبيق
pm2 restart building-management

# مراقبة السجلات للتأكد من عدم وجود أخطاء
pm2 logs building-management
```

## استكشاف الأخطاء

### التطبيق لا يعمل

```bash
# التحقق من حالة PM2
pm2 status

# عرض السجلات
pm2 logs building-management

# إعادة تشغيل
pm2 restart building-management
```

### مشاكل قاعدة البيانات

```bash
# التحقق من وجود الملف
ls -lh /var/lib/building-management/building.db

# التحقق من الصلاحيات
sudo chmod 666 /var/lib/building-management/building.db
```

### مشاكل Nginx

```bash
# التحقق من حالة Nginx
sudo systemctl status nginx

# عرض سجلات الأخطاء
sudo tail -f /var/log/nginx/error.log

# اختبار التكوين
sudo nginx -t

# إعادة تشغيل
sudo systemctl restart nginx
```

### مشاكل better-sqlite3

إذا ظهرت أخطاء تتعلق بـ better-sqlite3:

```bash
cd /var/www/building-management

# إعادة بناء المكتبة
pnpm rebuild better-sqlite3

# أو إعادة التثبيت الكامل
rm -rf node_modules pnpm-lock.yaml
pnpm install --prod
```

## الأمان

### تغيير كلمة مرور المسؤول

1. سجل الدخول كـ admin
2. أضف مستخدم مدير جديد (مستقبلاً من خلال واجهة إدارة المستخدمين)
3. احذف أو عطل حساب admin الافتراضي

### تفعيل HTTPS (اختياري لكن موصى به)

```bash
# تثبيت Certbot
sudo apt install -y certbot python3-certbot-nginx

# الحصول على شهادة SSL (يتطلب اسم نطاق)
sudo certbot --nginx -d your-domain.com

# التجديد التلقائي
sudo certbot renew --dry-run
```

### تحديثات الأمان

```bash
# تحديث النظام بانتظام
sudo apt update && sudo apt upgrade -y

# تحديث Node.js و npm
npm install -g npm@latest
```

## مراقبة الأداء

```bash
# مراقبة مباشرة لـ PM2
pm2 monit

# معلومات النظام
pm2 info building-management

# استهلاك الموارد
pm2 describe building-management
```

## الدعم الفني

للحصول على الدعم:
1. راجع ملف README.md الرئيسي
2. افحص السجلات باستخدام `pm2 logs`
3. تحقق من ملفات سجلات Nginx في `/var/log/nginx/`

## ملاحظات مهمة

1. قاعدة البيانات SQLite مناسبة لـ 62 شقة، لكن إذا زادت البيانات بشكل كبير يُنصح بالترقية إلى PostgreSQL أو MySQL
2. النسخ الاحتياطي الدوري ضروري جداً
3. يجب تأمين السيرفر وتفعيل جدار الحماية
4. استخدم HTTPS في بيئة الإنتاج
5. راقب استهلاك الموارد بانتظام باستخدام `pm2 monit`


## سكريبتات الإدارة المتوفرة

بعد التثبيت، يمكنك استخدام السكريبتات التالية:

### إنشاء حساب المدير الأول (موصى به)

```bash
cd /var/www/building-management
npm run setup
```

هذا السكريبت:
- يطلب منك إنشاء اسم مستخدم وكلمة مرور آمنة
- يتحقق من عدم وجود المستخدم مسبقاً
- يشفر كلمة المرور بأمان
- أكثر أماناً من المستخدم الافتراضي

### تغيير كلمة مرور مستخدم

```bash
npm run change-password
```

### إنشاء نسخة احتياطية

```bash
npm run backup
```

يحفظ النسخة في مجلد `backups/` بجانب قاعدة البيانات.

## حل مشاكل better-sqlite3

### المشكلة: "Cannot find module 'better_sqlite3.node'"

**السبب:** لم يتم بناء better-sqlite3 بشكل صحيح.

**الحل:**

```bash
cd /var/www/building-management

# تأكد من وجود أدوات البناء
sudo apt-get install -y build-essential python3

# أعد بناء better-sqlite3
npm rebuild better-sqlite3

# أو أعد التثبيت الكامل
rm -rf node_modules package-lock.json
npm install
```

### المشكلة: "gyp ERR!"

**السبب:** مشاكل في node-gyp أو Python.

**الحل:**

```bash
# تحديث npm
npm install -g npm@latest

# تنظيف الكاش
npm cache clean --force

# إعادة التثبيت
cd /var/www/building-management
rm -rf node_modules package-lock.json
npm install
```

### المشكلة: "Error: EACCES: permission denied"

**السبب:** مشاكل في الصلاحيات.

**الحل:**

```bash
# تصحيح صلاحيات المجلدات
sudo chown -R $USER:$USER /var/www/building-management
sudo chown -R $USER:$USER /var/lib/building-management

# صلاحيات قاعدة البيانات
chmod 666 /var/lib/building-management/building.db
chmod 755 /var/lib/building-management
```

## اختبار شامل بعد النشر

بعد النشر، قم باختبار جميع الوظائف:

### 1. اختبار تسجيل الدخول

```bash
# افتح المتصفح
http://46.62.222.184

# إذا استخدمت المستخدم الافتراضي:
اسم المستخدم: admin
كلمة المرور: admin123

# إذا استخدمت سكريبت setup:
استخدم البيانات التي أدخلتها
```

### 2. اختبار إدارة الشقق

- أضف شقة جديدة
- عدّل بيانات الشقة
- احذف الشقة (اختياري)
- تحقق من ظهور البيانات بشكل صحيح

### 3. اختبار المدفوعات

- سجل دفعة لشقة
- تحقق من تحديث المديونية تلقائياً
- احذف الدفعة وتحقق من إرجاع المبلغ

### 4. اختبار المصروفات

- أضف مصروف جديد
- جرب جميع الفئات
- احذف مصروف

### 5. اختبار التقارير

- أنشئ تقرير شهري
- تحقق من صحة الأرقام
- صدّر PDF وتحقق من المحتوى

### 6. اختبار الصلاحيات

إذا أمكن:
- أنشئ مستخدم viewer
- سجل دخول به
- تحقق من عدم قدرته على التعديل

### قائمة فحص ما بعد النشر

- [ ] التطبيق يعمل على http://46.62.222.184
- [ ] تسجيل الدخول يعمل
- [ ] يمكن إضافة وتعديل الشقق
- [ ] تسجيل المدفوعات يعمل
- [ ] المديونية تتحدث تلقائياً
- [ ] إضافة المصروفات تعمل
- [ ] التقارير تُنشأ بشكل صحيح
- [ ] تصدير PDF يعمل
- [ ] التصميم responsive على الهاتف
- [ ] لا توجد أخطاء في console المتصفح
- [ ] سجلات PM2 لا تحتوي أخطاء: `pm2 logs`

## مراقبة الأداء بعد النشر

```bash
# مراقبة مباشرة
pm2 monit

# حالة التطبيق
pm2 status

# استخدام الذاكرة
pm2 describe building-management

# السجلات
pm2 logs building-management --lines 100
```

## الأمان بعد النشر

### تغيير المستخدم الافتراضي (إذا استخدمته)

**مهم جداً:** إذا استخدمت المستخدم الافتراضي admin/admin123:

```bash
cd /var/www/building-management
npm run change-password
# أدخل: admin
# أدخل كلمة مرور جديدة قوية
```

أو الأفضل: استخدم سكريبت setup لإنشاء مستخدم جديد بكلمة مرور قوية من البداية.

### تفعيل HTTPS

```bash
# تثبيت Certbot
sudo apt install -y certbot python3-certbot-nginx

# الحصول على شهادة (يتطلب domain name)
sudo certbot --nginx -d yourdomain.com

# تجديد تلقائي
sudo certbot renew --dry-run
```

## التحديثات المستقبلية

عند تحديث التطبيق:

```bash
# نسخة احتياطية
npm run backup

# سحب التحديثات
git pull  # أو رفع الملفات الجديدة

# تثبيت المكتبات الجديدة
npm install

# إعادة البناء
npm run build

# إعادة تشغيل
pm2 restart building-management

# مراقبة السجلات
pm2 logs building-management
```
