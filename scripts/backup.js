#!/usr/bin/env node

/**
 * سكريبت إنشاء نسخة احتياطية من قاعدة البيانات
 */

const fs = require('fs');
const path = require('path');

function backup() {
  const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'building.db');
  
  if (!fs.existsSync(DB_PATH)) {
    console.error('❌ قاعدة البيانات غير موجودة:', DB_PATH);
    process.exit(1);
  }

  const backupDir = path.join(path.dirname(DB_PATH), 'backups');
  
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').split('.')[0];
  const backupPath = path.join(backupDir, `backup-${timestamp}.db`);

  try {
    fs.copyFileSync(DB_PATH, backupPath);
    const stats = fs.statSync(backupPath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    
    console.log('✅ تم إنشاء نسخة احتياطية بنجاح!');
    console.log(`   المسار: ${backupPath}`);
    console.log(`   الحجم: ${sizeMB} MB`);
    console.log(`   التاريخ: ${new Date().toLocaleString('ar-SA')}\n`);

    // حذف النسخ القديمة (الاحتفاظ بآخر 30 نسخة)
    const backups = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('backup-') && file.endsWith('.db'))
      .map(file => ({
        name: file,
        path: path.join(backupDir, file),
        time: fs.statSync(path.join(backupDir, file)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time);

    if (backups.length > 30) {
      const toDelete = backups.slice(30);
      toDelete.forEach(backup => {
        fs.unlinkSync(backup.path);
        console.log(`🗑️  تم حذف نسخة قديمة: ${backup.name}`);
      });
    }

  } catch (error) {
    console.error('❌ خطأ أثناء إنشاء النسخة الاحتياطية:', error.message);
    process.exit(1);
  }
}

backup();
