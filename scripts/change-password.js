#!/usr/bin/env node

/**
 * سكريبت تغيير كلمة مرور مستخدم موجود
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

async function changePassword() {
  console.log('\n🔐 تغيير كلمة المرور\n');

  const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'building.db');
  const db = new Database(DB_PATH);

  const username = await question('أدخل اسم المستخدم: ');
  
  const user = db.prepare('SELECT id, username, role FROM users WHERE username = ?').get(username);
  
  if (!user) {
    console.log('\n❌ المستخدم غير موجود!');
    rl.close();
    db.close();
    process.exit(1);
  }

  console.log(`\nسيتم تغيير كلمة مرور: ${user.username} (${user.role === 'admin' ? 'مدير' : 'مشاهد'})`);

  let newPassword = '';
  while (!newPassword || newPassword.length < 8) {
    newPassword = await question('\nأدخل كلمة المرور الجديدة (8 أحرف على الأقل): ');
    if (!newPassword || newPassword.length < 8) {
      console.log('❌ كلمة المرور يجب أن تكون 8 أحرف على الأقل');
    }
  }

  const confirmPassword = await question('أعد إدخال كلمة المرور للتأكيد: ');
  
  if (newPassword !== confirmPassword) {
    console.log('\n❌ كلمات المرور غير متطابقة!');
    rl.close();
    db.close();
    process.exit(1);
  }

  console.log('\n⏳ جاري تحديث كلمة المرور...');
  const hashedPassword = bcrypt.hashSync(newPassword, 10);

  try {
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, user.id);
    
    console.log('\n✅ تم تغيير كلمة المرور بنجاح!\n');
  } catch (error) {
    console.error('\n❌ خطأ أثناء تحديث كلمة المرور:', error.message);
    rl.close();
    db.close();
    process.exit(1);
  }

  rl.close();
  db.close();
  process.exit(0);
}

process.on('SIGINT', () => {
  console.log('\n\n⚠️  تم إلغاء العملية');
  rl.close();
  process.exit(0);
});

changePassword().catch(error => {
  console.error('\n❌ خطأ:', error.message);
  rl.close();
  process.exit(1);
});
