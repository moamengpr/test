#!/usr/bin/env node

/**
 * سكريبت إعداد أولي لنظام إدارة العمارة
 * يُشغل مرة واحدة فقط لإنشاء مستخدم المدير الأول
 */

const readline = require('readline');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function setup() {
  console.log('\n🏢 مرحباً بك في نظام إدارة عمارة 62\n');
  console.log('سنقوم الآن بإنشاء حساب المدير الأول\n');

  // التحقق من وجود قاعدة البيانات
  const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'building.db');
  const db = new Database(DB_PATH);

  // التحقق من وجود مستخدمين
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  
  if (existingUsers && existingUsers.count > 0) {
    console.log('⚠️  يوجد مستخدمون مسجلون بالفعل.');
    const confirm = await question('هل تريد إنشاء مستخدم مدير جديد؟ (yes/no): ');
    
    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('\n✓ تم إلغاء العملية.');
      rl.close();
      db.close();
      process.exit(0);
    }
  }

  // جمع بيانات المستخدم
  let username = '';
  while (!username || username.length < 3) {
    username = await question('\nأدخل اسم المستخدم (3 أحرف على الأقل): ');
    if (!username || username.length < 3) {
      console.log('❌ اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
    }
  }

  // التحقق من عدم وجود المستخدم
  const userExists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (userExists) {
    console.log(`\n❌ اسم المستخدم "${username}" موجود مسبقاً!`);
    rl.close();
    db.close();
    process.exit(1);
  }

  let password = '';
  while (!password || password.length < 8) {
    password = await question('أدخل كلمة المرور (8 أحرف على الأقل): ');
    if (!password || password.length < 8) {
      console.log('❌ كلمة المرور يجب أن تكون 8 أحرف على الأقل');
    }
  }

  const confirmPassword = await question('أعد إدخال كلمة المرور للتأكيد: ');
  
  if (password !== confirmPassword) {
    console.log('\n❌ كلمات المرور غير متطابقة!');
    rl.close();
    db.close();
    process.exit(1);
  }

  // تشفير كلمة المرور
  console.log('\n⏳ جاري إنشاء الحساب...');
  const hashedPassword = bcrypt.hashSync(password, 10);

  // إضافة المستخدم
  try {
    db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hashedPassword, 'admin');
    
    console.log('\n✅ تم إنشاء حساب المدير بنجاح!');
    console.log(`\nبيانات الدخول:`);
    console.log(`   اسم المستخدم: ${username}`);
    console.log(`   الصلاحية: مدير (Admin)`);
    console.log('\n⚠️  احتفظ بهذه البيانات في مكان آمن!\n');
  } catch (error) {
    console.error('\n❌ خطأ أثناء إنشاء الحساب:', error.message);
    rl.close();
    db.close();
    process.exit(1);
  }

  rl.close();
  db.close();
  process.exit(0);
}

// التعامل مع إشارة SIGINT (Ctrl+C)
process.on('SIGINT', () => {
  console.log('\n\n⚠️  تم إلغاء العملية');
  rl.close();
  process.exit(0);
});

setup().catch(error => {
  console.error('\n❌ خطأ:', error.message);
  rl.close();
  process.exit(1);
});
