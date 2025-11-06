# استكشاف الأخطاء والحلول - نظام إدارة عمارة 62

## المشاكل الشائعة وحلولها

### 1. مشاكل better-sqlite3

#### الخطأ: "Cannot find module 'better_sqlite3.node'"

**الوصف:** التطبيق لا يجد ملف الـ native binding لـ SQLite.

**السبب:** لم يتم بناء better-sqlite3 بشكل صحيح على هذا السيرفر/البيئة.

**الحل:**

```bash
cd /var/www/building-management

# خطوة 1: تأكد من وجود أدوات البناء
sudo apt-get update
sudo apt-get install -y build-essential python3

# خطوة 2: تحقق من إصدار Node.js
node --version  # يجب أن يكون >= 18

# خطوة 3: أعد بناء better-sqlite3
npm rebuild better-sqlite3

# خطوة 4: إذا فشل، أعد التثبيت الكامل
rm -rf node_modules package-lock.json
npm install

# خطوة 5: أعد بناء التطبيق
npm run build

# خطوة 6: أعد تشغيل PM2
pm2 restart building-management
```

#### الخطأ: "gyp ERR! stack Error: Python executable"

**الوصف:** node-gyp لا يجد Python.

**الحل:**

```bash
# تثبيت Python 3
sudo apt-get install -y python3 python3-dev

# تحديد مسار Python لـ npm
npm config set python python3

# إعادة المحاولة
cd /var/www/building-management
npm rebuild better-sqlite3
```

### 2. مشاكل قاعدة البيانات

#### الخطأ: "SQLITE_READONLY: attempt to write a readonly database"

**السبب:** صلاحيات خاطئة على ملف قاعدة البيانات.

**الحل:**

```bash
# إصلاح الصلاحيات
chmod 666 /var/lib/building-management/building.db
chmod 755 /var/lib/building-management

# التحقق
ls -la /var/lib/building-management/
```

#### الخطأ: "SQLITE_BUSY: database is locked"

**السبب:** عملية أخرى تستخدم قاعدة البيانات.

**الحل:**

```bash
# إيقاف التطبيق
pm2 stop building-management

# انتظر قليلاً
sleep 5

# إعادة التشغيل
pm2 start building-management
```

#### قاعدة البيانات فارغة/لا توجد جداول

**الحل:**

```bash
cd /var/www/building-management

# تحقق من وجود ملف قاعدة البيانات
ls -la /var/lib/building-management/building.db

# إذا لم يكن موجوداً، سيُنشأ عند أول تشغيل
# أعد تشغيل التطبيق
pm2 restart building-management

# راجع السجلات للتأكد من إنشاء الجداول
pm2 logs building-management | grep "Database initialized"
```

### 3. مشاكل الأداء

#### التطبيق بطيء

**التحقق:**

```bash
# مراقبة استخدام الموارد
pm2 monit

# معلومات مفصلة
pm2 describe building-management
```

**الحلول:**

```bash
# زيادة عدد instances (إذا كان السيرفر قوي)
pm2 delete building-management
pm2 start ecosystem.config.js --instances 2

# أو تحديد حد للذاكرة
pm2 start ecosystem.config.js --max-memory-restart 1G
```

#### استهلاك ذاكرة مرتفع

```bash
# إعادة تشغيل التطبيق
pm2 restart building-management

# أو تفعيل إعادة التشغيل التلقائي عند حد معين
pm2 start ecosystem.config.js --max-memory-restart 500M
```

### 4. مشاكل Nginx

#### 502 Bad Gateway

**السبب:** التطبيق متوقف أو لا يستمع على المنفذ الصحيح.

**الحل:**

```bash
# تحقق من حالة التطبيق
pm2 status

# إذا كان متوقفاً
pm2 start building-management

# تحقق من أن التطبيق يستمع على المنفذ 3000
netstat -tlnp | grep 3000
# أو
lsof -i :3000
```

#### 504 Gateway Timeout

**السبب:** التطبيق يأخذ وقتاً طويلاً في الرد (خصوصاً عند تصدير PDF).

**الحل:**

```nginx
# في ملف تكوين Nginx
# /etc/nginx/sites-available/building-management

location / {
    proxy_connect_timeout 120s;
    proxy_send_timeout 120s;
    proxy_read_timeout 120s;
    # ... باقي الإعدادات
}
```

```bash
# إعادة تحميل Nginx
sudo nginx -t
sudo systemctl reload nginx
```

### 5. مشاكل تصدير PDF

#### الخطأ: "Failed to launch chrome"

**السبب:** Puppeteer يحتاج مكتبات إضافية.

**الحل:**

```bash
# تثبيت المكتبات المطلوبة
sudo apt-get install -y \
    chromium \
    chromium-sandbox \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libatspi2.0-0 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libgbm1 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxkbcommon0 \
    libxrandr2 \
    xdg-utils

# إعادة تشغيل التطبيق
pm2 restart building-management
```

#### PDF فارغ أو غير مكتمل

**الحل:**

```bash
# زيادة الذاكرة المتاحة لـ PM2
pm2 delete building-management
pm2 start ecosystem.config.js --max-memory-restart 1G

# تحقق من السجلات
pm2 logs building-management
```

### 6. مشاكل المصادقة

#### الخطأ: "غير مصرح" (401 Unauthorized)

**السبب:** JWT token منتهي أو غير صحيح.

**الحل:**
- سجل خروج وأعد تسجيل الدخول
- امسح cookies المتصفح
- تحقق من أن JWT_SECRET في ملف .env صحيح

#### نسيت كلمة المرور

**الحل:**

```bash
cd /var/www/building-management

# استخدم سكريبت تغيير كلمة المرور
npm run change-password
```

### 7. مشاكل النشر

#### الخطأ: "ENOSPC: System limit for number of file watchers reached"

**الحل:**

```bash
# زيادة حد file watchers
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

#### Port 3000 مستخدم

**الحل:**

```bash
# إيجاد العملية
lsof -i :3000

# إيقافها
kill -9 <PID>

# أو تغيير المنفذ في ecosystem.config.js
PORT: 3001
```

### 8. فحص السجلات

```bash
# سجلات PM2
pm2 logs building-management

# سجلات Nginx
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# سجلات النظام
journalctl -xe
```

### 9. التحقق من الاتصالية

```bash
# تحقق من أن التطبيق يعمل محلياً
curl http://localhost:3000

# تحقق من أن Nginx يعمل
sudo systemctl status nginx

# تحقق من جدار الحماية
sudo ufw status
```

### 10. إعادة تعيين كاملة

إذا فشل كل شيء:

```bash
# 1. نسخة احتياطية من قاعدة البيانات
cp /var/lib/building-management/building.db ~/building-backup.db

# 2. إيقاف كل شيء
pm2 delete all
sudo systemctl stop nginx

# 3. حذف المشروع
cd /var/www
rm -rf building-management

# 4. إعادة النشر من البداية
# (اتبع خطوات النشر من DEPLOYMENT.md)

# 5. استعادة قاعدة البيانات
cp ~/building-backup.db /var/lib/building-management/building.db

# 6. بدء التشغيل
pm2 start ecosystem.config.js
sudo systemctl start nginx
```

## الحصول على المساعدة

إذا استمرت المشكلة:

1. **راجع السجلات:** `pm2 logs building-management`
2. **تحقق من الإصدارات:** Node.js, npm, PM2
3. **تحقق من المتطلبات:** build-essential, python3
4. **استشر الوثائق:** README.md, USER_GUIDE.md

## معلومات الاتصال

للدعم الفني، تواصل مع مسؤول النظام مع توفير:
- رسالة الخطأ الكاملة
- محتوى سجلات PM2
- إصدارات Node.js و npm
- معلومات نظام التشغيل
